import { useEffect, useRef, useState } from "react";
import { Check, Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import { DEFAULT_MESSAGES, FIELDS, fillMessage, valuesFor } from "../../lib/messages";
import { api } from "../../lib/store";
import { useAdmin } from "./AdminApp";
import ClassSelect, { sortClasses } from "./ClassSelect";
import { Field, confirmBox } from "./ui";

export default function MessagesAdmin() {
  const { classes } = useAdmin();
  const [classId, setClassId] = useState(() => sortClasses(classes)[0]?.id || "");
  const [saved, setSaved] = useState(null);
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");
  const [cur, setCur] = useState("");
  const [students, setStudents] = useState(null);
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const touched = useRef(""); // mẫu đã đặt con trỏ; chưa đặt thì chèn vào cuối
  const cls = classes.find((c) => c.id === classId);

  const load = () => { setErr(""); api.getMessages().then((l) => { const v = l?.length ? l : DEFAULT_MESSAGES; setSaved(v); setList(v); setCur(v[0].id); }).catch((e) => setErr(e.message)); };
  useEffect(load, []);
  useEffect(() => {
    let live = true; setStudents(null);
    if (classId) api.listStudents(classId).then((l) => live && setStudents(l)).catch(() => live && toast.err("Chưa tải được danh sách học sinh của lớp"));
    return () => { live = false; };
  }, [classId]);

  if (err) return <div className="chunk p-8 text-center"><p className="text-sm">Chưa tải được mẫu tin nhắn. {err}</p><button type="button" onClick={load} className="btn btn-ghost mt-3">Thử lại</button></div>;
  if (!list) return <Spinner />;
  const msg = list.find((m) => m.id === cur) || list[0];
  const dirty = JSON.stringify(list) !== JSON.stringify(saved);
  const patch = (k, v) => setList((l) => l.map((m) => (m.id === msg.id ? { ...m, [k]: v } : m)));
  const out = cls ? fillMessage(msg.body, valuesFor(cls, students)) : { text: msg.body, empty: [] };

  const insert = (f) => {
    const el = box.current; const on = touched.current === msg.id;
    const a = on ? el.selectionStart : msg.body.length; const z = on ? el.selectionEnd : a; const token = `[${f}]`;
    patch("body", msg.body.slice(0, a) + token + msg.body.slice(z));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + token.length, a + token.length); });
  };
  const add = () => { const id = `m${Date.now().toString(36)}`; setList((l) => [...l, { id, title: "Mẫu mới", body: "Lớp [Mã lớp]: " }]); setCur(id); };
  const remove = async () => {
    if (!(await confirmBox(`Xoá mẫu "${msg.title}"?`))) return;
    const rest = list.filter((m) => m.id !== msg.id); setList(rest); setCur(rest[0].id);
  };
  const save = async () => {
    if (list.some((m) => !m.title.trim() || !m.body.trim())) return toast.err("Mỗi mẫu cần có tên và nội dung");
    setBusy(true);
    try { await api.saveMessages(list); setSaved(list); toast.ok("Đã lưu mẫu tin nhắn"); } catch (e) { toast.err(e.message); }
    setBusy(false);
  };
  const copy = () => navigator.clipboard.writeText(out.text).then(() => toast.ok("Đã chép tin nhắn"), () => toast.err("Trình duyệt không cho chép, hãy bôi đen nội dung để chép"));

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 max-sm:basis-full"><h1 className="font-display text-3xl font-extrabold">Mẫu tin nhắn</h1><p className="text-sm text-ink-soft">Chọn lớp và mẫu, thông tin lớp được điền sẵn. Chép rồi dán vào nhóm lớp.</p></div>
        <button type="button" onClick={() => { setList(saved); setCur(saved[0].id); }} disabled={!dirty} className="btn btn-ghost"><RotateCcw size={15} /> Hoàn tác</button>
        <button type="button" onClick={save} disabled={!dirty || busy} className="btn btn-primary"><Check size={16} /> {busy ? "Đang lưu..." : "Lưu mẫu"}</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {list.map((m) => <button type="button" key={m.id} aria-pressed={m.id === msg.id} onClick={() => setCur(m.id)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${m.id === msg.id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}>{m.title || "Chưa đặt tên"}</button>)}
        <button type="button" onClick={add} className="flex items-center gap-1 px-2 text-sm font-semibold text-accent hover:underline"><Plus size={15} /> Thêm mẫu</button>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="chunk p-4">
          <Field label="Tên mẫu"><input className="field" maxLength={60} value={msg.title} onChange={(e) => patch("title", e.target.value)} /></Field>
          <div className="mt-3"><Field label="Nội dung"><textarea ref={box} onFocus={() => { touched.current = msg.id; }} rows={10} maxLength={2000} className="field leading-6" value={msg.body} onChange={(e) => patch("body", e.target.value)} /></Field></div>
          <p className="label mt-3">Chèn thông tin lớp</p>
          <div className="flex flex-wrap gap-1.5">{FIELDS.map((f) => <button type="button" key={f} onClick={() => insert(f)} className="rounded-md border border-line bg-paper px-2 py-1 text-xs font-semibold hover:border-ink">{f}</button>)}</div>
          {list.length > 1 && <button type="button" onClick={remove} className="mt-4 flex items-center gap-1 text-sm font-semibold text-coral hover:underline"><Trash2 size={14} /> Xoá mẫu này</button>}
        </section>
        <section className="chunk flex flex-col p-4">
          <p className="label">Lớp nhận tin</p>
          {cls ? <ClassSelect classes={classes} value={classId} onChange={setClassId} /> : <p className="text-sm text-ink-soft">Chưa có lớp nào.</p>}
          <p className="label mt-4">Tin nhắn hoàn chỉnh</p>
          <div className="flex-1 whitespace-pre-wrap break-words rounded-lg border border-line bg-paper p-4 text-[15px] leading-6">{out.text}</div>
          {out.empty.length > 0 && <p className="mt-2 text-sm text-coral">Lớp này chưa có thông tin cho: {out.empty.join(", ")}. Sửa tay trước khi gửi.</p>}
          <button type="button" onClick={copy} className="btn btn-primary mt-3"><Copy size={16} /> Chép tin nhắn</button>
        </section>
      </div>
    </div>
  );
}
