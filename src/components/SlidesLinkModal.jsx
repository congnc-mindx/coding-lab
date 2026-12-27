import { useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../lib/store";
import { canvaUrl } from "../lib/text";
import { Modal, Select } from "./ui";
import { toast } from "./Toaster";

/** Học sinh tự dán link Canva vào bảng thuyết trình (chỉ khi quản trị mở quyền cho lớp). */
export default function SlidesLinkModal({ cls, rows, studentId, onSaved, onClose }) {
  const [id, setId] = useState(() => studentId || (rows.some((r) => r.id === localStorage.getItem(`lm-me:${cls.id}`)) ? localStorage.getItem(`lm-me:${cls.id}`) : ""));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const row = rows.find((r) => r.id === id);
  const url = canvaUrl(text);
  const bad = text.trim() && !url;
  const save = async (e) => {
    e.preventDefault();
    if (!row || !url || busy) return;
    setBusy(true); setErr("");
    try {
      await api.setStudentSlides(cls.id, id, url);
      toast.ok(`Đã lưu link slides của ${row.name}`);
      onSaved(id, url);
    } catch (x) {
      setErr(x.code === "permission-denied" || x.code === "slides/closed" ? "Phần dán link đang đóng. Nhờ thầy cô mở lại." : "Chưa lưu được link. Kiểm tra mạng rồi thử lại.");
      setBusy(false);
    }
  };
  return (
    <Modal open onClose={onClose} dismissable={!busy} title="Dán link slides Canva" width="max-w-md">
      <form onSubmit={save}>
        <span className="label">Học sinh</span>
        <Select label="Học sinh" value={id} onChange={setId} placeholder="Chọn tên" options={rows.map((r, i) => ({ value: r.id, label: r.name, hint: String(i + 1).padStart(2, "0") }))} />
        <label className="mt-4 block"><span className="label">Link Canva</span>
          <input className={`field ${bad ? "!border-coral" : ""}`} value={text} onChange={(e) => { setText(e.target.value); setErr(""); }} placeholder="https://www.canva.com/design/..." autoComplete="off" inputMode="url" />
        </label>
        <p className={`mt-1.5 text-xs ${bad || err ? "font-semibold text-coral" : ""}`}>{err || (bad ? "Chỉ nhận link của Canva." : "Trong Canva: Chia sẻ, chọn Bất kỳ ai có liên kết, rồi Sao chép liên kết.")}</p>
        {row?.slidesUrl && <p className="mt-3 rounded-lg bg-sun/20 px-3 py-2 text-ink">{row.name} đã có link slides. Lưu sẽ thay link cũ.</p>}
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn btn-ghost flex-1">Huỷ</button>
          <button disabled={!row || !url || busy} className="btn btn-primary flex-1">{busy ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : "Lưu link"}</button>
        </div>
      </form>
    </Modal>
  );
}
