import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Eye, EyeOff, ExternalLink, Lock, Pencil, Plus, RefreshCw, Search, Sparkles, Trash2, Unlock, Wand2 } from "lucide-react";
import { api } from "../../lib/store";
import { ADMIN_DEFAULTS } from "../../lib/salarySync";
import { CHECKPOINTS, DIFFICULTIES, LEVELS, STRENGTHS, SUBJECT_GROUPS, difficultyOf, levelOf, strengthOf } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { isUrl, normalize } from "../../lib/text";
import { isActive } from "../../lib/visibility";
import { presetKey } from "../../lib/presets";
import { formatName, nameKey } from "../../lib/names";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import { scheduleText } from "../../components/ClassCard";
import Markdown from "../../components/Markdown";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import { Drawer, Field, Seg, Toggle, confirmBox } from "./ui";

/* Gợi ý độ khó theo lực học, sắp đề phù hợp lên đầu. */
export function candidatesFor(exams, cls, cp, all = false) {
  const want = strengthOf(cls.strength).suggest;
  const order = { [want]: 0, medium: 1, easy: 2, hard: 2 };
  return exams
    .filter((e) => e.group === cls.group && (all || ((!e.level || e.level === cls.level) && e.checkpoint === cp)))
    .sort((a, b) => (order[a.difficulty] ?? 3) - (order[b.difficulty] ?? 3) || a.title.localeCompare(b.title));
}

function DiffDot({ id }) {
  const d = difficultyOf(id);
  return <span className="inline-flex items-center gap-1 rounded-md border border-ink/20 px-1.5 text-[11px] font-bold" style={{ background: `${d.color}33` }}><span className="h-2 w-2 rounded-full" style={{ background: d.color }} />{d.label}</span>;
}

