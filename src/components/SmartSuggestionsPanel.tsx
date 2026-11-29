import React from "react";
import { SmartSuggestionItem } from "../types/assistant";

interface SmartSuggestionsPanelProps {
  suggestions: SmartSuggestionItem[];
  onRunSuggestion: (item: SmartSuggestionItem) => void;
}

export const SmartSuggestionsPanel: React.FC<SmartSuggestionsPanelProps> = ({
  suggestions,
  onRunSuggestion,
}) => {
  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 text-slate-100 shadow-lg">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">Gợi ý thông minh</h3>
          <p className="text-xs text-slate-400">
            Tự động tổng hợp theo khung giờ, lịch nhắc, thông báo & thời tiết
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {suggestions.length === 0 ? (
          <div className="col-span-full rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-400">
            Chưa có gợi ý nào tại thời điểm này.
          </div>
        ) : (
          suggestions.map((sug) => (
            <div
              key={sug.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-800/70 p-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      sug.priority === "high"
                        ? "bg-amber-500/20 text-amber-200"
                        : sug.priority === "medium"
                        ? "bg-cyan-500/20 text-cyan-200"
                        : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {sug.priority === "high"
                      ? "Ưu tiên"
                      : sug.priority === "medium"
                      ? "Đáng chú ý"
                      : "Gợi ý"}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-white">
                  {sug.title}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">{sug.reason}</p>
              </div>

              <button
                type="button"
                onClick={() => onRunSuggestion(sug)}
                className="mt-2.5 self-start rounded-lg bg-cyan-500/20 border border-cyan-400/35 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/30"
              >
                {sug.actionLabel}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
