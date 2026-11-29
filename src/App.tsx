import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

type MainTab = "assistant" | "notifications" | "history" | "settings";
type SettingsSubTab = "voice" | "tts" | "theme" | "volume";
type VoiceGender = "female" | "male";
type RegionAccent = "south" | "north" | "central";
type ThemePreset = "violet_blue" | "twilight_purple" | "deep_night";
type WeatherAlertMode = "smart" | "rain_only" | "off";

interface HistoryItem {
  id: string;
  time: string;
  prompt: string;
  reply: string;
}

interface NotiItem {
  id: string;
  app: string;
  badge: string;
  category: string;
  sender: string;
  text: string;
  enabled: boolean;
  unread: boolean;
}

interface TtsPack {
  id: string;
  tag: string;
  size: string;
  status: string;
  title: string;
  desc: string;
  downloaded: boolean;
  pitch: number;
  rate: number;
}

const THEME_STYLES: Record<
  ThemePreset,
  {
    name: string;
    hex: string;
    bgClass: string;
    accentPill: string;
    activeBtn: string;
  }
> = {
  violet_blue: {
    name: "Tím Lam Rực Rỡ",
    hex: "#6D28D9 → #2563EB",
    bgClass: "from-[#5B21B6] via-[#4338CA] to-[#1D4ED8]",
    accentPill: "bg-white text-[#4C1D95]",
    activeBtn: "bg-white text-[#4C1D95]",
  },
  twilight_purple: {
    name: "Tím Đậm Hoàng Hôn",
    hex: "#4C1D95 → #1D4ED8",
    bgClass: "from-[#4C1D95] via-[#3730A3] to-[#1E3A8A]",
    accentPill: "bg-white text-[#3B0764]",
    activeBtn: "bg-white text-[#3B0764]",
  },
  deep_night: {
    name: "Nền Tím Đêm Sâu",
    hex: "#2E1065 → #1E3A8A",
    bgClass: "from-[#2E1065] via-[#1E1B4B] to-[#0F172A]",
    accentPill: "bg-indigo-100 text-[#2E1065]",
    activeBtn: "bg-indigo-100 text-[#2E1065]",
  },
};

