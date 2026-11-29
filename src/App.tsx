import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AssistantPhase,
  AssistantSettings,
  ContactItem,
  IncomingNotificationItem,
  ParsedCommand,
  ReminderItem,
  SmartSuggestionItem,
  WeatherForecastData,
} from "./types/assistant";
import {
  createDefaultSettings,
  createSampleContacts,
  createSampleNotifications,
  createSampleReminders,
  createSampleWeather,
} from "./data/defaultData";
import { buildSmartSuggestions } from "./utils/smartSuggestions";
import { buildWeatherSpeech, evaluateWeatherAlert } from "./utils/weatherSpeech";
import { normalizeCommandText } from "./utils/vietnameseNormalizer";
import { detectCurrentLocation, fetchWeatherByCoordinates } from "./services/locationService";
import { parseVoiceCommand } from "./services/commandParser";
import { audioEngine } from "./services/audioEngine";
import { StatusOrb } from "./components/StatusOrb";
import { WeatherCard } from "./components/WeatherCard";
import { NotificationFeed } from "./components/NotificationFeed";
import { SmartSuggestionsPanel } from "./components/SmartSuggestionsPanel";
import { ReminderManager } from "./components/ReminderManager";
import { ContactsPanel } from "./components/ContactsPanel";
import { SettingsModal } from "./components/SettingsModal";
import { AndroidExportModal } from "./components/AndroidExportModal";

const STORAGE_KEYS = {
  settings: "aura_assistant_settings_v1",
  reminders: "aura_assistant_reminders_v1",
  contacts: "aura_assistant_contacts_v1",
  notifications: "aura_assistant_notifications_v1",
};

