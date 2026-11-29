import React, { useMemo, useState } from "react";

type MainTab = "assistant" | "notifications" | "history" | "settings";
type ModeType = "Chính" | "Khóa máy" | "Lái xe" | "Chạy nền";
type GenderType = "Giọng Nữ" | "Giọng Nam";
type RegionType = "Miền Nam" | "Miền Bắc";

interface HistoryItem {
  id: string;
  query: string;
  reply: string;
  time: string;
}

interface NotificationItem {
  id: string;
  app: string;
  title: string;
  body: string;
  time: string;
  readAloud: boolean;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>("assistant");
  const [isEnabled, setIsEnabled] = useState<boolean>(true);
  const [mode, setMode] = useState<ModeType>("Chính");
  const [prompt, setPrompt] = useState<string>("");
  const [lastCommand, setLastCommand] = useState<string>("bạn giúp gì được tôi");
  const [lastReply, setLastReply] = useState<string>(
    "Đã nhận lệnh \"bạn giúp gì được tôi\". Sẵn sàng hỗ trợ anh trên điện thoại."
  );
  const [listening, setListening] = useState<boolean>(false);

  // Cấu hình TTS
  const [gender, setGender] = useState<GenderType>("Giọng Nữ");
  const [region, setRegion] = useState<RegionType>("Miền Nam");
  const [rate, setRate] = useState<number>(1.0);
  const [volume, setVolume] = useState<number>(90);
  const [wakeWord, setWakeWord] = useState<string>("Hey trợ lý");

