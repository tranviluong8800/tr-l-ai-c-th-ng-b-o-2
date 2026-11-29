import React, { useState, useRef, useEffect } from "react";
import { GoogleGenAI } from "@google/genai";
import { Mic, Send, Volume2, VolumeX, Bot, User, Loader2, Sparkles } from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Chào anh! Em là trợ lý AI của anh. Anh cần tra cứu, tính toán hay đọc thông báo gì cứ nhắn hoặc bấm micro nói nhé.",
      timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const speakText = (text: string) => {
    if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "vi-VN";
    utterance.rate = 1.05;
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = async (customText?: string) => {
    const promptText = (customText ?? input).trim();
    if (!promptText || isLoading) return;

    const now = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: promptText,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("Chưa cấu hình GEMINI_API_KEY trong GitHub Secrets.");
      }

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: promptText,
        config: {
          systemInstruction:
            "Bạn là trợ lý AI cá nhân thông minh, trả lời tiếng Việt ngắn gọn, rõ ràng, thực tế và đi thẳng vào trọng tâm.",
        },
      });

      const replyText = response.text || "Em chưa nhận được nội dung phản hồi.";
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: replyText,
        timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMsg]);
      speakText(replyText);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : "Lỗi kết nối máy chủ AI.";
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: `Lỗi: ${errMsg}`,
          timestamp: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Trình duyệt hoặc WebView trên máy chưa hỗ trợ nhận diện giọng nói trực tiếp.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      handleSend(transcript);
    };

    recognition.start();
  };

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto bg-[#0b0f19] text-slate-100 safe-top safe-bottom">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80 bg-[#0f1629]/90 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-white">Trợ lý AI</h1>
            <p className="text-[11px] text-emerald-400">Sẵn sàng • Gemini 2.5 Flash</p>
          </div>
        </div>

        <button
          onClick={() => {
            if (voiceEnabled && "speechSynthesis" in window) {
              window.speechSynthesis.cancel();
            }
            setVoiceEnabled(!voiceEnabled);
          }}
          className={`p-2.5 rounded-xl border transition ${
            voiceEnabled
              ? "bg-cyan-500/15 border-cyan-500/30 text-cyan-300"
              : "bg-slate-800/60 border-slate-700 text-slate-400"
          }`}
          title={voiceEnabled ? "Đang bật đọc giọng nói" : "Đang tắt đọc giọng nói"}
        >
          {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>
      </header>

      {/* Chat Messages */}
      <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div key={msg.id} className={`flex gap-2.5 ${isUser ? "justify-end" : "justify-start"}`}>
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-cyan-400" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? "bg-cyan-600 text-white rounded-br-sm"
                    : "bg-slate-800/90 border border-slate-700/70 text-slate-100 rounded-bl-sm"
                }`}
              >
                <div>{msg.content}</div>
                <div className={`text-[10px] mt-1 ${isUser ? "text-cyan-100/80 text-right" : "text-slate-400"}`}>
                  {msg.timestamp}
                </div>
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4 text-slate-200" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-cyan-400 px-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Đang suy nghĩ...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      {/* Input Bar */}
      <footer className="p-3 border-t border-slate-800/80 bg-[#0f1629]/95">
        <div className="flex items-center gap-2">
          <button
            onClick={toggleVoiceInput}
            className={`p-3 rounded-xl border transition shrink-0 ${
              isListening
                ? "bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse"
                : "bg-slate-800 border-slate-700 text-slate-300 hover:border-cyan-500/50"
            }`}
            title="Nhập bằng giọng nói"
          >
            <Mic className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Nhập câu hỏi hoặc bấm micro..."
            className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
          />

          <button
            onClick={() => handleSend()}
            disabled={isLoading || !input.trim()}
            className="p-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:pointer-events-none text-white transition shrink-0"
            title="Gửi"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