function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function App() {
  const [settings, setSettings] = useState<AssistantSettings>(() =>
    loadJson(STORAGE_KEYS.settings, createDefaultSettings())
  );
  const [reminders, setReminders] = useState<ReminderItem[]>(() =>
    loadJson(STORAGE_KEYS.reminders, createSampleReminders())
  );
  const [contacts, setContacts] = useState<ContactItem[]>(() =>
    loadJson(STORAGE_KEYS.contacts, createSampleContacts())
  );
  const [notifications, setNotifications] = useState<IncomingNotificationItem[]>(() =>
    loadJson(STORAGE_KEYS.notifications, createSampleNotifications())
  );
  const [weather, setWeather] = useState<WeatherForecastData>(() =>
    createSampleWeather("Hồ Chí Minh")
  );

  const [phase, setPhase] = useState<AssistantPhase>("idle");
  const [transcript, setTranscript] = useState("");
  const [lastReply, setLastReply] = useState(
    "Xin chào anh, em đã sẵn sàng hỗ trợ giọng nói, thời tiết, nhắc hẹn và đọc thông báo."
  );
  const [manualCommand, setManualCommand] = useState("");
  const [isRefreshingWeather, setIsRefreshingWeather] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [androidModalOpen, setAndroidModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "reminders" | "contacts">("overview");

  const spokenAlertKeyRef = useRef<string>("");
  const triggeredMinuteRef = useRef<string>("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Bỏ qua lỗi lưu trữ
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.reminders, JSON.stringify(reminders));
    } catch {
      // Bỏ qua
    }
  }, [reminders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
    } catch {
      // Bỏ qua
    }
  }, [contacts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.notifications, JSON.stringify(notifications));
    } catch {
      // Bỏ qua
    }
  }, [notifications]);

  const speakMessage = useCallback(
    (text: string, channel: "assistant" | "alert" = "assistant") => {
      setLastReply(text);
      setPhase("speaking");
      audioEngine.speak(text, settings, channel, () => {
        setPhase((prev) => (prev === "speaking" ? "idle" : prev));
      });
    },
    [settings]
  );

  const refreshWeather = useCallback(async (announce = false) => {
    setIsRefreshingWeather(true);
    try {
      const loc = await detectCurrentLocation();
      const forecast = await fetchWeatherByCoordinates(
        loc.name,
        loc.latitude,
        loc.longitude
      );
      setWeather(forecast);
      if (announce) {
        const msg = buildWeatherSpeech(forecast, false);
        speakMessage(msg, "assistant");
      }
    } finally {
      setIsRefreshingWeather(false);
    }
  }, [speakMessage]);

  useEffect(() => {
    refreshWeather(false);
  }, [refreshWeather]);

  // Kiểm tra cảnh báo thời tiết 1 giờ tới
  useEffect(() => {
    if (settings.weatherAlertMode === "off") return;
    const evaluation = evaluateWeatherAlert(weather, settings.weatherAlertMode);
    if (!evaluation.shouldAlert) return;

    const nextSlot = weather.hourly[0];
    const alertKey = `${weather.locationName}_${nextSlot?.isoTime ?? ""}_${settings.weatherAlertMode}`;
    if (spokenAlertKeyRef.current === alertKey) return;

    spokenAlertKeyRef.current = alertKey;
    audioEngine.playAlertTone(settings.alertVolume);
    speakMessage(evaluation.message, "alert");
  }, [weather, settings.weatherAlertMode, settings.alertVolume, speakMessage]);

  // Kiểm tra nhắc hẹn theo từng phút
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const currentLabel = `${hh}:${mm}`;
      const minuteKey = `${now.toDateString()}_${currentLabel}`;
      if (triggeredMinuteRef.current === minuteKey) return;

      const dayOfWeek = now.getDay(); // 0 CN, 1-5 T2-T6, 6 T7
      const due = reminders.find((r) => {
        if (!r.enabled || r.timeLabel !== currentLabel) return false;
        if (r.repeat === "weekdays") return dayOfWeek >= 1 && dayOfWeek <= 5;
        return true;
      });

      if (due) {
        triggeredMinuteRef.current = minuteKey;
        audioEngine.playAlertTone(settings.alertVolume);
        speakMessage(`Nhắc hẹn lúc ${due.timeLabel}: ${due.title}`, "alert");
        if (due.repeat === "once") {
          setReminders((prev) =>
            prev.map((item) => (item.id === due.id ? { ...item, enabled: false } : item))
          );
        }
      }
    }, 15000);

    return () => window.clearInterval(timer);
  }, [reminders, settings.alertVolume, speakMessage]);

  const executeParsedCommand = useCallback(
    (cmd: ParsedCommand) => {
      setPhase("processing");

      switch (cmd.intent) {
        case "weather": {
          const msg = buildWeatherSpeech(weather, Boolean(cmd.payload?.nextHourOnly));
          speakMessage(msg, "assistant");
          break;
        }
        case "read_notifications": {
          const unread = notifications.filter((n) => n.unread);
          if (!unread.length) {
            speakMessage("Hiện không có thông báo mới nào chưa đọc.", "assistant");
          } else {
            const summary = unread
              .slice(0, 4)
              .map((n) => `${n.appName}, ${n.sender}: ${n.content}`)
              .join(". ");
            speakMessage(`Anh có ${unread.length} thông báo mới. ${summary}`, "assistant");
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
          }
          break;
        }
        case "reminder": {
          const timeLabel = cmd.payload?.timeLabel || "08:00";
          const title = cmd.payload?.title || "Nhắc việc quan trọng";
          const newItem: ReminderItem = {
            id: `rem_${Date.now()}`,
            title,
            timeLabel,
            repeat: "once",
            enabled: true,
          };
          setReminders((prev) => [newItem, ...prev]);
          speakMessage(`Đã lưu nhắc hẹn ${title} lúc ${timeLabel}.`, "assistant");
          break;
        }
        case "call": {
          const phone = cmd.payload?.phone;
          const contactName = cmd.payload?.contactName || "liên hệ";
          if (phone) {
            speakMessage(`Đang gọi cho ${contactName}.`, "assistant");
            if (typeof window !== "undefined") {
              window.location.href = `tel:${phone}`;
            }
          } else {
            speakMessage(cmd.replyText, "assistant");
          }
          break;
        }
        case "volume": {
          const dir = cmd.payload?.volumeDirection;
          let nextVol = settings.assistantVolume;
          if (dir === "up") nextVol = Math.min(1, Number((nextVol + 0.15).toFixed(2)));
          else if (dir === "down") nextVol = Math.max(0, Number((nextVol - 0.15).toFixed(2)));
          else if (dir === "mute") nextVol = 0;
          else if (dir === "max") nextVol = 1;

          setSettings((prev) => ({
            ...prev,
            assistantVolume: nextVol,
            alertVolume: dir === "max" ? 1 : prev.alertVolume,
          }));
          speakMessage(
            `Âm lượng trợ lý hiện ở mức ${Math.round(nextVol * 100)} phần trăm.`,
            "assistant"
          );
          break;
        }
        case "driving_mode": {
          const enabled = Boolean(cmd.payload?.drivingEnabled);
          setSettings((prev) => ({ ...prev, drivingMode: enabled }));
          speakMessage(
            enabled
              ? "Đã bật chế độ lái xe, giọng đọc sẽ to và rõ hơn."
              : "Đã tắt chế độ lái xe.",
            "assistant"
          );
          break;
        }
        default: {
          speakMessage(cmd.replyText, "assistant");
          break;
        }
      }
    },
    [notifications, settings.assistantVolume, speakMessage, weather]
  );

  const handleTextCommand = useCallback(
    (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed) return;
      const cleanedWake = normalizeCommandText(trimmed)
        .replace(/^(hey|hi|ok|alo)?\s*(aura|tro ly)\s*/i, "")
        .trim();
      const inputForParser = cleanedWake.length > 1 ? trimmed : trimmed;
      setTranscript(trimmed);
      const parsed = parseVoiceCommand(inputForParser, contacts);
      executeParsedCommand(parsed);
    },
    [contacts, executeParsedCommand]
  );

  const startVoiceListening = useCallback(() => {
    audioEngine.stopSpeaking();
    audioEngine.playWakeTone(settings.assistantVolume);
    setPhase("listening");
    setTranscript("");

    const SpeechRec =
      typeof window !== "undefined"
        ? (window as unknown as {
            SpeechRecognition?: new () => SpeechRecognitionLike;
            webkitSpeechRecognition?: new () => SpeechRecognitionLike;
          }).SpeechRecognition ||
          (window as unknown as {
            webkitSpeechRecognition?: new () => SpeechRecognitionLike;
          }).webkitSpeechRecognition
        : undefined;

    if (!SpeechRec) {
      setPhase("idle");
      setLastReply(
        "Trình duyệt này chưa hỗ trợ Web Speech API trực tiếp. Anh có thể nhập lệnh ở ô bên dưới hoặc dùng bản APK Android."
      );
      return;
    }

    try {
      recognitionRef.current?.stop();
      const rec = new SpeechRec();
      rec.lang = "vi-VN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript ?? "";
        handleTextCommand(spoken);
      };

      rec.onerror = () => {
        setPhase("idle");
      };

      rec.onend = () => {
        setPhase((prev) => (prev === "listening" ? "idle" : prev));
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setPhase("idle");
    }
  }, [handleTextCommand, settings.assistantVolume]);

  const suggestions = useMemo(
    () => buildSmartSuggestions(weather, notifications, reminders),
    [weather, notifications, reminders]
  );

  const handleRunSuggestion = (sug: SmartSuggestionItem) => {
    switch (sug.actionType) {
      case "weather":
        speakMessage(buildWeatherSpeech(weather, false), "assistant");
        break;
      case "read_notifications":
        executeParsedCommand({
          intent: "read_notifications",
          rawText: "Đọc thông báo",
          normalizedText: "doc thong bao",
          confidence: 1,
          replyText: "",
        });
        break;
      case "reminders":
        setActiveTab("reminders");
        break;
      default:
        speakMessage(`${sug.title}. ${sug.reason}`, "assistant");
        break;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <h1 className="text-base font-bold tracking-tight text-white">
                {settings.assistantName} AI Assistant
              </h1>
              {settings.drivingMode && (
                <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  LÁI XE
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Trợ lý giọng nói tiếng Việt • Cảnh báo thời tiết 1h • Nhắc hẹn & thông báo
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAndroidModalOpen(true)}
              className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
            >
              Kotlin APK
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Cài đặt
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 space-y-5">
        {/* Khu vực điều khiển giọng nói trung tâm */}
        <section className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-5 shadow-xl">
          <StatusOrb
            phase={phase}
            assistantName={settings.assistantName}
            onTriggerWake={startVoiceListening}
            onStopSpeaking={() => {
              audioEngine.stopSpeaking();
              setPhase("idle");
            }}
          />

          <div className="mt-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 text-xs space-y-1.5">
            {transcript && (
              <div className="text-cyan-300">
                <span className="font-semibold">Anh vừa nói:</span> &ldquo;{transcript}&rdquo;
              </div>
            )}
            <div className="text-slate-200 leading-relaxed">
              <span className="font-semibold text-emerald-300">
                {settings.assistantName}:
              </span>{" "}
              {lastReply}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualCommand.trim()) return;
              handleTextCommand(manualCommand);
              setManualCommand("");
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={manualCommand}
              onChange={(e) => setManualCommand(e.target.value)}
              placeholder='Nhập nhanh lệnh thử (VD: "thời tiết 1 giờ tới", "đọc thông báo", "nhắc 15h30 họp")...'
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800/90 px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              Gửi lệnh
            </button>
          </form>
        </section>

        {/* Thanh chuyển tab */}
        <div className="flex items-center gap-2">
          {[
            { id: "overview" as const, label: "Tổng quan & Thời tiết" },
            { id: "reminders" as const, label: `Nhắc hẹn (${reminders.length})` },
            { id: "contacts" as const, label: `Danh bạ (${contacts.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-5">
              <WeatherCard
                weather={weather}
                isRefreshing={isRefreshingWeather}
                onRefreshLocation={() => refreshWeather(true)}
                onSpeakWeather={(alertOnly) =>
                  speakMessage(buildWeatherSpeech(weather, Boolean(alertOnly)), "assistant")
                }
              />
              <SmartSuggestionsPanel
                suggestions={suggestions}
                onRunSuggestion={handleRunSuggestion}
              />
            </div>

            <NotificationFeed
              notifications={notifications}
              onMarkRead={(id) =>
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
                )
              }
              onSpeakSingle={(item) => {
                setNotifications((prev) =>
                  prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
                );
                speakMessage(
                  `Thông báo từ ${item.sender} trên ${item.appName}: ${item.content}`,
                  "assistant"
                );
              }}
              onSpeakAllUnread={() => {
                const unread = notifications.filter((n) => n.unread);
                if (!unread.length) return;
                const combined = unread
                  .map((n) => `${n.appName}, ${n.sender}: ${n.content}`)
                  .join(". ");
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
                speakMessage(`Đọc ${unread.length} thông báo mới. ${combined}`, "assistant");
              }}
            />
          </div>
        )}

        {activeTab === "reminders" && (
          <ReminderManager
            reminders={reminders}
            onAddReminder={(title, timeLabel, repeat) =>
              setReminders((prev) => [
                {
                  id: `rem_${Date.now()}`,
                  title,
                  timeLabel,
                  repeat,
                  enabled: true,
                },
                ...prev,
              ])
            }
            onToggleReminder={(id) =>
              setReminders((prev) =>
                prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
              )
            }
            onDeleteReminder={(id) =>
              setReminders((prev) => prev.filter((r) => r.id !== id))
            }
          />
        )}

        {activeTab === "contacts" && (
          <ContactsPanel
            contacts={contacts}
            onAddContact={(name, phone, relation) =>
              setContacts((prev) => [
                ...prev,
                { id: `ct_${Date.now()}`, name, phone, relation },
              ])
            }
            onCallContact={(c) => {
              speakMessage(`Đang gọi cho ${c.name}.`, "assistant");
              if (typeof window !== "undefined") {
                window.location.href = `tel:${c.phone}`;
              }
            }}
          />
        )}
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
      />

      <AndroidExportModal
        isOpen={androidModalOpen}
        onClose={() => setAndroidModalOpen(false)}
      />
    </div>
  );
}

export default App;
      