  const [history, setHistory] = useState<HistoryItem[]>([
    {
      id: "1",
      query: "bạn giúp gì được tôi",
      reply: "Em có thể trả lời nhanh, đọc thông báo và lưu lịch sử lệnh thoại cho anh.",
      time: "Vừa xong",
    },
  ]);

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: "n1",
      app: "Tin nhắn & Cuộc gọi",
      title: "Chế độ đọc thông báo thông minh",
      body: "Tự động đọc tóm tắt khi đang bật chế độ Lái xe hoặc Khóa máy.",
      time: "Hôm nay",
      readAloud: true,
    },
    {
      id: "n2",
      app: "Trợ lý hệ thống",
      title: "Trạng thái giọng đọc",
      body: "Nếu WebView thiết bị chưa hỗ trợ SpeechSynthesis trực tiếp, app vẫn chạy bình thường.",
      time: "Hôm nay",
      readAloud: false,
    },
  ]);

  const voiceSubtitle = useMemo(
    () => `${gender} • ${region} • Giọng ngọt ngào`,
    [gender, region]
  );

  const speakText = (text: string) => {
    try {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "vi-VN";
        utter.rate = rate;
        utter.volume = Math.max(0, Math.min(1, volume / 100));
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Bỏ qua nếu WebView chưa hỗ trợ SpeechSynthesis
    }
  };

  const handleSendCommand = (customText?: string) => {
    const text = (customText ?? prompt).trim();
    if (!text) return;

    const reply = `Đã tiếp nhận ở chế độ "${mode}" (${gender} • ${region}): "${text}".`;
    setLastCommand(text);
    setLastReply(reply);
    setHistory((prev) => [
      {
        id: String(Date.now()),
        query: text,
        reply,
        time: "Vừa xong",
      },
      ...prev,
    ]);

    if (!customText) {
      setPrompt("");
    }
    if (isEnabled) {
      speakText(reply);
    }
  };

  const handleMicClick = () => {
    const next = !listening;
    setListening(next);
    if (next) {
      handleSendCommand("Đang nghe lệnh thoại trực tiếp");
      setTimeout(() => setListening(false), 1200);
    }
  };

  const toggleNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, readAloud: !item.readAloud } : item
      )
    );
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-[#5b3fd6] via-[#4b32c2] to-[#37229e] text-white select-none">
      {/* Top Bar */}
      <header className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-sm font-bold">
            ✦
          </div>
          <div>
            <div className="font-bold text-base leading-tight">Trợ lý</div>
            <div className="text-[11px] text-white/75">
              {isEnabled ? `Đang bật • ${mode}` : "Đang tạm tắt"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEnabled((v) => !v)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
              isEnabled
                ? "bg-white text-[#4b32c2]"
                : "bg-white/15 text-white/80"
            }`}
          >
            {isEnabled ? "• BẬT" : "○ TẮT"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            aria-label="Cài đặt"
            className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-sm"
          >
            ⚙
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pb-24 overflow-y-auto space-y-4">
        {activeTab === "assistant" && (
          <>
            {/* Status Card */}
            <section className="rounded-3xl bg-white/12 backdrop-blur-md p-4 border border-white/15 shadow-lg space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h1 className="text-lg font-bold">Trợ Lý AI Giọng Nói</h1>
                  <p className="text-xs text-white/80">{voiceSubtitle}</p>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/15">
                  {isEnabled ? "Sẵn sàng" : "Tạm nghỉ"}
                </span>
              </div>

              {/* 4 Sub-modes */}
              <div className="grid grid-cols-4 gap-1.5 bg-[#2d1c82]/60 p-1.5 rounded-2xl">
                {(["Chính", "Khóa máy", "Lái xe", "Chạy nền"] as ModeType[]).map(
                  (item) => {
                    const active = mode === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setMode(item)}
                        className={`py-2 px-1 rounded-xl text-[11px] font-semibold transition ${
                          active
                            ? "bg-white text-[#3d26ad] shadow"
                            : "text-white/80 hover:bg-white/10"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  }
                )}
              </div>

              {/* Last command & reply */}
              <div className="rounded-2xl bg-white/10 p-3 space-y-1.5 text-sm">
                <div className="text-xs text-white/75">
                  Đã nhận lệnh "{lastCommand}".
                </div>
                <div className="font-medium leading-snug">{lastReply}</div>
                <div className="flex items-center justify-between pt-1 text-[11px] text-white/70">
                  <span>Từ đánh thức: "{wakeWord}"</span>
                  <button
                    type="button"
                    onClick={() => speakText(lastReply)}
                    className="underline font-medium text-white"
                  >
                    🔊 Nghe lại
                  </button>
                </div>
              </div>

              {/* Command Input */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendCommand();
                  }}
                  placeholder="Nhập lệnh cho trợ lý (VD: thời tiết hôm nay)..."
                  className="flex-1 rounded-2xl bg-white/15 placeholder:text-white/65 text-sm px-3.5 py-2.5 outline-none border border-white/10 focus:border-white/40"
                />
                <button
                  type="button"
                  onClick={() => handleSendCommand()}
                  className="px-4 py-2.5 rounded-2xl bg-white text-[#462eb8] font-semibold text-sm shrink-0"
                >
                  Gửi
                </button>
              </div>
            </section>

            {/* Center Mic Button */}
            <section className="flex flex-col items-center justify-center py-4 space-y-2">
              <button
                type="button"
                onClick={handleMicClick}
                aria-label="Micro trợ lý"
                className={`w-24 h-24 rounded-full flex items-center justify-center text-3xl transition shadow-2xl border-4 ${
                  listening
                    ? "bg-white text-[#4b32c2] border-white/60 scale-105"
                    : "bg-white/20 text-white border-white/30 hover:bg-white/25"
                }`}
              >
                🎤
              </button>
              <span className="text-xs text-white/80">
                {listening ? "Đang lắng nghe..." : "Chạm micro để nói lệnh"}
              </span>
            </section>
          </>
        )}

        {activeTab === "notifications" && (
          <section className="rounded-3xl bg-white/12 backdrop-blur-md p-4 border border-white/15 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Thông báo & Đọc tin</h2>
              <span className="text-xs text-white/75">{notifications.length} mục</span>
            </div>

            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-white/10 p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs text-white/70">
                      {n.app} • {n.time}
                    </div>
                    <div className="font-semibold text-sm">{n.title}</div>
                    <div className="text-xs text-white/85 leading-relaxed">
                      {n.body}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleNotificationRead(n.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 ${
                      n.readAloud
                        ? "bg-white text-[#462eb8]"
                        : "bg-white/15 text-white/80"
                    }`}
                  >
                    {n.readAloud ? "Đang đọc" : "Tắt"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "history" && (
          <section className="rounded-3xl bg-white/12 backdrop-blur-md p-4 border border-white/15 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Lịch sử tương tác</h2>
              <button
                type="button"
                onClick={() => setHistory([])}
                className="text-xs underline text-white/80"
              >
                Xóa lịch sử
              </button>
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-white/75 py-6 text-center">
                Chưa có lịch sử lệnh nào.
              </p>
            ) : (
              <div className="space-y-2.5">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white/10 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs text-white/70">
                      <span>Lệnh: "{item.query}"</span>
                      <span>{item.time}</span>
                    </div>
                    <div className="text-sm text-white/95">{item.reply}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "settings" && (
          <section className="rounded-3xl bg-white/12 backdrop-blur-md p-4 border border-white/15 space-y-4">
            <h2 className="text-base font-bold">Cấu hình giọng đọc TTS</h2>

            <div className="grid grid-cols-2 gap-2">
              {(["Giọng Nữ", "Giọng Nam"] as GenderType[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  className={`py-2.5 rounded-2xl text-xs font-semibold transition ${
                    gender === g
                      ? "bg-white text-[#462eb8]"
                      : "bg-white/15 text-white"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(["Miền Nam", "Miền Bắc"] as RegionType[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegion(r)}
                  className={`py-2.5 rounded-2xl text-xs font-semibold transition ${
                    region === r
                      ? "bg-white text-[#462eb8]"
                      : "bg-white/15 text-white"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span>Tốc độ đọc: {rate.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.1}
                value={rate}
                onChange={(e) => setRate(parseFloat(e.target.value))}
                className="w-full accent-white"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span>Âm lượng giọng đọc: {volume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={volume}
                onChange={(e) => setVolume(parseInt(e.target.value, 10))}
                className="w-full accent-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-white/80">Từ đánh thức</label>
              <input
                type="text"
                value={wakeWord}
                onChange={(e) => setWakeWord(e.target.value)}
                className="w-full rounded-2xl bg-white/15 px-3.5 py-2 text-sm outline-none border border-white/15"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                speakText(
                  `Xin chào anh, đây là ${gender} ${region}, tốc độ ${rate.toFixed(
                    1
                  )}x.`
                )
              }
              className="w-full py-2.5 rounded-2xl bg-white text-[#462eb8] font-semibold text-sm"
            >
              Nghe thử giọng đọc
            </button>
          </section>
        )}
      </main>

      {/* Bottom 4-Tab Navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-[#2a1978]/95 backdrop-blur-md border-t border-white/10 px-2 py-2">
        <div className="grid grid-cols-4 gap-1 text-center">
          {(
            [
              { id: "assistant", label: "Trợ lý", icon: "🎤" },
              { id: "notifications", label: "Thông báo", icon: "🔔" },
              { id: "history", label: "Lịch sử", icon: "🕒" },
              { id: "settings", label: "Cài đặt", icon: "⚙" },
            ] as { id: MainTab; label: string; icon: string }[]
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 rounded-2xl flex flex-col items-center gap-0.5 transition ${
                  isActive ? "bg-white/15 text-white font-semibold" : "text-white/70"
                }`}
              >
                <span className="text-base leading-none">{tab.icon}</span>
                <span className="text-[11px]">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