export function App() {
  const [mainTab, setMainTab] = useState<MainTab>("settings");
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab>("voice");

  // Giọng nói & vùng miền
  const [voiceGender, setVoiceGender] = useState<VoiceGender>("female");
  const [regionAccent, setRegionAccent] = useState<RegionAccent>("south");

  // Gói TTS offline
  const [ttsPacks, setTtsPacks] = useState<TtsPack[]>([
    {
      id: "stephen_style",
      tag: "Phổ biến",
      size: "42 MB",
      status: "",
      title: "Giọng hài phong cách Châu Tinh Trì",
      desc: "Hài hước tấu hài, nhấn nhá duyên dáng lồng tiếng xưa",
      downloaded: false,
      pitch: 1.22,
      rate: 1.08,
    },
    {
      id: "serious",
      tag: "Công việc",
      size: "28 MB",
      status: "Đã tải offline",
      title: "Giọng nghiêm túc",
      desc: "Chuẩn mực, điềm tĩnh, rành mạch cho công việc",
      downloaded: true,
      pitch: 0.92,
      rate: 0.96,
    },
    {
      id: "sweet",
      tag: "Mặc định",
      size: "34 MB",
      status: "Đã tải offline",
      title: "Giọng ngọt ngào",
      desc: "Dịu dàng, ấm áp, truyền cảm và thân thiện",
      downloaded: true,
      pitch: 1.12,
      rate: 1.0,
    },
  ]);
  const [selectedPackId, setSelectedPackId] = useState<string>("sweet");

  // Giao diện 3D & hiệu ứng
  const [themePreset, setThemePreset] = useState<ThemePreset>("violet_blue");
  const [glass3D, setGlass3D] = useState<boolean>(true);
  const [waveAnim, setWaveAnim] = useState<boolean>(true);

  // Âm lượng tách biệt & tự giảm nhạc
  const [assistantVolume, setAssistantVolume] = useState<number>(70);
  const [mediaVolume, setMediaVolume] = useState<number>(65);
  const [duckMediaWhenSpeaking, setDuckMediaWhenSpeaking] = useState<boolean>(true);
  const [bgMusicPlaying, setBgMusicPlaying] = useState<boolean>(false);

  // Thời tiết & đọc thông báo
  const [locationLabel] = useState<string>("Thong Tay Hoi");
  const [weatherInfo] = useState({
    temp: 27,
    condition: "mây thưa",
    humidity: 90,
    wind: 4,
    rain: 0,
  });
  const [weatherEnabled, setWeatherEnabled] = useState<boolean>(true);
  const [weatherAlertMode, setWeatherAlertMode] = useState<WeatherAlertMode>("smart");
  const [askReplyAfterRead, setAskReplyAfterRead] = useState<boolean>(true);
  const [quietScheduleEnabled, setQuietScheduleEnabled] = useState<boolean>(false);
  const [activeHours, setActiveHours] = useState<number[]>(() =>
    Array.from({ length: 24 }, (_, h) => (h >= 6 && h <= 21 ? h : -1)).filter((h) => h >= 0)
  );

  // Trợ lý, lịch sử & danh sách app
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [promptText, setPromptText] = useState<string>("");
  const [statusNote, setStatusNote] = useState<string>("Sẵn sàng hỗ trợ anh.");
  const [history, setHistory] = useState<HistoryItem[]>([
    {
      id: "h1",
      time: "02:15",
      prompt: "Thời tiết hôm nay thế nào?",
      reply: "Tại Thong Tay Hoi đang 27°C, mây thưa, độ ẩm 90%, gió 4 km/h, mưa 0%.",
    },
  ]);
  const [notis, setNotis] = useState<NotiItem[]>([
    {
      id: "n1",
      app: "Zalo",
      badge: "ZA",
      category: "Nhắn tin",
      sender: "Khách hàng",
      text: "Anh ơi báo giá giúp em bộ linh kiện và lịch giao hàng nhé.",
      enabled: true,
      unread: true,
    },
    {
      id: "n2",
      app: "Messenger",
      badge: "ME",
      category: "Nhắn tin",
      sender: "Nhóm xưởng",
      text: "Đã cập nhật danh sách máy và đơn hàng hôm nay.",
      enabled: true,
      unread: true,
    },
    {
      id: "n3",
      app: "Facebook",
      badge: "FA",
      category: "Mạng xã hội",
      sender: "Hội sản xuất giày dép",
      text: "Có bài đăng mới cần kiểm duyệt.",
      enabled: true,
      unread: false,
    },
    {
      id: "n4",
      app: "Vietcombank",
      badge: "VI",
      category: "Tài chính",
      sender: "Biến động số dư",
      text: "Thông báo giao dịch mới trên tài khoản.",
      enabled: true,
      unread: true,
    },
  ]);

  const bgAudioRef = useRef<AudioContext | null>(null);
  const bgOscRef = useRef<OscillatorNode | null>(null);
  const bgGainRef = useRef<GainNode | null>(null);

  const currentTheme = THEME_STYLES[themePreset];
  const selectedPack = useMemo(
    () => ttsPacks.find((p) => p.id === selectedPackId) ?? ttsPacks[2],
    [ttsPacks, selectedPackId]
  );

  const stopBgMusic = useCallback(() => {
    try {
      bgOscRef.current?.stop();
      bgOscRef.current?.disconnect();
    } catch {
      // Bỏ qua
    }
    bgOscRef.current = null;
    bgGainRef.current = null;
    setBgMusicPlaying(false);
  }, []);

  const toggleBgMusic = useCallback(() => {
    if (bgMusicPlaying) {
      stopBgMusic();
      setStatusNote("Đã tắt nhạc nền thử nghiệm.");
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!bgAudioRef.current) {
        bgAudioRef.current = new AudioCtx();
      }
      if (bgAudioRef.current.state === "suspended") {
        bgAudioRef.current.resume().catch(() => {});
      }

      const ctx = bgAudioRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(Math.max(0.005, (mediaVolume / 100) * 0.04), ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      bgOscRef.current = osc;
      bgGainRef.current = gain;
      setBgMusicPlaying(true);
      setStatusNote("Đang phát nhạc nền thử tự giảm nhạc khi trợ lý nói.");
    } catch {
      setStatusNote("Thiết bị chặn phát nhạc nền WebAudio.");
    }
  }, [bgMusicPlaying, mediaVolume, stopBgMusic]);

  useEffect(() => {
    if (bgGainRef.current && bgAudioRef.current && bgMusicPlaying) {
      const factor = isSpeaking && duckMediaWhenSpeaking ? 0.2 : 1.0;
      const vol = Math.max(0.003, (mediaVolume / 100) * 0.04 * factor);
      bgGainRef.current.gain.setTargetAtTime(vol, bgAudioRef.current.currentTime, 0.08);
    }
  }, [isSpeaking, duckMediaWhenSpeaking, mediaVolume, bgMusicPlaying]);

  useEffect(() => {
    return () => {
      stopBgMusic();
    };
  }, [stopBgMusic]);

  const speakText = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      setStatusNote(clean);

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = "vi-VN";
        utter.volume = Math.min(1, Math.max(0, assistantVolume / 100));

        const accentRate = regionAccent === "north" ? 0.98 : regionAccent === "central" ? 0.95 : 1.02;
        const basePitch = voiceGender === "male" ? 0.86 : 1.08;
        utter.pitch = Number(((basePitch + (selectedPack?.pitch ?? 1)) / 2).toFixed(2));
        utter.rate = Number((((selectedPack?.rate ?? 1) * accentRate)).toFixed(2));

        const voices = window.speechSynthesis.getVoices();
        const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith("vi"));
        if (viVoice) utter.voice = viVoice;

        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [assistantVolume, regionAccent, voiceGender, selectedPack]
  );

  const handleMicPress = () => {
    if (isSpeaking) {
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
      setStatusNote("Đã dừng đọc.");
      return;
    }

    setIsListening((prev) => {
      const next = !prev;
      if (next) {
        setStatusNote("Đang nghe giọng nói của anh...");
        const SpeechRec =
          (window as unknown as {
            SpeechRecognition?: new () => {
              lang: string;
              onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
              onerror: (() => void) | null;
              onend: (() => void) | null;
              start: () => void;
            };
            webkitSpeechRecognition?: new () => {
              lang: string;
              onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
              onerror: (() => void) | null;
              onend: (() => void) | null;
              start: () => void;
            };
          }).SpeechRecognition ||
          (window as unknown as {
            webkitSpeechRecognition?: new () => {
              lang: string;
              onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
              onerror: (() => void) | null;
              onend: (() => void) | null;
              start: () => void;
            };
          }).webkitSpeechRecognition;

        if (SpeechRec) {
          try {
            const rec = new SpeechRec();
            rec.lang = "vi-VN";
            rec.onresult = (ev) => {
              const spoken = ev.results?.[0]?.[0]?.transcript ?? "";
              if (spoken) {
                setPromptText(spoken);
                const reply = `Đã nghe: ${spoken}. Hiện tại ${locationLabel} ${weatherInfo.temp}°C, ${weatherInfo.condition}.`;
                setHistory((h) => [
                  { id: String(Date.now()), time: "Vừa xong", prompt: spoken, reply },
                  ...h,
                ]);
                speakText(reply);
              }
            };
            rec.onerror = () => setIsListening(false);
            rec.onend = () => setIsListening(false);
            rec.start();
          } catch {
            // Giữ trạng thái lắng nghe mô phỏng nếu WebView không mở được recognizer
          }
        }
      } else {
        setStatusNote("Đã tắt mic.");
      }
      return next;
    });
  };

  const cardSurface = glass3D
    ? "rounded-3xl border border-white/25 bg-white/15 backdrop-blur-md shadow-[0_12px_32px_rgba(15,23,42,0.28)]"
    : "rounded-2xl border border-white/15 bg-black/25";

  const subPillSurface = glass3D
    ? "rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm"
    : "rounded-xl border border-white/10 bg-black/20";

  return (
    <div
      className={`min-h-screen bg-gradient-to-b ${currentTheme.bgClass} text-white pb-28 transition-colors duration-300`}
    >
      {/* Thanh tiêu đề trên */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/15 bg-black/20 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/25 bg-white/15 text-xs font-bold">
            AI
          </span>
          <span className="text-base font-bold tracking-tight">AIStudio App</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/90 px-3 py-1 text-xs font-bold text-[#3B0764]">
            <span>✦</span>
            <span>PRO</span>
          </span>
          <button
            type="button"
            onClick={() => setMainTab("settings")}
            aria-label="Tùy chọn"
            className="rounded-full p-1.5 text-white/90 hover:bg-white/15"
          >
            ⋮
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-4 space-y-4">
        {mainTab === "assistant" && (
          <section className={`${cardSurface} p-4 space-y-4`}>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-base font-bold">Trợ Lý AI Giọng Nói</h1>
                <p className="text-xs text-white/80">
                  Giọng {voiceGender === "female" ? "Nữ" : "Nam"} •{" "}
                  {regionAccent === "south"
                    ? "Miền Nam"
                    : regionAccent === "north"
                    ? "Miền Bắc"
                    : "Miền Trung"}{" "}
                  • {selectedPack?.title}
                </p>
              </div>
              <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold">
                {isSpeaking ? "Đang nói" : isListening ? "Đang nghe" : "Sẵn sàng"}
              </span>
            </div>

            <div className={`${subPillSurface} p-3.5 text-xs leading-relaxed text-white/95`}>
              {statusNote}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!promptText.trim()) return;
                const q = promptText.trim();
                const ans = `Đã nhận lệnh "${q}". Thời tiết ${locationLabel}: ${weatherInfo.temp}°C, ${weatherInfo.condition}.`;
                setHistory((prev) => [
                  { id: String(Date.now()), time: "Vừa xong", prompt: q, reply: ans },
                  ...prev,
                ]);
                setPromptText("");
                speakText(ans);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="Nhập lệnh cho trợ lý (VD: thời tiết hôm nay)..."
                className="flex-1 rounded-2xl border border-white/25 bg-black/25 px-3.5 py-2.5 text-xs text-white placeholder-white/60 focus:border-white focus:outline-none"
              />
              <button
                type="submit"
                className={`rounded-2xl px-4 py-2.5 text-xs font-bold ${currentTheme.activeBtn}`}
              >
                Gửi
              </button>
            </form>
          </section>
        )}

        {mainTab === "notifications" && (
          <section className="space-y-4">
            {/* Khối thời tiết */}
            <div className={`${cardSurface} p-4 space-y-3`}>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <span>⌖ Vị trí: {locationLabel}</span>
              </div>

              <div className={`${subPillSurface} p-3.5 text-xs space-y-1`}>
                <div className="font-bold text-sm">
                  {locationLabel} &nbsp; {weatherInfo.temp}°C · {weatherInfo.condition} &nbsp; Độ ẩm{" "}
                  {weatherInfo.humidity}%
                </div>
                <div className="text-white/85">
                  Gió {weatherInfo.wind} km/h &nbsp; Mưa {weatherInfo.rain}%
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Dự báo hôm nay tại ${locationLabel}: ${weatherInfo.temp} độ, ${weatherInfo.condition}, độ ẩm ${weatherInfo.humidity}%, gió ${weatherInfo.wind} km/h, mưa ${weatherInfo.rain}%.`
                  )
                }
                className={`w-full rounded-2xl py-3 px-4 text-xs font-bold flex items-center justify-center gap-2 ${currentTheme.activeBtn}`}
              >
                <span>🔊 Nghe thử dự báo hôm nay</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Cảnh báo 1 giờ tới tại ${locationLabel}: xác suất mưa ${weatherInfo.rain}%, trời ${weatherInfo.condition}.`
                  )
                }
                className={`w-full rounded-2xl py-3 px-4 text-xs font-bold flex items-center justify-center gap-2 ${subPillSurface}`}
              >
                <span>☂ Nghe thử báo sắp mưa (1h tới)</span>
              </button>
            </div>

            {/* Danh sách app được phép đọc thông báo */}
            <div className={`${cardSurface} p-4 space-y-3`}>
              <div>
                <h2 className="text-base font-bold">App được phép đọc thông báo</h2>
                <p className="text-xs text-white/80">
                  Chỉ những app được tích ô vuông mới đọc bằng giọng nói
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setNotis((prev) => prev.map((item) => ({ ...item, enabled: true })))
                  }
                  className="rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/30"
                >
                  Chọn hết
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setNotis((prev) => prev.map((item) => ({ ...item, enabled: false })))
                  }
                  className="rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-semibold hover:bg-white/30"
                >
                  Bỏ hết
                </button>
              </div>

              <div className="space-y-2.5">
                {notis.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setNotis((prev) =>
                        prev.map((n) => (n.id === item.id ? { ...n, enabled: !n.enabled } : n))
                      )
                    }
                    className={`w-full ${subPillSurface} p-3 flex items-center justify-between text-left`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/50 text-xs font-bold">
                        {item.badge}
                      </span>
                      <div>
                        <div className="text-sm font-bold">{item.app}</div>
                        <div className="text-xs text-white/75">{item.category}</div>
                      </div>
                    </div>

                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                        item.enabled
                          ? "border-white bg-white text-[#4C1D95] font-bold"
                          : "border-white/40 bg-transparent text-transparent"
                      }`}
                    >
                      ✓
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Tự động đọc thông báo & dự báo thời tiết */}
            <div className={`${cardSurface} p-4 space-y-3`}>
              <div className={`${subPillSurface} p-3.5 flex items-center justify-between gap-3`}>
                <div>
                  <div className="text-sm font-bold">
                    Hỏi &apos;Bạn có muốn trả lời không?&apos; sau khi đọc
                  </div>
                  <div className="text-xs text-white/80">
                    Đọc xong tự bật mic nghe câu trả lời và gửi phản hồi ngay lập tức.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAskReplyAfterRead((v) => !v)}
                  className={`h-7 w-12 rounded-full p-1 transition ${
                    askReplyAfterRead ? "bg-white" : "bg-white/30"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full transition ${
                      askReplyAfterRead
                        ? "translate-x-5 bg-[#4C1D95]"
                        : "translate-x-0 bg-white"
                    }`}
                  />
                </button>
              </div>

              <div className={`${subPillSurface} p-3.5 flex items-center justify-between gap-3`}>
                <div>
                  <div className="text-sm font-bold">Hẹn giờ tạm ngưng đọc thông báo</div>
                  <div className="text-xs text-white/80">
                    Tự động im lặng trong khung giờ nghỉ ngơi bạn đặt.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuietScheduleEnabled((v) => !v)}
                  className={`h-7 w-12 rounded-full p-1 transition ${
                    quietScheduleEnabled ? "bg-white" : "bg-white/30"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full transition ${
                      quietScheduleEnabled
                        ? "translate-x-5 bg-[#4C1D95]"
                        : "translate-x-0 bg-white"
                    }`}
                  />
                </button>
              </div>

              <div className={`${subPillSurface} p-3.5 space-y-2.5`}>
                <div>
                  <div className="text-sm font-bold">Đọc dự báo thời tiết</div>
                  <div className="text-xs text-white/80">
                    Tự động nhắc trước 1 tiếng khi sắp mưa, nắng gắt trên 35°C, trở lạnh hoặc có giông
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setWeatherEnabled((v) => !v)}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold ${
                    weatherEnabled ? currentTheme.activeBtn : "bg-white/20 text-white"
                  }`}
                >
                  <span>{weatherEnabled ? "✓ Đã bật đọc thời tiết" : "Đã tắt đọc thời tiết"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setWeatherAlertMode("rain_only")}
                  className={`w-full rounded-2xl p-3 text-left transition ${
                    weatherAlertMode === "rain_only"
                      ? `${currentTheme.activeBtn}`
                      : "bg-white/10 text-white"
                  }`}
                >
                  <div className="text-xs font-bold">☂ Chỉ đọc khi sắp mưa</div>
                  <div className="text-[11px] opacity-80">
                    Báo trước 1 tiếng nếu sắp mưa hoặc giông
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setWeatherAlertMode("smart")}
                  className={`w-full rounded-2xl p-3 text-left transition ${
                    weatherAlertMode === "smart"
                      ? `${currentTheme.activeBtn}`
                      : "bg-white/10 text-white"
                  }`}
                >
                  <div className="text-xs font-bold">☀ Đọc cả nắng / lạnh</div>
                  <div className="text-[11px] opacity-80">
                    Báo mưa, nắng gắt &gt;35°C, trời lạnh &amp; giông
                  </div>
                </button>

                <div className="rounded-2xl bg-black/20 p-3 text-xs space-y-1">
                  <div className="font-medium">
                    Khung giờ đọc thời tiết dùng chung <strong>Bảng chọn giờ 00–23 giờ</strong> bên dưới (
                    {activeHours.length}/24 giờ đang bật).
                  </div>
                  <div className="text-white/80">⌖ Vị trí: {locationLabel}</div>
                </div>

                <div className="grid grid-cols-6 gap-1.5 pt-1">
                  {Array.from({ length: 24 }, (_, h) => {
                    const label = `${String(h).padStart(2, "0")}h`;
                    const isOn = activeHours.includes(h);
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() =>
                          setActiveHours((prev) =>
                            prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h].sort((a, b) => a - b)
                          )
                        }
                        className={`rounded-xl py-1.5 text-[11px] font-semibold ${
                          isOn ? "bg-white/25 text-white" : "bg-black/20 text-white/50"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {mainTab === "history" && (
          <section className={`${cardSurface} p-4 space-y-3`}>
            <h2 className="text-base font-bold">Lịch sử tương tác</h2>
            {history.map((item) => (
              <div key={item.id} className={`${subPillSurface} p-3.5 space-y-1 text-xs`}>
                <div className="flex justify-between text-white/70">
                  <span>Anh: {item.prompt}</span>
                  <span>{item.time}</span>
                </div>
                <div className="font-medium text-white">{item.reply}</div>
              </div>
            ))}
          </section>
        )}

        {mainTab === "settings" && (
          <section className="space-y-4">
            {/* Thanh 4 tab cài đặt trên */}
            <div className={`${cardSurface} p-2 grid grid-cols-4 gap-1.5 text-center text-xs font-bold`}>
              {[
                { id: "assistant" as const, icon: "🎙", label: "Trợ Lý AI", onClick: () => setMainTab("assistant") },
                { id: "notifications" as const, icon: "🔔", label: "Thông Báo", onClick: () => setMainTab("notifications") },
                { id: "volume" as const, icon: "🔊", label: "Âm Lượng", onClick: () => setSettingsSubTab("volume") },
              ].map((top) => {
                const active = top.id === "volume" && settingsSubTab === "volume";
                return (
                  <button
                    key={top.id}
                    type="button"
                    onClick={top.onClick}
                    className={`rounded-2xl py-2.5 px-1 transition ${
                      active ? "bg-white text-[#3B0764]" : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-sm">{top.icon}</div>
                    <div className="mt-0.5 truncate">{top.label}</div>
                  </button>
                );
              })}
            </div>

            {/* Thanh 3 tab con: Giọng Nói | Gói TTS | Giao Diện */}
            <div className={`${cardSurface} p-2 grid grid-cols-3 gap-2 text-xs font-bold`}>
              {[
                { id: "voice" as const, icon: "〰", label: "Giọng Nói" },
                { id: "tts" as const, icon: "🧊", label: "Gói TTS" },
                { id: "theme" as const, icon: "🎨", label: "Giao Diện" },
              ].map((sub) => {
                const active = settingsSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSettingsSubTab(sub.id)}
                    className={`rounded-2xl py-2.5 px-2 transition ${
                      active ? "bg-white text-[#3B0764] shadow" : "text-white/90 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-sm">{sub.icon}</div>
                    <div className="mt-0.5">{sub.label}</div>
                  </button>
                );
              })}
            </div>

            {/* Tab con: GIỌNG NÓI */}
            {settingsSubTab === "voice" && (
              <div className="space-y-4">
                <div className={`${cardSurface} p-4 space-y-3`}>
                  <h2 className="text-base font-bold">Giới tính giọng nói</h2>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setVoiceGender("female");
                        speakText("Xin chào anh, đây là giọng nữ dịu dàng và tự nhiên.");
                      }}
                      className={`rounded-2xl p-3.5 text-left transition ${
                        voiceGender === "female"
                          ? "bg-white text-[#3B0764]"
                          : `${subPillSurface} text-white`
                      }`}
                    >
                      <div className="text-sm font-bold">Giọng Nữ</div>
                      <div className="text-xs opacity-80 mt-0.5">Dịu dàng, tự nhiên</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setVoiceGender("male");
                        speakText("Xin chào anh, đây là giọng nam ấm áp và rõ ràng.");
                      }}
                      className={`rounded-2xl p-3.5 text-left transition ${
                        voiceGender === "male"
                          ? "bg-white text-[#3B0764]"
                          : `${subPillSurface} text-white`
                      }`}
                    >
                      <div className="text-sm font-bold">Giọng Nam</div>
                      <div className="text-xs opacity-80 mt-0.5">Ấm áp, rõ ràng</div>
                    </button>
                  </div>
                </div>

                <div className={`${cardSurface} p-4 space-y-3`}>
                  <h2 className="text-base font-bold">Giọng Vùng Miền (Hiểu &amp; Đọc 3 Miền)</h2>
                  <div className="space-y-2.5">
                    {[
                      {
                        id: "south" as const,
                        title: "Miền Nam",
                        sub: "Sài Gòn — Gần gũi, thoải mái",
                      },
                      {
                        id: "north" as const,
                        title: "Miền Bắc",
                        sub: "Hà Nội — Chuẩn mực, rành mạch",
                      },
                      {
                        id: "central" as const,
                        title: "Miền Trung",
                        sub: "Huế / Đà Nẵng — Ấm áp, chân thành",
                      },
                    ].map((reg) => {
                      const active = regionAccent === reg.id;
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => {
                            setRegionAccent(reg.id);
                            speakText(`Đã chọn giọng đọc ${reg.title}.`);
                          }}
                          className={`w-full rounded-2xl p-3.5 text-left transition ${
                            active ? "bg-white text-[#3B0764]" : `${subPillSurface} text-white`
                          }`}
                        >
                          <div className="text-sm font-bold">{reg.title}</div>
                          <div className="text-xs opacity-80 mt-0.5">{reg.sub}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Tab con: GÓI TTS */}
            {settingsSubTab === "tts" && (
              <div className="space-y-3">
                <div className={`${cardSurface} p-4 space-y-1`}>
                  <h2 className="text-base font-bold">Gói Giọng Nói TTS Riêng (Đọc Offline)</h2>
                  <p className="text-xs text-white/85">
                    Bấm &ldquo;Nghe thử&rdquo; để nghe trước câu &ldquo;Xin chào, tôi là trợ lý của bạn&rdquo; rồi tải về máy để dùng không cần mạng.
                  </p>
                </div>

                {ttsPacks.map((pack) => {
                  const isSelected = selectedPackId === pack.id;
                  return (
                    <div key={pack.id} className={`${cardSurface} p-4 space-y-3`}>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-white/90">{pack.tag}</span>
                        <span>·</span>
                        <span className="font-semibold">{pack.size}</span>
                        {pack.downloaded && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-emerald-200">Đã tải offline</span>
                          </>
                        )}
                      </div>

                      <div>
                        <div className="text-base font-bold">{pack.title}</div>
                        <div className="text-xs text-white/80 mt-0.5">{pack.desc}</div>
                      </div>

                      <div className="flex items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => speakText("Xin chào, tôi là trợ lý của bạn")}
                          className="rounded-xl bg-white/20 px-3.5 py-2 text-xs font-bold hover:bg-white/30"
                        >
                          ▶ Nghe thử
                        </button>

                        {!pack.downloaded ? (
                          <button
                            type="button"
                            onClick={() => {
                              setTtsPacks((prev) =>
                                prev.map((p) =>
                                  p.id === pack.id ? { ...p, downloaded: true } : p
                                )
                              );
                              setSelectedPackId(pack.id);
                              setStatusNote(`Đã tải và chọn gói "${pack.title}".`);
                            }}
                            className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#3B0764]"
                          >
                            ↓ Tải gói
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPackId(pack.id);
                              speakText(`Đã chọn ${pack.title}. Xin chào, tôi là trợ lý của bạn`);
                            }}
                            className={`rounded-xl px-4 py-2 text-xs font-bold ${
                              isSelected ? "bg-white text-[#3B0764]" : "bg-white/25 text-white"
                            }`}
                          >
                            {isSelected ? "✓ Đang dùng giọng này" : "Chọn giọng này"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tab con: GIAO DIỆN */}
            {settingsSubTab === "theme" && (
              <div className="space-y-4">
                <div className={`${cardSurface} p-4 space-y-3`}>
                  <h2 className="text-base font-bold">Độ đậm nhạt Tím Lam</h2>
                  <div className="space-y-2.5">
                    {(Object.keys(THEME_STYLES) as ThemePreset[]).map((key) => {
                      const t = THEME_STYLES[key];
                      const active = themePreset === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setThemePreset(key)}
                          className={`w-full rounded-2xl p-3.5 text-left transition ${
                            active
                              ? "bg-white/25 border border-white/60"
                              : `${subPillSurface}`
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="h-4 w-4 rounded-full bg-indigo-400 inline-block" />
                            <span className="text-sm font-bold">{t.name}</span>
                          </div>
                          <div className="text-xs text-white/75 mt-1 pl-6">{t.hex}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`${cardSurface} p-4 space-y-4`}>
                  <h2 className="text-base font-bold">Hiệu ứng thị giác 3D</h2>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold">Hiệu ứng kính 3D trong suốt nổi khối</div>
                      <div className="text-xs text-white/80">
                        Bật lớp kính mờ khúc xạ ánh sáng và viền nổi khối trên toàn bộ icon và thẻ giao diện.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGlass3D((v) => !v)}
                      className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${
                        glass3D ? "bg-white" : "bg-white/30"
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full transition ${
                          glass3D ? "translate-x-5 bg-[#4C1D95]" : "translate-x-0 bg-white"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/15">
                    <div>
                      <div className="text-sm font-bold">Hoạt ảnh dải sóng nhạc &amp; Mic nhảy theo giọng nói</div>
                      <div className="text-xs text-white/80">
                        Hiển thị dải sóng âm thanh gợn sóng và hiệu ứng vòng lan tỏa khi trợ lý nghe hoặc nói.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWaveAnim((v) => !v)}
                      className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${
                        waveAnim ? "bg-white" : "bg-white/30"
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full transition ${
                          waveAnim ? "translate-x-5 bg-[#4C1D95]" : "translate-x-0 bg-white"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Tab con: ÂM LƯỢNG */}
            {settingsSubTab === "volume" && (
              <div className="space-y-4">
                <div className={`${cardSurface} p-4 space-y-3`}>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <h2 className="text-base font-bold">Âm Lượng Riêng Của Trợ Lý AI</h2>
                      <p className="text-xs text-white/80">
                        Tách biệt hoàn toàn với âm lượng Nhạc / Media / Game
                      </p>
                    </div>
                    <span className="text-lg font-extrabold">{assistantVolume}%</span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={assistantVolume}
                    onChange={(e) => setAssistantVolume(Number(e.target.value))}
                    className="w-full accent-white"
                  />

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setAssistantVolume(25)}
                      className={`rounded-2xl py-2.5 ${
                        assistantVolume <= 30 ? "bg-white text-[#3B0764]" : subPillSurface
                      }`}
                    >
                      <div>Thì thầm</div>
                      <div className="opacity-75 mt-0.5">25%</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistantVolume(65)}
                      className={`rounded-2xl py-2.5 ${
                        assistantVolume > 30 && assistantVolume < 85
                          ? "bg-white text-[#3B0764]"
                          : subPillSurface
                      }`}
                    >
                      <div>Bình thường</div>
                      <div className="opacity-75 mt-0.5">65%</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssistantVolume(100)}
                      className={`rounded-2xl py-2.5 ${
                        assistantVolume >= 85 ? "bg-white text-[#3B0764]" : subPillSurface
                      }`}
                    >
                      <div>To</div>
                      <div className="opacity-75 mt-0.5">100%</div>
                    </button>
                  </div>
                </div>

                <div className={`${cardSurface} p-4 space-y-3`}>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <h2 className="text-base font-bold">Âm Lượng Nhạc / Media / Game</h2>
                      <p className="text-xs text-white/80">
                        Kiểm chứng tính năng tự giảm nhạc khi trợ lý cất tiếng nói
                      </p>
                    </div>
                    <span className="text-lg font-extrabold">{mediaVolume}%</span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={mediaVolume}
                    onChange={(e) => setMediaVolume(Number(e.target.value))}
                    className="w-full accent-white"
                  />

                  <div className={`${subPillSurface} p-3 flex items-center justify-between gap-3`}>
                    <div>
                      <div className="text-sm font-bold">Tự động giảm nhạc xuống khi trợ lý nói</div>
                      <div className="text-xs text-white/80">
                        Khi đang nghe nhạc hoặc xem video, nhạc tự nhỏ lại lúc trợ lý nói và tự tăng lại khi nói xong.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDuckMediaWhenSpeaking((v) => !v)}
                      className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${
                        duckMediaWhenSpeaking ? "bg-white" : "bg-white/30"
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full transition ${
                          duckMediaWhenSpeaking
                            ? "translate-x-5 bg-[#4C1D95]"
                            : "translate-x-0 bg-white"
                        }`}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={toggleBgMusic}
                    className={`w-full rounded-2xl py-3 px-4 text-xs font-bold ${subPillSurface}`}
                  >
                    ♫ {bgMusicPlaying ? "Tắt nhạc nền thử nghiệm" : "Bật nhạc nền để thử tự giảm nhạc"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      speakText("Xin chào anh, đây là giọng thử của trợ lý AI ở mức âm lượng hiện tại.")
                    }
                    className={`w-full rounded-2xl py-3 px-4 text-xs font-bold ${subPillSurface}`}
                  >
                    🔊 Thử giọng trợ lý ngay
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Nút mic nổi phía dưới bên phải */}
      <button
        type="button"
        onClick={handleMicPress}
        aria-label="Mic trợ lý"
        className={`fixed bottom-20 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-indigo-500/80 text-xl text-white shadow-xl backdrop-blur-md transition ${
          isListening || isSpeaking ? "scale-110 ring-4 ring-white/40" : "hover:scale-105"
        } ${waveAnim && (isListening || isSpeaking) ? "animate-pulse" : ""}`}
      >
        🎙
      </button>

      {/* Thanh điều hướng 4 mục dưới cùng */}
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-white/15 bg-[#1E1B4B]/95 backdrop-blur-md">
        <div className="mx-auto grid max-w-xl grid-cols-4 py-2 text-center text-[11px] font-semibold">
          {[
            { id: "assistant" as const, icon: "🎙", label: "Trợ lý" },
            { id: "notifications" as const, icon: "🔔", label: "Thông báo" },
            { id: "history" as const, icon: "💬", label: "Lịch sử" },
            { id: "settings" as const, icon: "⚙", label: "Cài đặt" },
          ].map((nav) => {
            const active = mainTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setMainTab(nav.id)}
                className={`flex flex-col items-center justify-center py-1 transition ${
                  active ? "text-white font-bold" : "text-white/60 hover:text-white/90"
                }`}
              >
                <span className="text-base">{nav.icon}</span>
                <span className="mt-0.5">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
                      
