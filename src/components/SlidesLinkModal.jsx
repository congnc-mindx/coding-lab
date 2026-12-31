import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { api } from "../lib/store";
import { canvaUrl, sentenceCase, webUrl } from "../lib/text";
import { Modal, Select } from "./ui";
import { toast } from "./Toaster";

const FIELDS = [
  { key: "product", label: "Tên dự án", placeholder: "Ví dụ: Mê cung kho báu", hint: "Tự viết hoa chữ cái đầu. Tối đa 60 ký tự.", read: (v) => sentenceCase(v).slice(0, 60) },
  { key: "slidesUrl", label: "Link slides Canva", placeholder: "https://www.canva.com/design/...", url: true, read: canvaUrl, bad: "Chỉ nhận link của Canva.", hint: "Trong Canva: Chia sẻ, chọn Bất kỳ ai có liên kết, rồi Sao chép liên kết." },
  { key: "productUrl", label: "Link sản phẩm", placeholder: "https://", url: true, read: webUrl, bad: "Link chưa đúng, hoặc chỉ mở được trên máy của mình.", hint: "Mở thử ở cửa sổ ẩn danh để chắc người khác xem được." },
];
const valuesOf = (row) => Object.fromEntries(FIELDS.map((f) => [f.key, row?.[f.key] || ""]));

/** Học sinh tự gửi tên dự án, link slides và link sản phẩm (chỉ khi quản trị mở quyền cho lớp). */
export default function SlidesLinkModal({ cls, rows, studentId, onSaved, onClose }) {
  const [id, setId] = useState(() => studentId || (rows.some((r) => r.id === localStorage.getItem(`lm-me:${cls.id}`)) ? localStorage.getItem(`lm-me:${cls.id}`) : ""));
  const row = rows.find((r) => r.id === id);
  const [base, setBase] = useState(() => valuesOf(row)); // thông tin lúc mở form, để biết ô nào học sinh vừa sửa
  const [form, setForm] = useState(base);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = (v) => { const now = valuesOf(rows.find((r) => r.id === v)); setId(v); setBase(now); setForm(now); setErr(""); };
  // Chỉ gửi ô vừa đổi. Ô để trống thì giữ thông tin cũ, không xoá.
  const edited = FIELDS.filter((f) => form[f.key].trim() && form[f.key] !== base[f.key]);
  const bad = edited.filter((f) => !f.read(form[f.key])).map((f) => f.key);
  const patch = Object.fromEntries(edited.map((f) => [f.key, f.read(form[f.key])]).filter(([k, v]) => v !== (row?.[k] || "")));
  const ready = row && !bad.length && Object.keys(patch).length > 0;
  const save = async (e) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true); setErr("");
    try {
      await api.setStudentProject(cls.id, id, patch);
      toast.ok(`Đã lưu dự án của ${row.name}`);
      onSaved(id, patch);
    } catch (x) {
      setErr(x.code === "permission-denied" || x.code === "slides/closed" ? "Phần gửi dự án đang đóng. Nhờ thầy cô mở lại." : "Chưa lưu được. Kiểm tra mạng rồi thử lại.");
      setBusy(false);
    }
  };
  return (
    <Modal open onClose={onClose} dismissable={!busy} title="Gửi dự án cuối khoá" width="max-w-md">
      <form onSubmit={save}>
        <span className="label">Học sinh</span>
        <Select label="Học sinh" value={id} onChange={pick} placeholder="Chọn tên" options={rows.map((r, i) => ({ value: r.id, label: r.name, hint: String(i + 1).padStart(2, "0") }))} />
        {FIELDS.map((f) => {
          const wrong = bad.includes(f.key);
          return (
            <div key={f.key} className="mt-4">
              <label className="block"><span className="label">{f.label}</span>
                <span className="relative block">
                <input className={`field !pr-10 ${wrong ? "!border-coral" : ""}`} value={form[f.key]} onChange={(e) => { setForm((x) => ({ ...x, [f.key]: e.target.value })); setErr(""); }} onBlur={f.url ? undefined : () => setForm((x) => ({ ...x, [f.key]: f.read(x[f.key]) }))} placeholder={f.placeholder} disabled={!row || busy} maxLength={f.url ? undefined : 60} autoComplete="off" inputMode={f.url ? "url" : "text"} aria-invalid={wrong} />
                <Pencil size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
                </span>
              </label>
              <p className={`mt-1.5 text-xs ${wrong ? "font-semibold text-coral" : ""}`}>{wrong ? f.bad : f.hint}</p>
            </div>
          );
        })}
        <p className={`mt-4 text-xs ${err ? "font-semibold text-coral" : ""}`} role={err ? "alert" : undefined}>{err || "Bấm vào ô để điền hoặc sửa. Chưa có đủ thì để trống, gửi thêm sau."}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} disabled={busy} className="btn btn-ghost flex-1">Huỷ</button>
          <button disabled={!ready || busy} className="btn btn-primary flex-1">{busy ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : "Lưu"}</button>
        </div>
      </form>
    </Modal>
  );
}