function ExamSlot({ cls, cp, exams, examById, onAssign }) {
  const a = cls.assignments?.[cp.id];
  const current = a?.examId ? examById[a.examId] : null;
  const [all, setAll] = useState(false);
  const [peek, setPeek] = useState(false);
  const [busy, setBusy] = useState(false);
  const list = candidatesFor(exams, cls, cp.id, all);
  const want = strengthOf(cls.strength).suggest;
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const run = async (exam, open) => { setBusy(true); await onAssign(cls, cp.id, exam, open); setBusy(false); };

  return (
    <div className={`rounded-2xl border p-3 transition ${a?.open ? "border-ink bg-mint/15" : "border-ink/15 bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-xl font-bold">{cp.label}</span>
        {when && <span className="text-xs text-ink-soft">dự kiến {fmtDate(when)}</span>}
        <div className="ml-auto flex items-center gap-2">
          {current && <Toggle small checked={!!a.open} onChange={(v) => run(current, v)} label={a.open ? <span className="flex items-center gap-1 text-ink"><Unlock size={14} />Đang mở</span> : <span className="flex items-center gap-1 text-ink-soft"><Lock size={14} />Đang khoá</span>} />}
        </div>
      </div>
      <div className="relative mt-2">
        <select disabled={busy} className="field appearance-none pr-9" value={a?.examId || ""}
          onChange={(e) => { const ex = examById[e.target.value]; run(ex || null, ex ? !!a?.open : false); }}>
          <option value="">— Chưa giao đề —</option>
          {current && !list.some((x) => x.id === current.id) && <option value={current.id}>{current.title} (đang giao)</option>}
          {list.map((e) => <option key={e.id} value={e.id}>{e.difficulty === want ? "★ " : ""}{e.title} · {difficultyOf(e.difficulty).label}{all ? ` · ${levelOf(e.level).label} · ${e.checkpoint}` : ""}</option>)}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
        <span className="text-ink-soft">{list.length} đề phù hợp · ★ = gợi ý mức <b>{difficultyOf(want).label}</b></span>
        <button type="button" onClick={() => setAll(!all)} className="font-semibold text-violet hover:underline">{all ? "Chỉ đề đúng buổi & khoá" : "Xem mọi đề cùng môn"}</button>
        {current && <button type="button" onClick={() => setPeek(!peek)} className="ml-auto flex items-center gap-1 font-semibold text-ink-soft hover:text-ink"><Eye size={13} />{peek ? "Ẩn đề" : "Xem đề"}</button>}
      </div>
      {current && <div className="mt-2 flex items-center gap-2 text-xs"><DiffDot id={current.difficulty} />{current.durationMin ? <span className="text-ink-soft">{current.durationMin} phút</span> : null}</div>}
      <AnimatePresence>
        {peek && current && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 max-h-72 overflow-y-auto rounded-xl border border-ink/10 bg-paper p-4 text-sm scrollbar-thin"><Markdown>{current.content}</Markdown></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const rid = () => Math.random().toString(36).slice(2, 9);

// Bảng sản phẩm cuối khoá: thứ tự dòng = thứ tự thuyết trình. Dán được thẳng từ Excel.
function ProjectsEditor({ rows, onChange, leaves = {} }) {
  const [paste, setPaste] = useState(null);
  const set = (id, k, v) => onChange(rows.map((r) => (r.id === id ? { ...r, [k]: v } : r)));
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= rows.length) return; const n = [...rows]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  const shuffle = () => { const n = [...rows]; for (let i = n.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [n[i], n[j]] = [n[j], n[i]]; } onChange(n); };
  const importText = () => {
    const lines = paste.split(/\r?\n/).map((l) => l.split("\t").map((x) => x.trim())).filter((c) => c.some(Boolean));
    if (lines[0] && /tên|học sinh|stt|họ/i.test(lines[0].join(" "))) lines.shift();
    const parsed = lines.map((c) => {
      const cells = /^\d+$/.test(c[0] || "") ? c.slice(1) : c; // bỏ cột STT nếu có
      return { id: rid(), name: cells[0] || "", _new: true, product: cells[1] || "", slidesUrl: cells[2] || "", productUrl: cells[3] || "" };
    });
    onChange([...rows, ...parsed]); setPaste(null); toast.ok(`Đã thêm ${parsed.length} dòng`);
  };
  const cell = "w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm outline-none hover:border-line focus:border-ink focus:bg-white";
  return (
    <section className="chunk-sm p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="mr-auto font-display text-xl font-extrabold">Học sinh & sản phẩm cuối khoá</h4>
        <button type="button" onClick={() => setPaste(paste === null ? "" : null)} className="btn btn-ghost !px-3 !py-1.5 !text-sm">Dán từ Excel</button>
        <button type="button" onClick={shuffle} disabled={rows.length < 2} className="btn btn-ghost !px-3 !py-1.5 !text-sm">Bốc thăm thứ tự</button>
      </div>
      {paste !== null && (
        <div className="mt-3 rounded-lg border border-line bg-paper p-3">
          <p className="text-xs text-ink-soft">Copy các cột trong Excel theo thứ tự: <b>Học sinh · Tên sản phẩm · Link slides · Link sản phẩm</b> (cột STT ở đầu, dòng tiêu đề có thể giữ nguyên) rồi dán vào đây.</p>
          <textarea autoFocus value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} className="field mt-2 font-mono text-xs" />
          <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => setPaste(null)} className="btn btn-ghost !py-1.5 !text-sm">Huỷ</button><button type="button" onClick={importText} disabled={!paste.trim()} className="btn btn-primary !py-1.5 !text-sm">Thêm vào bảng</button></div>
        </div>
      )}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">
            <tr><th className="w-12 px-2 py-1.5">Lượt</th><th className="px-2 py-1.5">Học sinh</th><th className="px-2 py-1.5" title="Số lần rời trang khi làm đề">Rời trang</th><th className="px-2 py-1.5">Tên sản phẩm</th><th className="px-2 py-1.5">Link slides</th><th className="px-2 py-1.5">Link sản phẩm</th><th className="w-24" /></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-t border-line">
                <td className="px-2 font-mono text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</td>
                <td><input className={cell} value={r.name} onChange={(e) => set(r.id, "name", e.target.value)} placeholder="Họ tên" /></td>
                <td className="whitespace-nowrap px-2 font-mono text-xs">{leaves[r.id] ? Object.entries(leaves[r.id]).map(([cp, n]) => <span key={cp} className={`mr-1.5 ${n >= 3 ? "font-semibold text-coral" : "text-ink-soft"}`}>{cp.replace("s", "B")}:{n}</span>) : <span className="text-ink-soft/50">—</span>}</td>
                <td><input className={cell} value={r.product} onChange={(e) => set(r.id, "product", e.target.value)} placeholder="Tên sản phẩm" /></td>
                <td><input className={`${cell} ${r.slidesUrl && !isUrl(r.slidesUrl) ? "!border-coral" : ""}`} value={r.slidesUrl} onChange={(e) => set(r.id, "slidesUrl", e.target.value)} placeholder="https://" /></td>
                <td><input className={`${cell} ${r.productUrl && !isUrl(r.productUrl) ? "!border-coral" : ""}`} value={r.productUrl} onChange={(e) => set(r.id, "productUrl", e.target.value)} placeholder="https://" /></td>
                <td className="whitespace-nowrap text-right">
                  <button type="button" onClick={() => move(i, -1)} className="rounded p-1 text-ink-soft hover:bg-cream" title="Lên"><ChevronDown size={15} className="rotate-180" /></button>
                  <button type="button" onClick={() => move(i, 1)} className="rounded p-1 text-ink-soft hover:bg-cream" title="Xuống"><ChevronDown size={15} /></button>
                  <button type="button" onClick={() => onChange(rows.filter((x) => x.id !== r.id))} className="rounded p-1 text-ink-soft hover:bg-cream" title="Xoá"><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={() => onChange([...rows, { id: rid(), name: "", product: "", slidesUrl: "", productUrl: "", _new: true }])} className="mt-2 flex items-center gap-1 text-sm font-semibold text-accent hover:underline"><Plus size={15} /> Thêm học sinh</button>
      <p className="mt-2 text-xs text-ink-soft">Học sinh tự ghi tên khi làm bài checkpoint 1. Bảng hiện ở trang lớp; thứ tự dòng là thứ tự thuyết trình.</p>
    </section>
  );
}

function ClassEditor({ cls, onClose }) {
  const { exams, setClasses, presets } = useAdmin();
  const preset = presets?.[presetKey(cls)] || {};
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);
  const [form, setForm] = useState(cls);
  const [students, setStudents] = useState(null);
  const [studentsSaved, setStudentsSaved] = useState([]);
  useEffect(() => { api.listStudents(cls.id).then((l) => { const rows = l.map((r) => ({ id: r.id, name: r.name || "", product: r.product || "", slidesUrl: r.slidesUrl || "", productUrl: r.productUrl || "" })); setStudents(rows); setStudentsSaved(rows); }); }, [cls.id]);
  const [leaves, setLeaves] = useState({});
  useEffect(() => { api.listLeaves(cls.id).then((l) => setLeaves(l.reduce((m, f) => ({ ...m, [f.studentKey]: { ...(m[f.studentKey] || {}), [f.checkpoint]: f.count } }), {}))); }, [cls.id]);
  const studentsDirty = students && JSON.stringify(students) !== JSON.stringify(studentsSaved);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));
  const dirty = ["hidden", "strength", "slidesUrl", "productUrl", "resourceUrl", "noteForStudents", "code", "group", "level", "startDate", "totalSessions", "campus"].some((k) => (form[k] ?? "") !== (cls[k] ?? "")) || studentsDirty;
  const bad = ["slidesUrl", "productUrl", "resourceUrl"].filter((k) => form[k] && !isUrl(form[k])).concat((students || []).flatMap((r) => [r.slidesUrl, r.productUrl]).filter((u) => u && !isUrl(u)));
  const p = estimateSession(form);

  const save = async () => {
    if (bad.length) return toast.err("Có đường link chưa đúng (cần bắt đầu bằng https://)");
    setSaving(true);
    const patch = { hidden: !!form.hidden, strength: form.strength, slidesUrl: (form.slidesUrl || "").trim(), productUrl: (form.productUrl || "").trim(), resourceUrl: (form.resourceUrl || "").trim(), noteForStudents: (form.noteForStudents || "").trim() };
    if (cls.manual) Object.assign(patch, { code: form.code.trim().toUpperCase(), group: form.group, level: form.level, startDate: form.startDate, totalSessions: Number(form.totalSessions) || 14, campus: form.campus });
    try {
      await api.saveClass(cls.id, patch); setClasses((list) => list.map((c) => (c.id === cls.id ? { ...c, ...patch } : c)));
      if (studentsDirty) {
        const rows = students.filter((r) => r.name.trim()).map((r, i) => {
          const name = formatName(r.name);
          return { id: r._new ? nameKey(name) || rid() : r.id, name, nameKey: r._new ? nameKey(name) : undefined, order: i + 1, product: r.product.trim(), slidesUrl: r.slidesUrl.trim(), productUrl: r.productUrl.trim() };
        });
        const keep = new Set(rows.map((r) => r.id));
        const removed = studentsSaved.map((r) => r.id).filter((id) => !keep.has(id));
        await api.saveStudents(cls.id, rows, removed);
        const fresh = rows.map(({ id, name, product, slidesUrl, productUrl }) => ({ id, name, product, slidesUrl, productUrl }));
        setStudents(fresh); setStudentsSaved(fresh);
      }
      toast.ok("Đã lưu");
    }
    catch (e) { toast.err(e.message); }
    setSaving(false);
  };
  const assign = async (c, cp, exam, open) => {
    try {
      await api.setAssignment(c.id, cp, exam, open);
      const upd = (x) => { const as = { ...(x.assignments || {}) }; if (exam) as[cp] = { examId: exam.id, open: !!open }; else delete as[cp]; return { ...x, assignments: as }; };
      setClasses((list) => list.map((x) => (x.id === c.id ? upd(x) : x)));
      setForm((f) => upd(f));
      toast.ok(exam ? (open ? "Đã mở đề cho học sinh" : "Đã giao đề (đang khoá)") : "Đã gỡ đề");
    } catch (e) { toast.err(e.message); }
  };
  const remove = async () => {
    if (!confirmBox(`Xoá lớp ${cls.code} khỏi trang? Đề đã giao cũng bị gỡ. (Đồng bộ lại sẽ thêm lại lớp ở trạng thái ẩn.)`)) return;
    await api.deleteClass(cls.id); setClasses((l) => l.filter((c) => c.id !== cls.id)); onClose(); toast.ok("Đã xoá lớp");
  };
  const linkField = (k, label, hint) => (
    <Field label={label} hint={hint}>
      <div className="flex gap-2">
        <input className={`field ${form[k] && !isUrl(form[k]) ? "!border-coral" : ""}`} placeholder={preset[k] ? `Theo mẫu ${presetKey(cls)}: ${preset[k]}` : "https://..."} value={form[k] || ""} onChange={set(k)} />
        {isUrl(form[k] || preset[k]) && <a href={form[k] || preset[k]} target="_blank" rel="noreferrer" className="btn btn-ghost !px-3" title="Mở thử"><ExternalLink size={16} /></a>}
      </div>
    </Field>
  );

  return (
    <Drawer open width="max-w-3xl" onClose={onClose} title={<span className="flex items-center gap-3"><GroupEmoji group={form.group} size={36} />{form.code}<LevelPill level={form.level} /></span>}
      footer={<>
        <button onClick={remove} className="btn btn-ghost !text-coral"><Trash2 size={16} /> Xoá</button>
        <span className="ml-auto text-xs text-ink-soft">{dirty ? "Có thay đổi chưa lưu" : "Đề được lưu ngay khi chọn"}</span>
        <button onClick={save} disabled={!dirty || saving} className="btn btn-primary">{saving ? "Đang lưu..." : <><Check size={16} /> Lưu thay đổi</>}</button>
      </>}>
      <div className="space-y-6">
        <section className="chunk-sm grid gap-4 p-4 sm:grid-cols-2">
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            <Toggle checked={!form.hidden} onChange={(v) => setForm((f) => ({ ...f, hidden: !v }))} label={form.hidden ? "Đang ẩn với học sinh" : "Đang hiện với học sinh"} />
            <span className="text-xs text-ink-soft">{form.group} · {form.campus} · {scheduleText(form)} · {p.finished ? "đã xong" : `buổi ${p.session}/${p.total}`}</span>
          </div>
          {cls.manual && <>
            <Field label="Mã lớp"><input className="field uppercase" value={form.code} onChange={set("code")} /></Field>
            <Field label="Cơ sở"><input className="field" value={form.campus || ""} onChange={set("campus")} /></Field>
            <Field label="Môn"><select className="field" value={form.group} onChange={set("group")}>{SUBJECT_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
            <Field label="Khoá"><select className="field" value={form.level} onChange={set("level")}>{LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></Field>
            <Field label="Ngày khai giảng"><input type="date" className="field" value={form.startDate || ""} onChange={set("startDate")} /></Field>
            <Field label="Số buổi"><input type="number" min="1" className="field" value={form.totalSessions || 14} onChange={set("totalSessions")} /></Field>
          </>}
          <div className="sm:col-span-2">
            <span className="label">Lực học của lớp <span className="font-normal">(học sinh không thấy)</span></span>
            <Seg value={form.strength || "average"} onChange={set("strength")} options={STRENGTHS.map((s) => ({ ...s, color: s.color }))} />
            <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-soft"><Sparkles size={13} className="text-violet" /> Gợi ý giao đề mức <b>{difficultyOf(strengthOf(form.strength).suggest).label}</b> — đề hợp nhất được đánh dấu ★</p>
          </div>
          <div className="sm:col-span-2"><Field label="Lời nhắn cho học sinh (hiện ở đầu trang lớp)"><input className="field" maxLength={160} placeholder="VD: Buổi sau mang tai nghe nhé!" value={form.noteForStudents || ""} onChange={set("noteForStudents")} /></Field></div>
        </section>

        <section>
          <h4 className="mb-2 font-display text-2xl font-extrabold">Giao đề checkpoint</h4>
          <div className="grid gap-3">
            {CHECKPOINTS.map((cp) => <ExamSlot key={cp.id} cls={form} cp={cp} exams={exams} examById={examById} onAssign={assign} />)}
          </div>
        </section>

        {students ? <ProjectsEditor rows={students} onChange={setStudents} leaves={leaves} /> : <p className="text-sm text-ink-soft">Đang tải danh sách học sinh...</p>}

        <section className="chunk-sm space-y-4 p-4">
          <h4 className="font-display text-xl font-extrabold">Đường link của lớp</h4>
          <p className="-mt-2 text-xs text-ink-soft">Để trống thì dùng link của mẫu <b>{presetKey(cls) || "—"}</b> (Quản trị → Mẫu theo mã lớp).</p>
          {linkField("slidesUrl", "Slide bài học", "Thư mục / bài trình chiếu Google Slides, Canva...")}
          {linkField("productUrl", "Sản phẩm cuối khoá", "Studio Scratch, thư mục Drive, trang showcase...")}
          {linkField("resourceUrl", "Tài nguyên môn học", "Hình ảnh, âm thanh, file mẫu học sinh cần tải")}
        </section>
        {cls.syncedAt && <p className="text-xs text-ink-soft">Đồng bộ lần cuối từ Salary Tracker: {new Date(cls.syncedAt).toLocaleString("vi-VN")}</p>}
      </div>
    </Drawer>
  );
}

function BulkBar({ ids, clear }) {
  const { classes, exams, setClasses } = useAdmin();
  const [cp, setCp] = useState("s5");
  const [examId, setExamId] = useState("");
  const [open, setOpen] = useState(false);
  const sel = classes.filter((c) => ids.includes(c.id));
  const groups = [...new Set(sel.map((c) => c.group))];
  const pool = exams.filter((e) => groups.length === 1 && e.group === groups[0]);
  const patchAll = async (patch, msg) => { await api.bulkUpdateClasses(ids, patch); setClasses((l) => l.map((c) => (ids.includes(c.id) ? { ...c, ...patch } : c))); toast.ok(msg); };
  const assignAll = async () => {
    const exam = exams.find((e) => e.id === examId);
    for (const c of sel) await api.setAssignment(c.id, cp, exam || null, exam ? open : false);
    setClasses((l) => l.map((c) => { if (!ids.includes(c.id)) return c; const as = { ...(c.assignments || {}) }; if (exam) as[cp] = { examId: exam.id, open }; else delete as[cp]; return { ...c, assignments: as }; }));
    toast.ok(`Đã cập nhật ${cp} cho ${sel.length} lớp`);
  };
  return (
    <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
      className="chunk fixed inset-x-3 bottom-3 z-40 flex flex-wrap items-center gap-2 bg-ink p-3 text-white shadow-chunk-lg lg:left-[268px]">
      <span className="font-display text-lg font-bold">{ids.length} lớp</span>
      <button onClick={() => patchAll({ hidden: false }, "Đã bật hiện")} className="btn btn-mint !py-1.5 !text-sm"><Eye size={15} /> Hiện</button>
      <button onClick={() => patchAll({ hidden: true }, "Đã ẩn")} className="btn btn-ghost !py-1.5 !text-sm"><EyeOff size={15} /> Ẩn</button>
      <select className="rounded-lg border border-white/20 bg-ink px-2 py-1.5 text-sm" defaultValue="" onChange={(e) => e.target.value && patchAll({ strength: e.target.value }, "Đã đặt lực học")}>
        <option value="">Đặt lực học…</option>{STRENGTHS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
      </select>
      <span className="mx-1 hidden h-6 w-px bg-white/20 sm:block" />
      <select value={cp} onChange={(e) => setCp(e.target.value)} className="rounded-lg border border-white/20 bg-ink px-2 py-1.5 text-sm">{CHECKPOINTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
      <select value={examId} onChange={(e) => setExamId(e.target.value)} disabled={groups.length !== 1} className="max-w-[220px] rounded-lg border border-white/20 bg-ink px-2 py-1.5 text-sm">
        <option value="">{groups.length === 1 ? "— Gỡ đề —" : "Chọn lớp cùng môn để giao"}</option>
        {pool.map((e) => <option key={e.id} value={e.id}>{e.title} · {difficultyOf(e.difficulty).label}</option>)}
      </select>
      <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} /> mở luôn</label>
      <button onClick={assignAll} disabled={groups.length !== 1} className="btn btn-sun !py-1.5 !text-sm"><Wand2 size={15} /> Áp dụng</button>
      <button onClick={clear} className="ml-auto text-sm text-white/70 hover:text-white">Bỏ chọn</button>
    </motion.div>
  );
}

export default function ClassesAdmin({ onSync, syncing }) {
  const { classes, exams, setClasses } = useAdmin();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("all");
  const [vis, setVis] = useState("all");
  const [sel, setSel] = useState([]);
  const editId = params.get("edit");
  const editing = classes.find((c) => c.id === editId) || null;
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);

  const list = classes
    .filter((c) => !q || normalize(`${c.code} ${c.group} ${c.campus}`).includes(normalize(q)))
    .filter((c) => level === "all" || c.level === level)
    .filter(isActive)
    .filter((c) => vis === "all" || (vis === "on" ? !c.hidden : c.hidden))
    .sort((a, b) => a.code.localeCompare(b.code));

  const quickStrength = async (c, strength) => { await api.saveClass(c.id, { strength }); setClasses((l) => l.map((x) => (x.id === c.id ? { ...x, strength } : x))); };
  const quickShow = async (c, show) => { const hidden = !show; await api.saveClass(c.id, { hidden }); setClasses((l) => l.map((x) => (x.id === c.id ? { ...x, hidden } : x))); };
  const addManual = async () => {
    const code = window.prompt("Mã lớp (VD: TRIAL-PT 21/12):");
    if (!code) return;
    const id = `manual-${Date.now().toString(36)}`;
    const data = { ...ADMIN_DEFAULTS, id, manual: true, code: code.trim().toUpperCase(), group: "Python", level: "basic", campus: "", startDate: new Date().toISOString().slice(0, 10), totalSessions: 14, createdAt: Date.now() };
    await api.saveClass(id, data); setClasses((l) => [...l, data]); setParams({ edit: id });
  };
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="pb-24">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Lớp học & giao đề</h1><p className="text-sm text-ink-soft">Các lớp đang học, lấy từ Salary Tracker. Lớp chưa khai giảng hoặc đã xong không hiện ở đây và trên web.</p></div>
        <button onClick={addManual} className="btn btn-ghost"><Plus size={16} /> Lớp thủ công</button>
        <button onClick={onSync} disabled={syncing} className="btn btn-sun"><RefreshCw size={16} className={syncing ? "animate-spin" : ""} /> Đồng bộ</button>
      </div>

      <div className="chunk mt-5 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-[200px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" /><input className="field !pl-9" placeholder="Tìm mã lớp, môn, cơ sở..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Seg value={level} onChange={setLevel} options={[{ id: "all", label: "Mọi khoá" }, ...LEVELS]} />
        <Seg value={vis} onChange={setVis} options={[{ id: "all", label: "Mọi trạng thái" }, { id: "on", label: "Đang hiện" }, { id: "off", label: "Đang ẩn" }]} />
      </div>

      <div className="chunk mt-4 overflow-hidden">
        <div className="hidden grid-cols-[32px_1.3fr_1fr_190px_1.6fr_92px_44px] items-center gap-3 border-b border-ink bg-cream px-4 py-2 text-xs font-bold uppercase tracking-wide text-ink-soft lg:grid">
          <input type="checkbox" aria-label="Chọn tất cả" checked={list.length > 0 && list.every((c) => sel.includes(c.id))} onChange={(e) => setSel(e.target.checked ? list.map((c) => c.id) : [])} />
          <span>Lớp</span><span>Lịch · tiến độ</span><span>Lực học</span><span>Checkpoint</span><span>Hiện</span><span />
        </div>
        <motion.div layout>
          <AnimatePresence initial={false}>
            {list.map((c) => {
              const p = estimateSession(c);
              return (
                <motion.div key={c.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}
                  className={`grid grid-cols-[32px_1fr_44px] items-center gap-3 border-b border-ink/10 px-4 py-3 transition last:border-0 lg:grid-cols-[32px_1.3fr_1fr_190px_1.6fr_92px_44px] ${sel.includes(c.id) ? "bg-violet-soft/60" : "hover:bg-paper"}`}>
                  <input type="checkbox" checked={sel.includes(c.id)} onChange={() => toggle(c.id)} aria-label={`Chọn ${c.code}`} />
                  <button onClick={() => setParams({ edit: c.id })} className="flex min-w-0 items-center gap-3 text-left">
                    <GroupEmoji group={c.group} size={36} />
                    <div className="min-w-0"><div className="font-display text-lg font-bold leading-tight">{c.code}</div><div className="flex items-center gap-1.5 text-xs text-ink-soft">{c.group} <LevelPill level={c.level} className="!py-0 !text-[10px]" /></div></div>
                  </button>
                  <div className="hidden text-xs text-ink-soft lg:block">
                    <div>{c.campus} · {scheduleText(c)}</div>
                    <div className="mt-1 flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-cream"><div className="h-full bg-violet" style={{ width: `${(Math.min(p.session, p.total) / p.total) * 100}%` }} /></div>{p.finished ? "Đã xong" : p.started ? `B${p.session}/${p.total}` : "Chưa khai giảng"}</div>
                  </div>
                  <div className="hidden lg:block"><Seg size="sm" value={c.strength || "average"} onChange={(v) => quickStrength(c, v)} options={STRENGTHS.map((s) => ({ id: s.id, label: s.label === "Trung bình" ? "TB" : s.label, color: s.color }))} /></div>
                  <div className="col-span-3 col-start-2 flex flex-wrap gap-1.5 lg:col-span-1 lg:col-start-auto">
                    {CHECKPOINTS.map((cp) => {
                      const a = c.assignments?.[cp.id]; const e = a?.examId ? examById[a.examId] : null;
                      if (cp.id === "trial" && !e) return null;
                      return (
                        <button key={cp.id} onClick={() => setParams({ edit: c.id })} title={e ? e.title : "Chưa giao đề"}
                          className={`flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-bold transition hover:-translate-y-0.5 ${e ? (a.open ? "border-ink bg-mint" : "border-ink bg-white") : "border-dashed border-ink/25 text-ink-soft"}`}>
                          {e && <span className="h-2 w-2 rounded-full" style={{ background: difficultyOf(e.difficulty).color }} />}
                          {cp.label.replace("Buổi ", "B")}{e ? (a.open ? <Unlock size={10} /> : <Lock size={10} />) : <Plus size={10} />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="hidden lg:block"><Toggle small checked={!c.hidden} onChange={(v) => quickShow(c, v)} /></div>
                  <button onClick={() => setParams({ edit: c.id })} className="col-start-3 row-start-1 rounded-lg p-2 hover:bg-cream lg:col-start-auto lg:row-start-auto" aria-label="Sửa"><Pencil size={16} /></button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {!list.length && <div className="p-10 text-center text-sm text-ink-soft">Không có lớp nào khớp bộ lọc.</div>}
        </motion.div>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-soft">
        {DIFFICULTIES.map((d) => <span key={d.id} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />Đề {d.label.toLowerCase()}</span>)}
        <span className="flex items-center gap-1"><Unlock size={12} /> đang mở cho học sinh</span><span className="flex items-center gap-1"><Lock size={12} /> đã giao, đang khoá</span>
      </div>

      <AnimatePresence>{sel.length > 0 && <BulkBar ids={sel} clear={() => setSel([])} />}</AnimatePresence>
      {editing && <ClassEditor key={editing.id} cls={editing} onClose={() => setParams({})} />}
    </div>
  );
}
