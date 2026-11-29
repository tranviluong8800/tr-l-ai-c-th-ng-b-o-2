import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  Bell,
  History,
  Settings,
  Volume2,
  Code2,
  Smartphone,
  Car,
  PlayCircle,
  Sparkles,
  Send,
} from "lucide-react";

type MainTab = "assistant" | "notifications" | "history" | "settings";
type ModeType = "main" | "lockscreen" | "driving" | "background";

interface HistoryItem {
  id: string;
  query: string;
  reply: string;
  time: string;
  mode: string;
}

const MODE_LABELS: Record<ModeType, string> = {
  main: "Chính",
  lockscreen: "Khóa máy",
  driving: "Lái xe",
  background: "Chạy nền",
};

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>("assistant");
  const [assistantEnabled, setAssistantEnabled] = useState<boolean>(true);
  const [mode, setMode] = useState<ModeType>("main");
  const [inputText, setInputText] = useState<string>("");
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [statusBadge, setStatusBadge] = useState<string>("Sẵn sàng");

  const [wakeWord] = useState<string>("Hey trợ lý");
  const [voiceStyle] = useState<string>("Giọng ngọt ngào");
  const [voiceRegion, setVoiceRegion] = useState<string>("Miền Nam");
  const [voiceGender, setVoiceGender] = useState<string>("Nữ");
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [assistantVolume, setAssistantVolume] = useState<number>(0.9);
  const [autoReadNotifications, setAutoReadNotifications] = useState<boolean>(true);

  const [lastReply, setLastReply] = useState<string>(
    "Dạ em chưa có thông tin giờ hiện tại chính xác, anh chị xem giúp em trên màn hình điện thoại nha."
  );

  const [history, setHistory] = useState<HistoryItem[]>([
    {
      id: "1",
      query: "Bây giờ mấy giờ rồi?",
      reply:
        "Dạ em chưa có thông tin giờ hiện tại chính xác, anh chị xem giúp em trên màn hình điện thoại nha.",
      time: "Vừa xong",
      mode: "Chính",
    },
  ]);

  const recognitionRef = useRef<any>(null);

  const speakVietnamese = (text: string) => {
    if (!text.trim()) return;
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = "vi-VN";
        utterance.rate = speechRate;
        utterance.volume = assistantVolume;

        const voices = window.speechSynthesis.getVoices();
        const viVoice = voices.find((v) =>
          v.lang.toLowerCase().includes("vi")
        );
        if (viVoice) {
          utterance.voice = viVoice;
        }

        utterance.onstart = () => {
          setIsSpeaking(true);
          setStatusBadge("Đang đọc");
        };
        utterance.onend = () => {
          setIsSpeaking(false);
          setStatusBadge(assistantEnabled ? "Sẵn sàng" : "Tạm tắt");
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setStatusBadge(assistantEnabled ? "Sẵn sàng" : "Tạm tắt");
        };

        window.speechSynthesis.speak(utterance);
      }
    } catch {
      setIsSpeaking(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const buildReplyForCommand = (rawCommand: string): string => {
    const cmd = rawCommand.trim().toLowerCase();
    if (!cmd) {
      return "Dạ anh chị cần em hỗ trợ gì thì cứ nói hoặc nhập lệnh nha.";
    }
    if (cmd.includes("giờ") || cmd.includes("mấy giờ")) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      return `Dạ hiện tại là ${hh} giờ ${mm} phút, anh chị cần em nhắc việc gì thêm không ạ?`;
    }
    if (cmd.includes("thời tiết") || cmd.includes("mưa") || cmd.includes("nắng")) {
      return "Dạ trời đang có mây rải rác, trước khi ra đường anh chị nhớ kiểm tra dự báo mưa gần nhất trên máy nha.";
    }
    if (cmd.includes("thông báo") || cmd.includes("tin nhắn")) {
      return "Dạ em đang bật chế độ lắng nghe thông báo mới để đọc cho anh chị khi có tin đến.";
    }
    if (cmd.includes("lái xe") || cmd.includes("đường")) {
      return "Dạ em đã sẵn sàng chế độ lái xe, anh chị tập trung tay lái, cần gì cứ gọi em nha.";
    }
    return `Dạ em đã nghe lệnh "${rawCommand.trim()}". Anh chị cần em hỗ trợ thêm chi tiết nào không ạ?`;
  };

  const handleSendCommand = (commandText?: string) => {
    const textToProcess = (commandText ?? inputText).trim();
    if (!textToProcess) return;

    if (!assistantEnabled) {
      const offMsg = "Dạ trợ lý đang ở trạng thái tắt, anh chị bật nút BẬT ở trên để em phản hồi nha.";
      setLastReply(offMsg);
      speakVietnamese(offMsg);
      return;
    }

    const reply = buildReplyForCommand(textToProcess);
    setLastReply(reply);
    setHistory((prev) => [
      {
        id: String(Date.now()),
        query: textToProcess,
        reply,
        time: "Vừa xong",
        mode: MODE_LABELS[mode],
      },
      ...prev,
    ]);
    if (!commandText) {
      setInputText("");
    }
    speakVietnamese(reply);
  };

  const handleMicPress = () => {
    if (!assistantEnabled) {
      setAssistantEnabled(true);
      setStatusBadge("Sẵn sàng");
    }

    const SpeechRecognitionCtor =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionCtor) {
      if (isListening && recognitionRef.current) {
        recognitionRef.current.stop();
        setIsListening(false);
        setStatusBadge("Sẵn sàng");
        return;
      }

      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = "vi-VN";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognitionRef.current = recognition;

        recognition.onstart = () => {
          setIsListening(true);
          setStatusBadge("Đang nghe");
        };

        recognition.onresult = (event: any) => {
          const transcript =
            event?.results?.[0]?.[0]?.transcript || "Xin chào trợ lý";
          setInputText(transcript);
          handleSendCommand(transcript);
        };

        recognition.onerror = () => {
          setIsListening(false);
          setStatusBadge("Sẵn sàng");
          handleSendCommand("Chào trợ lý, hôm nay có gì mới?");
        };

        recognition.onend = () => {
          setIsListening(false);
          setStatusBadge((prev) => (prev === "Đang nghe" ? "Sẵn sàng" : prev));
        };

        recognition.start();
        return;
      } catch {
        setIsListening(false);
      }
    }

    handleSendCommand(inputText.trim() || "Xin chào trợ lý");
  };

  const handleSmartSuggestion = () => {
    const suggestion =
      mode === "driving"
        ? "Đang ở chế độ lái xe, em ưu tiên đọc ngắn gọn và rõ ràng cho anh chị."
        : mode === "lockscreen"
        ? "Chế độ khóa máy đã sẵn sàng nhận lệnh nhanh và đọc thông báo."
        : mode === "background"
        ? "Chế độ chạy nền đang hoạt động để theo dõi thông báo và cảnh báo."
        : "Gợi ý hôm nay: anh chị có thể hỏi giờ, kiểm tra thông báo hoặc bấm micro nói lệnh trực tiếp.";
    setLastReply(suggestion);
    speakVietnamese(suggestion);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#4c28b8] via-[#3924b8] to-[#2623a8] text-white flex flex-col justify-between select-none">
      {/* Top Bar */}
      <div>
        <header className="px-4 pt-4 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full border border-white/40 flex items-center justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-300" />
            </span>
            <h1 className="text-xl font-bold tracking-tight">Trợ lý</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !assistantEnabled;
                setAssistantEnabled(next);
                setStatusBadge(next ? "Sẵn sàng" : "Đã tắt");
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                assistantEnabled
                  ? "bg-white text-[#3d25b5] shadow"
                  : "bg-white/15 text-white/80 border border-white/25"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  assistantEnabled ? "bg-indigo-600" : "bg-white/50"
                }`}
              />
              {assistantEnabled ? "BẬT" : "TẮT"}
            </button>

            <button
              type="button"
              onClick={() => handleSmartSuggestion()}
              aria-label="Gợi ý nhanh"
              className="w-9 h-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center hover:bg-white/25 transition"
            >
              <Code2 className="w-4 h-4 text-white" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("settings")}
              aria-label="Cài đặt"
              className="w-9 h-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center hover:bg-white/25 transition"
            >
              <Settings className="w-4 h-4 text-white" />
            </button>
          </div>
        </header>

        {/* Tab: Trợ lý */}
        {activeTab === "assistant" && (
          <main className="px-3.5 pb-4">
            <div className="rounded-3xl bg-white/12 backdrop-blur-md border border-white/20 p-3.5 shadow-xl">
              {/* 4 Mode Pills */}
              <div className="grid grid-cols-4 gap-1.5 mb-5">
                <button
                  type="button"
                  onClick={() => setMode("main")}
                  className={`py-2 px-2 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                    mode === "main"
                      ? "bg-white text-[#3b24b6] shadow"
                      : "bg-white/10 text-white/85 hover:bg-white/15"
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Chính</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("lockscreen")}
                  className={`py-2 px-2 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                    mode === "lockscreen"
                      ? "bg-white text-[#3b24b6] shadow"
                      : "bg-white/10 text-white/85 hover:bg-white/15"
                  }`}
                >
                  <span className="text-[11px]">🔒</span>
                  <span className="truncate">Khóa máy</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("driving")}
                  className={`py-2 px-2 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                    mode === "driving"
                      ? "bg-white text-[#3b24b6] shadow"
                      : "bg-white/10 text-white/85 hover:bg-white/15"
                  }`}
                >
                  <Car className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Lái xe</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMode("background")}
                  className={`py-2 px-2 rounded-2xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                    mode === "background"
                      ? "bg-white text-[#3b24b6] shadow"
                      : "bg-white/10 text-white/85 hover:bg-white/15"
                  }`}
                >
                  <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Chạy nền</span>
                </button>
              </div>

              {/* Center Big Mic Button */}
              <div className="flex flex-col items-center justify-center my-3">
                <button
                  type="button"
                  onClick={handleMicPress}
                  className={`w-36 h-36 rounded-full flex items-center justify-center transition-all duration-200 ${
                    isListening
                      ? "bg-white/30 ring-8 ring-cyan-300/40 scale-105"
                      : "bg-white/18 ring-8 ring-white/10 hover:bg-white/25"
                  }`}
                >
                  <div className="w-24 h-24 rounded-full bg-white/20 border border-white/35 flex items-center justify-center shadow-inner">
                    <Mic className="w-11 h-11 text-white drop-shadow" />
                  </div>
                </button>

                {/* Waveform Dots */}
                <div className="flex items-center gap-1.5 mt-6 mb-3">
                  {Array.from({ length: 19 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-1.5 h-1.5 rounded-full transition-all ${
                        isSpeaking || isListening
                          ? "bg-cyan-300 scale-125"
                          : "bg-white/45"
                      }`}
                    />
                  ))}
                </div>

                {/* Wake word & Voice style */}
                <p className="text-xs text-white/90 font-medium mb-4">
                  Từ đánh thức: "{wakeWord}" • {voiceStyle} ({statusBadge})
                </p>
              </div>

              {/* Latest Reply Box */}
              <div className="rounded-2xl bg-white/14 border border-white/20 p-3.5 mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-white/80">
                    Phản hồi gần nhất
                  </span>
                  <button
                    type="button"
                    onClick={() => speakVietnamese(lastReply)}
                    className="text-xs font-semibold text-white flex items-center gap-1 bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-full transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    {isSpeaking ? "Đang đọc..." : "Nghe lại"}
                  </button>
                </div>
                <p className="text-sm leading-relaxed text-white font-medium">
                  {lastReply}
                </p>
              </div>

              {/* Quick Command Input */}
              <div className="flex items-center gap-2 mb-3">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendCommand();
                  }}
                  placeholder="Nhập lệnh (VD: mấy giờ rồi, thời tiết)..."
                  className="flex-1 rounded-2xl bg-white/15 border border-white/20 px-3.5 py-2 text-xs text-white placeholder:text-white/60 focus:outline-none focus:border-white/50"
                />
                <button
                  type="button"
                  onClick={() => handleSendCommand()}
                  className="px-3.5 py-2 rounded-2xl bg-white text-[#3924b8] text-xs font-bold flex items-center gap-1 hover:bg-white/90 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  Gửi
                </button>
              </div>

              {/* Smart Suggestions Footer */}
              <div className="flex items-center justify-between text-[11px] text-white/85 pt-1 px-0.5">
                <button
                  type="button"
                  onClick={handleSmartSuggestion}
                  className="flex items-center gap-1 font-medium hover:text-white"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  <span>Gợi ý thông minh</span>
                </button>
                <span className="text-white/75 truncate">
                  Theo thời tiết, giờ & thiết bị
                </span>
              </div>
            </div>
          </main>
        )}

        {/* Tab: Thông báo */}
        {activeTab === "notifications" && (
          <main className="px-4 py-2 space-y-3">
            <div className="rounded-2xl bg-white/12 border border-white/20 p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-semibold text-sm">Đọc thông báo tự động</h2>
                <button
                  type="button"
                  onClick={() => setAutoReadNotifications((v) => !v)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    autoReadNotifications
                      ? "bg-white text-[#3924b8]"
                      : "bg-white/15 text-white/75"
                  }`}
                >
                  {autoReadNotifications ? "Đang bật" : "Đang tắt"}
                </button>
              </div>
              <p className="text-xs text-white/80 mb-3">
                Khi có thông báo mới, trợ lý sẽ đọc to bằng giọng tiếng Việt.
              </p>
              <button
                type="button"
                onClick={() =>
                  speakVietnamese(
                    "Bạn có thông báo mới: kiểm tra lại lịch trình và thời tiết hôm nay nha."
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-white text-[#3924b8] text-xs font-semibold"
              >
                Nghe thử thông báo mẫu
              </button>
            </div>
          </main>
        )}

        {/* Tab: Lịch sử */}
        {activeTab === "history" && (
          <main className="px-4 py-2 space-y-2.5 max-h-[70vh] overflow-y-auto">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-white/12 border border-white/20 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-white/70">
                  <span>Chế độ: {item.mode}</span>
                  <span>{item.time}</span>
                </div>
                <p className="text-xs font-semibold text-cyan-200">
                  Lệnh: {item.query}
                </p>
                <p className="text-xs text-white/95 leading-relaxed">
                  {item.reply}
                </p>
                <button
                  type="button"
                  onClick={() => speakVietnamese(item.reply)}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold bg-white/15 px-2.5 py-1 rounded-full"
                >
                  <Volume2 className="w-3 h-3" />
                  Đọc lại câu này
                </button>
              </div>
            ))}
          </main>
        )}

        {/* Tab: Cài đặt */}
        {activeTab === "settings" && (
          <main className="px-4 py-2 space-y-3">
            <div className="rounded-2xl bg-white/12 border border-white/20 p-4 space-y-3">
              <h2 className="font-semibold text-sm">Cấu hình giọng đọc TTS</h2>
              <div className="flex gap-2">
                {["Nữ", "Nam"].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setVoiceGender(g)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      voiceGender === g
                        ? "bg-white text-[#3924b8]"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    Giọng {g}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                {["Miền Nam", "Miền Bắc"].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setVoiceRegion(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      voiceRegion === r
                        ? "bg-white text-[#3924b8]"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs text-white/85 block mb-1">
                  Tốc độ đọc: {speechRate.toFixed(1)}x
                </label>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.1}
                  value={speechRate}
                  onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <div>
                <label className="text-xs text-white/85 block mb-1">
                  Âm lượng giọng đọc: {Math.round(assistantVolume * 100)}%
                </label>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.1}
                  value={assistantVolume}
                  onChange={(e) => setAssistantVolume(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  speakVietnamese(
                    `Xin chào, em là trợ lý giọng ${voiceGender} ${voiceRegion}, đã sẵn sàng phục vụ anh chị.`
                  )
                }
                className="px-4 py-2 rounded-xl bg-white text-[#3924b8] text-xs font-bold"
              >
                Nghe thử giọng đọc
              </button>
            </div>
          </main>
        )}
      </div>

      {/* Floating Small Mic Button on Assistant Tab */}
      {activeTab === "assistant" && (
        <div className="fixed right-4 bottom-20 z-20">
          <button
            type="button"
            onClick={handleMicPress}
            aria-label="Micro nhanh"
            className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-md border border-white/35 shadow-lg flex items-center justify-center hover:bg-white/35 transition"
          >
            <Mic className="w-5 h-5 text-white" />
          </button>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <nav className="bg-[#211b78]/95 border-t border-white/15 px-2 py-2 grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("assistant")}
          className={`flex flex-col items-center py-1 rounded-xl text-[11px] font-medium transition ${
            activeTab === "assistant" ? "text-white font-semibold" : "text-white/60"
          }`}
        >
          <Mic className="w-4 h-4 mb-0.5" />
          <span>Trợ lý</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("notifications")}
          className={`flex flex-col items-center py-1 rounded-xl text-[11px] font-medium transition ${
            activeTab === "notifications"
              ? "text-white font-semibold"
              : "text-white/60"
          }`}
        >
          <Bell className="w-4 h-4 mb-0.5" />
          <span>Thông báo</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`flex flex-col items-center py-1 rounded-xl text-[11px] font-medium transition ${
            activeTab === "history" ? "text-white font-semibold" : "text-white/60"
          }`}
        >
          <History className="w-4 h-4 mb-0.5" />
          <span>Lịch sử</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`flex flex-col items-center py-1 rounded-xl text-[11px] font-medium transition ${
            activeTab === "settings" ? "text-white font-semibold" : "text-white/60"
          }`}
        >
          <Settings className="w-4 h-4 mb-0.5" />
          <span>Cài đặt</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
