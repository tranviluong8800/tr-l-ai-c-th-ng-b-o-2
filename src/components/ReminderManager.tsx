import React, { useState } from "react";
import { ReminderItem } from "../types/assistant";

interface ReminderManagerProps {
  reminders: ReminderItem[];
  onAddReminder: (title: string, timeLabel: string, repeat: ReminderItem["repeat"]) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
}

export const ReminderManager: React.FC<ReminderManagerProps> = ({
  reminders,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}) => {
  const [title, setTitle] = useState("");
  const [timeLabel, setTimeLabel] = useState("08:00");
  const [repeat, setRepeat] = useState<ReminderItem["repeat"]>("daily");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    onAddReminder(cleanTitle, timeLabel, repeat);
    setTitle("");
  };

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 text-slate-100 shadow-lg">
      <h3 className="text-base font-semibold text-white">Nhắc hẹn & báo thức</h3>
      <p className="text-xs text-slate-400">
        Tự động nhắc theo giờ và đọc to khi đến lịch
      </p>

      <form onSubmit={handleSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nội dung nhắc hẹn..."
          className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
        />
        <input
          type="time"
          value={timeLabel}
          onChange={(e) => setTimeLabel(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
        />
        <select
          value={repeat}
          onChange={(e) => setRepeat(e.target.value as ReminderItem["repeat"])}
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="once">Một lần</option>
          <option value="daily">Hàng ngày</option>
          <option value="weekdays">Ngày thường</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
        >
          Thêm
        </button>
      </form>

      <div className="mt-3 space-y-2 max-h-64 overflow-y-auto pr-1">
        {reminders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-400">
            Chưa có nhắc hẹn nào.
          </div>
        ) : (
          reminders.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-800/70 px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-cyan-300">
                    {item.timeLabel}
                  </span>
                  <span
                    className={`text-xs font-medium truncate ${
                      item.enabled ? "text-white" : "line-through text-slate-500"
                    }`}
                  >
                    {item.title}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {item.repeat === "daily"
                    ? "Hàng ngày"
                    : item.repeat === "weekdays"
                    ? "Ngày thường"
                    : "Một lần"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleReminder(item.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                    item.enabled
                      ? "bg-emerald-500/20 text-emerald-200 border border-emerald-400/35"
                      : "bg-slate-700 text-slate-400"
                  }`}
                >
                  {item.enabled ? "Bật" : "Tắt"}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReminder(item.id)}
                  className="rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 px-2 py-1 text-[11px] hover:bg-rose-500/25"
                >
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
