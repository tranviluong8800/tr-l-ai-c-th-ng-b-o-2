import React, { useState } from "react";
import { ANDROID_SOURCE_FILES } from "../data/androidSourceFiles";

interface AndroidExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AndroidExportModal: React.FC<AndroidExportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const activeFile = ANDROID_SOURCE_FILES[selectedIndex] ?? ANDROID_SOURCE_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-4xl max-h-[90vh] flex-col rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-white">
              Mã nguồn Android Kotlin (chạy nền & khóa màn hình)
            </h2>
            <p className="text-xs text-slate-400">
              Dùng khi đóng gói APK thật trên Android Studio / GitHub Actions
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

        <div className="grid flex-1 grid-cols-1 md:grid-cols-3 overflow-hidden">
          <div className="border-b md:border-b-0 md:border-r border-slate-800 p-3 overflow-y-auto space-y-1.5">
            {ANDROID_SOURCE_FILES.map((file, idx) => (
              <button
                key={file.path}
                type="button"
                onClick={() => {
                  setSelectedIndex(idx);
                  setCopied(false);
                }}
                className={`w-full rounded-xl px-3 py-2 text-left transition ${
                  idx === selectedIndex
                    ? "bg-cyan-500/20 border border-cyan-400/40 text-cyan-200"
                    : "bg-slate-800/60 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <div className="text-xs font-semibold truncate">{file.path}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  {file.description}
                </div>
              </button>
            ))}
          </div>

          <div className="md:col-span-2 flex flex-col overflow-hidden p-3">
            <div className="flex items-center justify-between gap-2 pb-2">
              <span className="text-xs font-mono text-cyan-300 truncate">
                {activeFile.path}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg bg-cyan-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                {copied ? "Đã copy!" : "Copy code"}
              </button>
            </div>
            <pre className="flex-1 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] leading-relaxed text-slate-200 font-mono">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
