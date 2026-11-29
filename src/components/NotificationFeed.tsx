import React from "react";
import { IncomingNotificationItem } from "../types/assistant";

interface NotificationFeedProps {
  notifications: IncomingNotificationItem[];
  onSpeakSingle: (item: IncomingNotificationItem) => void;
  onSpeakAllUnread: () => void;
  onMarkRead: (id: string) => void;
}

export const NotificationFeed: React.FC<NotificationFeedProps> = ({
  notifications,
  onSpeakSingle,
  onSpeakAllUnread,
  onMarkRead,
}) => {
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 text-slate-100 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">
            Thông báo đến
          </h3>
          <p className="text-xs text-slate-400">
            {unreadCount > 0
              ? `${unreadCount} thông báo chưa đọc (hỗ trợ đọc nền & màn hình khóa)`
              : "Tất cả thông báo đã được đọc"}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onSpeakAllUnread}
            className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30"
          >
            Đọc tất cả ({unreadCount})
          </button>
        )}
      </div>

      <div className="mt-3 space-y-2.5 max-h-80 overflow-y-auto pr-1">
        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
            Chưa có thông báo mới nào.
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-3 transition ${
                item.unread
                  ? "border-cyan-500/35 bg-slate-800/80"
                  : "border-slate-800 bg-slate-950/60 opacity-75"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded bg-slate-700/80 px-1.5 py-0.5 text-[10px] font-medium text-cyan-200">
                      {item.appName}
                    </span>
                    <span className="text-xs font-semibold text-white truncate">
                      {item.sender}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      • {item.timeLabel}
                    </span>
                    {item.priority === "high" && (
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                        Quan trọng
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {item.content}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-end gap-2">
                {item.unread && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                  >
                    Đã đọc
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSpeakSingle(item)}
                  className="rounded-lg bg-cyan-500/20 border border-cyan-400/35 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/30"
                >
                  Đọc to
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
