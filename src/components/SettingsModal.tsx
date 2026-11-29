import React from "react";
import { AssistantSettings } from "../types/assistant";

interface SettingsModalProps {
  isOpen: boolean;
  settings: AssistantSettings;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AssistantSettings>) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  onClose,
  onUpdateSettings,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white">Cài đặt trợ lý giọng nói</h2>
            <p className="text-xs text-slate-400">
              Tùy chỉnh giọng đọc, âm lượng độc lập, cảnh báo thời tiết & chế độ lái xe
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Đóng
          </button>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-300 mb-1">
              Tên trợ lý
            </label>
            <input
              type="text"
              value={settings.assistantName}
              onChange={(e) => onUpdateSettings({ assistantName: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Giọng đọc
              </label>
              <select
                value={settings.voiceGender}
                onChange={(e) =>
                  onUpdateSettings({
                    voiceGender: e.target.value as AssistantSettings["voiceGender"],
                  })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="female">Giọng nữ</option>
                <option value="male">Giọng nam</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Cảnh báo 1 giờ tới
              </label>
              <select
                value={settings.weatherAlertMode}
                onChange={(e) =>
                  onUpdateSettings({
                    weatherAlertMode: e.target
                      .value as AssistantSettings["weatherAlertMode"],
                  })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
              >
                <option value="smart">Thông minh (mưa/giông/nóng/gió)</option>
                <option value="rain_only">Chỉ khi có mưa</option>
                <option value="always">Luôn đọc mọi thay đổi</option>
                <option value="off">Tắt cảnh báo tự động</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="font-medium text-slate-300">Âm lượng trợ lý</span>
              <span className="text-cyan-300">
                {Math.round(settings.assistantVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.assistantVolume}
              onChange={(e) =>
                onUpdateSettings({ assistantVolume: Number(e.target.value) })
              }
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="font-medium text-slate-300">Âm lượng cảnh báo / nhắc hẹn</span>
              <span className="text-amber-300">
                {Math.round(settings.alertVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.alertVolume}
              onChange={(e) =>
                onUpdateSettings({ alertVolume: Number(e.target.value) })
              }
              className="w-full accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="font-medium text-slate-300">Tốc độ nói</span>
              <span className="text-slate-200">{settings.speechRate.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.4}
              step={0.05}
              value={settings.speechRate}
              onChange={(e) =>
                onUpdateSettings({ speechRate: Number(e.target.value) })
              }
              className="w-full accent-cyan-400"
            />
          </div>

          <div className="space-y-2 pt-1">
            {[
              {
                key: "autoReadNotifications" as const,
                label: "Tự động đọc thông báo mới đến",
              },
              {
                key: "readWhenLocked" as const,
                label: "Đọc thông báo & nhắc hẹn cả khi khóa màn hình / chạy nền",
              },
              {
                key: "wakeWordEnabled" as const,
                label: "Bật nghe từ khóa đánh thức",
              },
              {
                key: "drivingMode" as const,
                label: "Chế độ lái xe (tăng âm lượng & đọc súc tích)",
              },
            ].map((opt) => (
              <label
                key={opt.key}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-800/60 px-3 py-2.5 cursor-pointer"
              >
                <span className="text-slate-200">{opt.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[opt.key])}
                  onChange={(e) =>
                    onUpdateSettings({ [opt.key]: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
