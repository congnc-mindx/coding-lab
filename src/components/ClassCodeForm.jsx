import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, Search } from "lucide-react";
import { api, track } from "../lib/store";
import { getRecent } from "../hooks/usePrefs";

// Vào lớp bằng đúng mã lớp. Không gợi ý, không liệt kê các lớp khác.
export const cleanCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9-]/g, "");

export default function ClassCodeForm({ autoFocus = false, onDone, showRecent = true, id }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const nav = useNavigate();
  const go = async (e) => {
    e?.preventDefault();
    const code = cleanCode(q);
    if (!code) return setMsg("Nhập mã lớp trước nhé.");
    setBusy(true); setMsg("");
    let c;
    try { c = await api.findClassByCode(code); } catch { return setMsg("Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); } finally { setBusy(false); }
    if (!c) return setMsg(`Chưa thấy lớp ${code}. Kiểm tra lại mã lớp đã được gửi trong nhóm.`);
    track("search", c.id); onDone?.(); nav(`/lop/${c.id}`);
  };
  const recent = showRecent ? getRecent() : [];
  return (
    <div className="w-full max-w-xl">
      <form onSubmit={go} className="flex items-center gap-2 rounded-xl border border-field-line bg-field p-1.5 pl-4 transition focus-within:border-ink focus-within:ring-4 focus-within:ring-ink/5">
        <Search className="shrink-0 text-ink-soft" size={18} />
        <input id={id} value={q} onChange={(e) => { setQ(e.target.value); setMsg(""); }} autoFocus={autoFocus} placeholder="Mã lớp, ví dụ PTB17" aria-label="Mã lớp"
          className="min-w-0 flex-1 bg-transparent py-2 font-mono text-lg font-semibold uppercase outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:normal-case placeholder:text-ink-soft/70" />
        <button className="btn btn-primary" disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <>Vào lớp <ArrowRight size={16} /></>}</button>
      </form>
      {msg && <p className="mt-2 text-sm text-coral">{msg}</p>}
      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-soft">Lớp của bạn:</span>
          {recent.map((r) => (
            <button key={r.id} type="button" onClick={() => { onDone?.(); nav(`/lop/${r.id}`); }} className="rounded-md border border-line bg-white px-2.5 py-0.5 font-mono text-sm font-semibold transition hover:border-ink">{r.code}</button>
          ))}
        </div>
      )}
    </div>
  );
}
