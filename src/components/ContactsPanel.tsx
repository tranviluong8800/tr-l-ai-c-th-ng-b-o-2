import React, { useState } from "react";
import { ContactItem } from "../types/assistant";

interface ContactsPanelProps {
  contacts: ContactItem[];
  onAddContact: (name: string, phone: string, relation: string) => void;
  onCallContact: (contact: ContactItem) => void;
}

export const ContactsPanel: React.FC<ContactsPanelProps> = ({
  contacts,
  onAddContact,
  onCallContact,
}) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relation, setRelation] = useState("Đồng nghiệp");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onAddContact(name.trim(), phone.trim(), relation.trim() || "Liên hệ");
    setName("");
    setPhone("");
  };

  return (
    <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 p-4 text-slate-100 shadow-lg">
      <h3 className="text-base font-semibold text-white">Danh bạ gọi nhanh</h3>
      <p className="text-xs text-slate-400">
        Hỗ trợ ra lệnh giọng nói như &ldquo;Gọi cho...&rdquo; hoặc chạm gọi trực tiếp
      </p>

      <form onSubmit={handleSubmit} className="mt-3 grid grid-cols-1 sm:grid-cols-4 gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tên liên hệ..."
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
        />
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Số điện thoại..."
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
        />
        <input
          type="text"
          value={relation}
          onChange={(e) => setRelation(e.target.value)}
          placeholder="Mối quan hệ..."
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
        >
          Lưu số
        </button>
      </form>

      <div className="mt-3 space-y-2 max-h-60 overflow-y-auto pr-1">
        {contacts.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-800/70 px-3 py-2.5"
          >
            <div>
              <div className="text-xs font-semibold text-white">{c.name}</div>
              <div className="text-[11px] text-slate-400">
                {c.phone} • {c.relation}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCallContact(c)}
              className="rounded-lg bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/30"
            >
              Gọi ngay
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
