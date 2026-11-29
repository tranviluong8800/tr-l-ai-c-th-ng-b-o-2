import React from "react";
import { AssistantPhase } from "../types/assistant";

interface StatusOrbProps {
  phase: AssistantPhase;
  assistantName: string;
  onTriggerWake: () => void;
  onStopSpeaking: () => void;
}

export const StatusOrb: React.FC<StatusOrbProps> = ({
  phase,
  assistantName,
  onTriggerWake,
  onStopSpeaking,
}) => {
  const isListening = phase === "listening" || phase === "wake_detected";
  const isSpeaking = phase === "speaking";
  const isProcessing = phase === "processing";

  const label = isListening
    ? "Đang lắng nghe anh..."
    : isProcessing
    ? "Đang xử lý lệnh..."
    : isSpeaking
    ? `${assistantName} đang phản hồi...`
    : `Chạm để đánh thức ${assistantName}`;

  const handleClick = () => {
    if (isSpeaking) {
      onStopSpeaking();
    } else {
      onTriggerWake();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-4 select-none">
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className={`relative flex h-28 w-28 items-center justify-center rounded-full transition-all duration-300 focus:outline-none ${
          isListening
            ? "scale-105 bg-gradient-to-br from-cyan-400 via-sky-500 to-indigo-600 shadow-[0_0_38px_rgba(34,211,238,0.65)]"
            : isSpeaking
            ? "scale-105 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 shadow-[0_0_36px_rgba(16,185,129,0.55)]"
            : isProcessing
            ? "bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 shadow-[0_0_30px_rgba(251,146,60,0.5)] animate-pulse"
            : "bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 border border-cyan-400/35 shadow-[0_0_24px_rgba(56,189,248,0.22)] hover:scale-105"
        }`}
      >
        {(isListening || isSpeaking) && (
          <span
            className={`absolute inset-0 rounded-full animate-ping opacity-30 ${
              isListening ? "bg-cyan-400" : "bg-emerald-400"
            }`}
          />
        )}

        <div className="relative z-10 flex items-center justify-center gap-1.5">
          {[0, 1, 2, 3].map((bar) => (
            <span
              
