import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CircleCheck, Send } from "lucide-react";
import { FEEDBACK_KINDS } from "../lib/constants";
import { FEEDBACK_EVENT } from "../lib/feedback";
import { hiddenOn } from "../lib/guide";
import { api } from "../lib/store";
import { Modal } from "./ui";

const MAX = 500;
const GAP = 30000; // hai lần gửi cách nhau ít nhất 30 giây
const LAST = "lm-feedback-at";
const lastAt = () => { try { return Number(localStorage.getItem(LAST)) || 0; } catch { return 0; } };

/** Hộp gửi góp ý về trang web: chọn loại, viết vài dòng, không cần ghi tên. Đóng lại thì chữ đang viết vẫn còn. */
export default function FeedbackModal() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("idea");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    const on = () => { setSent(false); setErr(""); setOpen(true); };
    window.addEventListener(FEEDBACK_EVENT, on);
    return () => window.removeEventListener(FEEDBACK_EVENT, on);
  }, []);
  const exam = hiddenOn(pathname);
  useEffect(() => { if (exam) setOpen(false); }, [exam]);

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (body.length < 5) return setErr("Viết thêm vài chữ để người đọc hiểu ý bạn.");
    if (!navigator.onLine) return setErr("Đang mất mạng. Có mạng rồi bấm Gửi lại.");
    if (Date.now() - lastAt() < GAP) return setErr("Bạn vừa gửi xong. Đợi khoảng 30 giây rồi gửi tiếp.");
    setBusy(true); setErr("");
    try {
      await api.addFeedback({ kind, text: body, page: pathname.slice(0, 200) });
      try { localStorage.setItem(LAST, String(Date.now())); } catch { /* ẩn danh */ }
      setText(""); setSent(true);
    } catch { setErr("Chưa gửi được. Chữ bạn viết vẫn còn, thử lại sau ít phút."); }
    setBusy(false);
  };

  return (
    <Modal open={open} width="max-w-md" onClose={() => setOpen(false)} title={sent ? "Đã gửi góp ý" : "Góp ý về trang web"}>
      {sent ? (
        <div>
          <p className="flex gap-2.5 text-[15px] leading-6"><CircleCheck size={20} className="mt-0.5 shrink-0 text-mint" /> Cảm ơn bạn. Góp ý này sẽ được đọc để sửa trang tốt hơn.</p>
          <button type="button" autoFocus onClick={() => setOpen(false)} className="btn btn-primary mt-5 w-full">Xong</button>
        </div>
      ) : (
        <form onSubmit={send} noValidate>
          <div role="radiogroup" aria-label="Loại góp ý" className="grid grid-cols-3 gap-2">
            {FEEDBACK_KINDS.map((k) => (
              <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)}
                className={`rounded-lg border px-2 py-2.5 text-sm font-semibold transition ${kind === k.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{k.label}</button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="mb-1.5 block text-sm font-semibold">{FEEDBACK_KINDS.find((k) => k.id === kind).hint}</span>
            <textarea rows={4} maxLength={MAX} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} aria-invalid={!!err} className="field !text-base" placeholder="Viết ngắn gọn cũng được" />
          </label>
          <p className="mt-1 flex justify-between gap-3 text-xs text-ink-soft"><span>Không cần ghi tên hay số điện thoại.</span><span className="font-mono">{text.length}/{MAX}</span></p>
          {err && <p role="alert" className="mt-2 text-sm font-semibold text-coral">{err}</p>}
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost">Đóng</button>
            <button disabled={busy} className="btn btn-primary flex-1"><Send size={16} /> {busy ? "Đang gửi..." : "Gửi"}</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
