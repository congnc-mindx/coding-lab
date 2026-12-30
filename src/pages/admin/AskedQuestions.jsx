import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { api } from "../../lib/store";
import { normalize } from "../../lib/text";
import { toast } from "../../components/Toaster";

// Câu học sinh hỏi ở mục Trợ giúp mà chưa có câu soạn sẵn. Gộp câu trùng, câu hỏi nhiều lên đầu.
const group = (list) => {
  const m = new Map();
  list.forEach((x) => { const k = normalize(x.q).replace(/[^a-z0-9 ]/g, "").trim(); if (!m.has(k)) m.set(k, { k, q: x.q, ids: [], ai: false }); const g = m.get(k); g.ids.push(x.id); g.ai ||= x.ai; });
  return [...m.values()].sort((a, b) => b.ids.length - a.ids.length);
};

export default function AskedQuestions({ onAdd }) {
  const [list, setList] = useState([]);
  useEffect(() => { let on = true; api.listAsks().then((l) => on && setList(group(l))).catch(() => {}); return () => { on = false; }; }, []);
  if (!list.length) return null;
  const done = async (g, add) => {
    if (add) onAdd(g.q);
    try { await api.deleteAsks(g.ids); setList((l) => l.filter((x) => x.k !== g.k)); if (add) toast.info("Đã thêm vào cuối danh sách, viết câu trả lời rồi lưu"); } catch (e) { toast.err(e.message); }
  };
  return (
    <div className="mb-3 rounded-lg border border-line bg-paper p-3">
      <p className="text-sm font-semibold">Học sinh hỏi, chưa có câu trả lời · {list.length}</p>
      <ul className="scrollbar-thin mt-2 max-h-60 space-y-1 overflow-y-auto">
        {list.map((g) => (
          <li key={g.k} className="flex items-center gap-1.5 text-sm">
            <span className="min-w-0 flex-1 break-words">{g.q}{g.ids.length > 1 && <span className="text-ink-soft"> · {g.ids.length} lần</span>}{g.ai && <span className="text-ink-soft"> · AI đã trả lời</span>}</span>
            <button type="button" onClick={() => done(g, true)} className="rounded p-1.5 text-accent hover:bg-cream" title="Thêm vào Hỏi đáp" aria-label={`Thêm vào Hỏi đáp: ${g.q}`}><Plus size={15} /></button>
            <button type="button" onClick={() => done(g, false)} className="rounded p-1.5 text-ink-soft hover:bg-cream" title="Bỏ qua" aria-label={`Bỏ qua: ${g.q}`}><X size={15} /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}
