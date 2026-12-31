import { useEffect, useMemo, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Eye, EyeOff, ExternalLink, Lock, Pencil, Plus, RefreshCw, Shuffle, Sparkles, Trash2, Unlock, Users } from "lucide-react";
import { api } from "../../lib/store";
import { ADMIN_DEFAULTS } from "../../lib/salarySync";
import { checkpointOf, CHECKPOINTS, CLASS_CHECKPOINTS, DIFFICULTIES, LEVELS, STRENGTHS, SUBJECT_GROUPS, difficultyOf, levelOf, strengthOf } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { isUrl, normalize, sentenceCase } from "../../lib/text";
import { isFinished, statusOf } from "../../lib/visibility";
import { rosterError, uniqueId } from "../../lib/inherit";
import { isOpenNow, pickExam, windowOf } from "../../lib/assign";
import { hasPresentation, presetKey } from "../../lib/presets";
import { isRobotics } from "../../lib/subjects";
import { mergeRows } from "../../lib/roster";
import { formatName, nameKey } from "../../lib/names";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import { scheduleText } from "../../components/ClassCard";
import Markdown from "../../components/Markdown";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import InheritModal from "./InheritModal";
import { Drawer, Field, Seg, Select, Toggle, confirmBox } from "./ui";
import { promptDialog } from "../../components/ui/Modal";
import { Checkbox, SearchInput } from "../../components/ui";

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

function ExamSlot({ cls, cp, exams, examById, onMode, onOpen }) {
  const a = cls.assignments?.[cp.id] || {};
  const mode = a.mode === "manual" || a.mode === "none" ? a.mode : "auto";
  const current = a.examId ? examById[a.examId] : null;
  const auto = pickExam(exams, cls, cp.id);
  const [peek, setPeek] = useState(false);
  const [busy, setBusy] = useState(false);
  const order = { easy: 0, medium: 1, hard: 2 };
  // Chỉ đề đúng buổi này, cùng môn; xếp Dễ → Vừa → Khó.
  const others = exams.filter((e) => e.group === cls.group && e.checkpoint === cp.id).sort((x, y) => (order[x.difficulty] ?? 1) - (order[y.difficulty] ?? 1) || (x.level === cls.level ? 0 : 1) - (y.level === cls.level ? 0 : 1) || x.title.localeCompare(y.title));
  const tag = (e) => { const d = difficultyOf(e.difficulty); return { label: d.label, color: d.color }; };
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const open = isOpenNow(a);
  const run = async (fn) => { setBusy(true); await fn(); setBusy(false); };

  return (
    <div className={`rounded-xl border p-3 transition ${open ? "border-ink bg-mint/10" : "border-line bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-lg font-bold">{cp.label}</span>
        <span className="text-xs text-ink-soft">{open ? "đang mở cho học sinh" : when ? `tự mở ngày ${fmtDate(when)}` : "chưa có lịch"}</span>
        {current && <span className="ml-auto"><Toggle small checked={!!a.open} onChange={(v) => run(() => onOpen(cp.id, current, v))} label={<span className="text-xs text-ink-soft">Mở ngay</span>} /></span>}
      </div>
      <div className="mt-2">
        <Select disabled={busy} value={mode === "auto" ? "__auto" : mode === "none" ? "__none" : a.examId || "__auto"}
          onChange={(v) => run(() => onMode(cp.id, v))}
          options={[
            { value: "__auto", label: auto ? `Tự động: ${auto.title}` : "Tự động (chưa có đề phù hợp)", tag: auto ? tag(auto) : undefined, group: "Theo lực học" },
            { value: "__none", label: "Không giao đề buổi này", group: "Theo lực học" },
            ...others.map((e) => ({ value: e.id, label: e.title, tag: tag(e), hint: e.level === cls.level ? "" : levelOf(e.level).label, group: `Chọn đề khác của ${cp.label.toLowerCase()}` })),
          ]} />
      </div>
      {current && (
        <div className="mt-2 flex items-center gap-2 text-xs">
          <DiffDot id={current.difficulty} />{current.durationMin ? <span className="text-ink-soft">{current.durationMin} phút</span> : null}
          <button type="button" onClick={() => setPeek(!peek)} className="ml-auto flex items-center gap-1 font-semibold text-ink-soft hover:text-ink"><Eye size={13} />{peek ? "Ẩn đề" : "Xem đề"}</button>
        </div>
      )}
      <AnimatePresence>
        {peek && current && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-line bg-paper p-4 text-sm scrollbar-thin"><Markdown>{current.content}</Markdown></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const progressText = (c) => {
  const p = estimateSession(c);
  if (p.finished) return "Đã xong";
  if (p.started) return `Buổi ${p.session}/${p.total}`;
  const first = dateOfSession(c, 1);
  return first ? `Khai giảng ${fmtDate(first)}` : "Chưa có lịch";
};

const rid = () => Math.random().toString(36).slice(2, 9);

// Bảng sản phẩm cuối khoá: thứ tự dòng = thứ tự thuyết trình. Dán được thẳng từ Excel.
function ProjectsEditor({ rows, onChange, onInherit, robot }) {
  const [paste, setPaste] = useState(null);
  const set = (id, k, v) => onChange(rows.map((r) => (r.id === id ? { ...r, [k]: v } : r)));
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= rows.length) return; const n = [...rows]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  const shuffle = () => { const n = [...rows]; for (let i = n.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [n[i], n[j]] = [n[j], n[i]]; } onChange(n); };
  // Dán danh sách copy từ trang quản lý lớp: mỗi học sinh 3 dòng (tên, Default, ONLINE/OFFLINE/HYBRID), chỉ lấy dòng tên.
  // Lưu tên gọi (Sơn); trùng tên gọi thì thêm tên đệm (Minh Sơn, Đức Sơn).
  const importText = () => {
    const lines = paste.split(/\r?\n/).map((l) => l.split("\t")[0].trim()).filter(Boolean);
    const status = /^(default|offline|online|hybrid|away|busy|idle|active|inactive|\d+)$/i;
    const full = lines.some((l, i) => /^default$/i.test(lines[i + 1] || ""))
      ? lines.filter((l, i) => /^default$/i.test(lines[i + 1] || ""))
      : lines.filter((l) => !status.test(l));
    const people = [...new Set(full.map((l) => formatName(l.replace(/^\d+[.)]?\s+/, ""))).filter(Boolean))];
    const have = new Set(rows.map((r) => nameKey(formatName(r.name))));
    const words = (n) => n.split(" ");
    const short = (n, k) => words(n).slice(-k).join(" ");
    // tăng số chữ đến khi không còn trùng (trong danh sách mới và danh sách đang có)
    const pick = people.map((n) => ({ n, k: 1 }));
    for (let round = 0; round < 4; round++) {
      let changed = false;
      const labels = pick.map((p) => short(p.n, p.k));
      pick.forEach((p, i) => {
        const label = labels[i];
        const dupNew = labels.some((l, j) => j !== i && l === label);
        const dupOld = have.has(nameKey(label)) && !have.has(nameKey(p.n));
        if ((dupNew || dupOld) && p.k < words(p.n).length) { p.k++; changed = true; }
      });
      if (!changed) break;
    }
    const names = [];
    pick.forEach((p) => { const n = short(p.n, p.k); const k = nameKey(n); if (k && !have.has(k)) { have.add(k); names.push(n); } });
    if (!names.length) return toast.err("Không thấy tên mới nào để thêm");
    onChange([...rows, ...names.map((name) => ({ id: rid(), name, _new: true, product: "", slidesUrl: "", productUrl: "" }))]); setPaste(null); toast.ok(`Đã thêm ${names.length} học sinh`);
  };
  const cell = "w-full rounded-md border border-field-line bg-field px-2 py-1.5 text-sm outline-none hover:border-ink-soft focus:border-ink";
  return (
    <section className="chunk-sm p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="mr-auto font-display text-xl font-extrabold">{robot ? "Học sinh của lớp" : "Học sinh & dự án cuối khoá"}</h4>
        <button type="button" onClick={onInherit} className="btn btn-ghost !px-3 !py-1.5 !text-sm"><Users size={14} /> Kế thừa học sinh</button>
        <button type="button" onClick={() => setPaste(paste === null ? "" : null)} className="btn btn-ghost !px-3 !py-1.5 !text-sm">Dán danh sách</button>
        {!robot && <button type="button" onClick={shuffle} disabled={rows.length < 2} className="btn btn-ghost !px-3 !py-1.5 !text-sm">Bốc thăm thứ tự</button>}
      </div>
      {paste !== null && (
        <div className="mt-3 rounded-lg border border-line bg-paper p-3">
          <p className="text-xs text-ink-soft">Dán danh sách học sinh copy từ trang lớp (chỉ lấy dòng tên, bỏ qua Default, ONLINE, OFFLINE, HYBRID; lưu tên gọi, trùng tên thì thêm tên đệm).</p>
          <textarea autoFocus value={paste} onChange={(e) => setPaste(e.target.value)} rows={8} className="field mt-2 font-mono text-xs" placeholder={"Nguyễn Phúc Nguyên\nDefault\nOFFLINE\nTrần Nhật Minh\nDefault\nOFFLINE"} />
          <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => setPaste(null)} className="btn btn-ghost !py-1.5 !text-sm">Huỷ</button><button type="button" onClick={importText} disabled={!paste.trim()} className="btn btn-primary !py-1.5 !text-sm">Thêm vào bảng</button></div>
        </div>
      )}
      <div className="mt-3 overflow-x-auto">
        <table className={`w-full text-left ${robot ? "" : "min-w-[640px]"}`}>
          <thead className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">
            <tr><th className="w-12 px-2 py-1.5">{robot ? "STT" : "Lượt"}</th><th className="px-2 py-1.5">Học sinh</th>{!robot && <><th className="px-2 py-1.5">Tên dự án</th><th className="px-2 py-1.5">Link slides</th><th className="px-2 py-1.5">Link sản phẩm</th></>}<th className="w-24" /></tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-t border-line">
                <td className="px-2 font-mono text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</td>
                <td className="min-w-[200px] p-1"><input className={cell} value={r.name} onChange={(e) => set(r.id, "name", e.target.value)} placeholder="Họ tên" /></td>
                {!robot && <>
                <td className="p-1"><input className={cell} value={r.product} onChange={(e) => set(r.id, "product", e.target.value)} placeholder="Tên dự án" /></td>
                <td className="p-1"><input className={`${cell} ${r.slidesUrl && !isUrl(r.slidesUrl) ? "!border-coral" : ""}`} value={r.slidesUrl} onChange={(e) => set(r.id, "slidesUrl", e.target.value)} placeholder="https://" /></td>
                <td className="p-1"><input className={`${cell} ${r.productUrl && !isUrl(r.productUrl) ? "!border-coral" : ""}`} value={r.productUrl} onChange={(e) => set(r.id, "productUrl", e.target.value)} placeholder="https://" /></td>
                </>}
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
      <p className="mt-2 text-xs text-ink-soft">{robot ? "Học sinh tự ghi tên khi làm bài checkpoint 1. Danh sách này dùng để chia nhóm cuối khoá." : "Học sinh tự ghi tên khi làm bài checkpoint 1. Bảng hiện ở phần buổi 14 của trang lớp; thứ tự dòng là thứ tự thuyết trình."}</p>
    </section>
  );
}

// Chia nhóm cuối khoá (môn robot). Nhóm hiện ngay ở trang lớp sau khi lưu.
function TeamsEditor({ names, teams, onChange, exams = [] }) {
  const [count, setCount] = useState(String(Math.max(2, teams.length || 3)));
  const inTeam = new Set(teams.flatMap((t) => t.members));
  const pool = names.filter((n) => !inTeam.has(n));
  const make = (n, list) => Array.from({ length: n }, (_, i) => ({ id: teams[i]?.id || rid(), name: teams[i]?.name || `Nhóm ${i + 1}`, members: list[i] || [], examId: teams[i]?.examId || "" }));
  // Chia đề buổi 14 cho các nhóm: mỗi nhóm một đề khác nhau (nếu đủ đề).
  const dealExams = () => { const a = [...exams]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } onChange(teams.map((t, i) => ({ ...t, examId: a.length ? a[i % a.length].id : "" }))); };
  const setExam = (id, examId) => onChange(teams.map((t) => (t.id === id ? { ...t, examId } : t)));
  const random = () => {
    const n = Number(count); const a = [...names];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const list = Array.from({ length: n }, () => []); a.forEach((x, i) => list[i % n].push(x));
    onChange(make(n, list));
  };
  const setTeams = (n) => { setCount(n); if (!teams.length) return; onChange(make(Number(n), teams.map((t) => t.members))); };
  const move = (name, to) => onChange(teams.map((t) => ({ ...t, members: t.id === to ? [...t.members.filter((m) => m !== name), name] : t.members.filter((m) => m !== name) })));
  const rename = (id, v) => onChange(teams.map((t) => (t.id === id ? { ...t, name: v } : t)));
  const teamOpts = [{ value: "", label: "Chưa vào nhóm" }, ...teams.map((t) => ({ value: t.id, label: t.name || "Nhóm" }))];
  return (
    <section className="chunk-sm p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="mr-auto font-display text-xl font-extrabold">Chia nhóm cuối khoá</h4>
        <div className="w-32"><Select size="sm" value={count} onChange={setTeams} options={[2, 3, 4, 5, 6, 7, 8].map((n) => ({ value: String(n), label: `${n} nhóm` }))} /></div>
        <button type="button" onClick={random} disabled={!names.length} className="btn btn-ghost !px-3 !py-1.5 !text-sm"><Shuffle size={14} /> Chia ngẫu nhiên</button>
        {teams.length > 0 && <button type="button" onClick={dealExams} disabled={!exams.length} className="btn btn-ghost !px-3 !py-1.5 !text-sm" title={exams.length ? "" : "Ngân hàng đề chưa có đề môn này"}>Chia đề</button>}
        {teams.length > 0 && <button type="button" onClick={() => onChange([])} className="btn btn-ghost !px-3 !py-1.5 !text-sm">Xoá nhóm</button>}
      </div>
      {!names.length ? <p className="mt-3 text-sm text-ink-soft">Chưa có học sinh. Học sinh ghi tên ở checkpoint 1, hoặc thêm ở bảng trên.</p> : !teams.length ? (
        <p className="mt-3 text-sm text-ink-soft">Chọn số nhóm rồi bấm <b>Chia ngẫu nhiên</b>. Sau đó có thể đổi tên nhóm và chuyển từng học sinh.</p>
      ) : (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {teams.map((t) => (
            <div key={t.id} className="rounded-lg border border-line bg-white p-3">
              <input value={t.name} onChange={(e) => rename(t.id, e.target.value)} maxLength={40} className="w-full rounded-md border border-field-line bg-field px-1.5 py-1 font-display text-lg font-bold outline-none hover:border-ink-soft focus:border-ink" />
              <div className="mb-2 mt-1"><Select size="sm" value={t.examId || ""} onChange={(v) => setExam(t.id, v)} placeholder="Đề buổi 14 của nhóm" options={[{ value: "", label: "— Chưa có đề —" }, ...exams.map((e) => { const d = difficultyOf(e.difficulty); return { value: e.id, label: e.title, tag: { label: d.label, color: d.color } }; })]} /></div>
              <ul className="mt-1 space-y-1">
                {t.members.map((m) => (
                  <li key={m} className="flex items-center gap-2 text-sm">
                    <span className="flex-1 truncate">{m}</span>
                    <div className="w-36"><Select size="sm" value={t.id} onChange={(v) => move(m, v)} options={teamOpts} /></div>
                  </li>
                ))}
                {!t.members.length && <li className="text-xs text-ink-soft">Chưa có thành viên</li>}
              </ul>
            </div>
          ))}
        </div>
      )}
      {teams.length > 0 && pool.length > 0 && (
        <div className="mt-3 rounded-lg border border-dashed border-line p-3">
          <p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">Chưa vào nhóm · {pool.length}</p>
          <ul className="mt-1 space-y-1">
            {pool.map((m) => (
              <li key={m} className="flex items-center gap-2 text-sm"><span className="flex-1 truncate">{m}</span><div className="w-36"><Select size="sm" value="" onChange={(v) => v && move(m, v)} options={teamOpts} /></div></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

// Tên dự án và link không sửa ở form thì không ghi lại, để giữ thông tin học sinh vừa tự gửi trong lúc form đang mở.
const keepPasted = (r, saved) => { const old = saved.find((s) => s.id === r.id); return old ? Object.fromEntries(Object.entries(r).filter(([k, v]) => !["product", "slidesUrl", "productUrl"].includes(k) || old[k] !== v)) : r; };
const toRow = (r) => ({ id: r.id, name: r.name || "", product: sentenceCase(r.product), slidesUrl: r.slidesUrl || "", productUrl: r.productUrl || "" });

function ClassEditor({ cls, onClose }) {
  const { classes, exams, setClasses, presets, reconcile, clearReview } = useAdmin();
  const preset = presets?.[presetKey(cls)] || {};
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);
  const [form, setForm] = useState(() => ({ ...cls, teams: cls.teams || [] }));
  const robot = isRobotics(cls);
  const [students, setStudents] = useState(null);
  const [studentsSaved, keepSaved] = useState([]);
  const savedRef = useRef([]); const savingRef = useRef(false); const waiting = useRef(null);
  const setStudentsSaved = (v) => { savedRef.current = typeof v === "function" ? v(savedRef.current) : v; keepSaved(savedRef.current); };
  // Học sinh tự ghi tên hoặc gửi dự án thì bảng cập nhật ngay, chỗ đang sửa dở giữ nguyên. Đang lưu thì chờ lưu xong mới trộn.
  const receive = (rows) => {
    if (savingRef.current) { waiting.current = rows; return; }
    const saved = savedRef.current;
    setStudents((l) => (l ? mergeRows(l, saved, rows) : rows)); setStudentsSaved(rows);
  };
  const [studentsErr, setStudentsErr] = useState("");
  const [inherit, setInherit] = useState(false);
  const [turn, setTurn] = useState(0);
  const loadStudents = () => setTurn((n) => n + 1);
  useEffect(() => { setStudentsErr(""); return api.watchStudents(cls.id, (l) => { setStudentsErr(""); receive(l.map(toRow)); }, (e) => setStudentsErr(rosterError(e))); }, [cls.id, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  // Thêm các em vừa kế thừa vào bảng đang mở, giữ nguyên những chỗ đang sửa dở.
  const inherited = (r) => {
    const known = new Set(savedRef.current.map((s) => s.id));
    const rows = [...r.added, ...r.existed].filter((s) => !known.has(s.id)).map(toRow);
    setStudents((l) => [...l, ...rows.filter((x) => !l.some((y) => y.id === x.id))]); setStudentsSaved((l) => [...l, ...rows]);
    setForm((f) => ({ ...f, ...r.patch })); setClasses((l) => l.map((c) => (c.id === cls.id ? { ...c, ...r.patch } : c)));
    clearReview(cls.id); setInherit(false);
  };
  const studentsDirty = students && JSON.stringify(students) !== JSON.stringify(studentsSaved);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));
  const teamsDirty = JSON.stringify(form.teams || []) !== JSON.stringify(cls.teams || []);
  const dirty = teamsDirty || ["hidden", "slidesOpen", "slidesUrl", "productUrl", "resourceUrl", "noteForStudents", "code", "group", "level", "startDate", "totalSessions", "campus"].some((k) => (form[k] ?? "") !== (cls[k] ?? "")) || studentsDirty;
  const bad = ["slidesUrl", "productUrl", "resourceUrl"].filter((k) => form[k] && !isUrl(form[k])).concat((students || []).flatMap((r) => [r.slidesUrl, r.productUrl]).filter((u) => u && !isUrl(u)));
  const p = estimateSession(form);

  const save = async () => {
    if (bad.length) return toast.err("Có đường link chưa đúng (cần bắt đầu bằng https://)");
    // Mã của học sinh mới không được trùng mã đang có, nếu không sẽ ghi đè lên em kia.
    let rows = null; let twins = [];
    if (studentsDirty) {
      const named = students.filter((r) => r.name.trim());
      const taken = new Set(named.filter((r) => !r._new).map((r) => r.id));
      rows = named.map((r, i) => {
        const name = formatName(r.name); const key = nameKey(name) || rid();
        const id = r._new ? uniqueId(key, taken) : r.id; taken.add(id);
        return { id, name, nameKey: r._new ? id : undefined, order: i + 1, product: sentenceCase(r.product), slidesUrl: r.slidesUrl.trim(), productUrl: r.productUrl.trim() };
      });
      twins = rows.filter((r, i) => named[i]._new && rows.some((x) => x !== r && x.name === r.name)).map((r) => r.name);
    }
    if (twins.length && !(await confirmBox(`Lớp có hai học sinh cùng tên ${[...new Set(twins)].join(", ")}. Lưu thành hai học sinh riêng? Nên thêm họ hoặc tên đệm để các em chọn đúng tên khi làm bài.`, { title: "Trùng tên học sinh", ok: "Lưu riêng", danger: false }))) return;
    setSaving(true); savingRef.current = true;
    const patch = { hidden: !!form.hidden, slidesOpen: !!form.slidesOpen, slidesUrl: (form.slidesUrl || "").trim(), productUrl: (form.productUrl || "").trim(), resourceUrl: (form.resourceUrl || "").trim(), noteForStudents: (form.noteForStudents || "").trim() };
    if (robot && students) { const ok = new Set((students || []).map((r) => formatName(r.name))); const win = windowOf(form, "s14");
      patch.teams = (form.teams || []).map((t, i) => { const ex = examById[t.examId]; return { id: t.id, name: t.name.trim() || `Nhóm ${i + 1}`, members: t.members.filter((m) => ok.has(m)), examId: ex ? ex.id : "", examTitle: ex ? ex.title : "", openAt: win.openAt, closeAt: win.closeAt }; });
      const gone = (cls.teams || []).filter((t) => !patch.teams.some((x) => x.id === t.id)).map((t) => ({ teamId: t.id, exam: null }));
      await api.setTeamPapers(cls.id, [...patch.teams.map((t) => ({ teamId: t.id, exam: examById[t.examId] || null, meta: win })), ...gone]); }
    if (cls.manual) Object.assign(patch, { code: form.code.trim().toUpperCase(), group: form.group, level: form.level, startDate: form.startDate, totalSessions: Number(form.totalSessions) || 14, campus: form.campus });
    try {
      await api.saveClass(cls.id, patch); setClasses((list) => list.map((c) => (c.id === cls.id ? { ...c, ...patch } : c))); if (patch.teams) setForm((f) => ({ ...f, teams: patch.teams }));
      if (studentsDirty) {
        const keep = new Set(rows.map((r) => r.id));
        const removed = studentsSaved.map((r) => r.id).filter((id) => !keep.has(id));
        const { rosterSkip } = await api.saveStudents(cls.id, rows.map((r) => keepPasted(r, studentsSaved)), removed);
        setClasses((list) => list.map((c) => (c.id === cls.id ? { ...c, rosterSkip } : c))); setForm((f) => ({ ...f, rosterSkip }));
        const fresh = rows.map(toRow);
        setStudents(fresh); setStudentsSaved(fresh);
      }
      toast.ok("Đã lưu");
    }
    catch (e) { toast.err(rosterError(e)); }
    setSaving(false); savingRef.current = false;
    if (waiting.current) { const rows = waiting.current; waiting.current = null; receive(rows); }
  };
  // Đổi cách giao đề một buổi: tự động theo lực học / không giao / chọn đề cụ thể.
  const onMode = async (cp, v) => {
    const cur = form.assignments?.[cp] || {};
    try {
      let next;
      if (v === "__none") { await api.setAssignment(form.id, cp, null, false, { mode: "none" }); next = { ...form, assignments: { ...form.assignments, [cp]: { mode: "none" } } }; }
      else next = await reconcile({ ...form, assignments: { ...form.assignments, [cp]: v === "__auto" ? { ...cur, mode: "auto" } : { ...cur, mode: "manual", examId: v, openAt: undefined } } });
      setForm(next); setClasses((l) => l.map((x) => (x.id === next.id ? next : x))); toast.ok("Đã cập nhật đề");
    } catch (e) { toast.err(e.message); }
  };
  const onOpen = async (cp, exam, open) => {
    const cur = form.assignments?.[cp] || {};
    await api.setAssignment(form.id, cp, exam, open, cur);
    const next = { ...form, assignments: { ...form.assignments, [cp]: { ...cur, open } } };
    setForm(next); setClasses((l) => l.map((x) => (x.id === next.id ? next : x)));
    toast.ok(open ? "Đã mở đề cho học sinh" : "Đề sẽ tự mở đúng ngày kiểm tra");
  };
  const changeStrength = async (strength) => {
    await api.saveClass(form.id, { strength });
    const next = isFinished(form) ? { ...form, strength } : await reconcile({ ...form, strength });
    setForm(next); setClasses((l) => l.map((x) => (x.id === next.id ? next : x)));
  };
  const remove = async () => {
    if (!(await confirmBox(`Xoá lớp ${cls.code} khỏi trang? Đề đã giao cũng bị gỡ. (Đồng bộ lại sẽ thêm lại lớp ở trạng thái ẩn.)`))) return;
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
            <span className="text-xs text-ink-soft">{form.group} · {form.campus} · {scheduleText(form)} · {progressText(form)}</span>
          </div>
          {cls.manual && <>
            <Field label="Mã lớp"><input className="field uppercase" value={form.code} onChange={set("code")} /></Field>
            <Field label="Cơ sở"><input className="field" value={form.campus || ""} onChange={set("campus")} /></Field>
            <Field label="Môn"><Select value={form.group} onChange={set("group")} options={SUBJECT_GROUPS.map((g) => ({ value: g, label: g }))} /></Field>
            <Field label="Khoá"><Select value={form.level} onChange={set("level")} options={LEVELS.map((l) => ({ value: l.id, label: l.label }))} /></Field>
            <Field label="Ngày khai giảng"><input type="date" className="field" value={form.startDate || ""} onChange={set("startDate")} /></Field>
            <Field label="Số buổi"><input type="number" min="1" className="field" value={form.totalSessions || 14} onChange={set("totalSessions")} /></Field>
          </>}
          <div className="sm:col-span-2">
            <span className="label">Lực học của lớp <span className="font-normal">(học sinh không thấy)</span></span>
            <Seg value={form.strength || "average"} onChange={changeStrength} options={STRENGTHS.map((s) => ({ ...s, color: s.color }))} />
            <p className="mt-1.5 flex items-center gap-1 text-xs text-ink-soft"><Sparkles size={13} className="text-violet" /> Đề được giao tự động ở mức <b>{difficultyOf(strengthOf(form.strength).suggest).label}</b>; đổi lực học thì đề đổi theo.</p>
          </div>
          <div className="sm:col-span-2"><Field label="Lời nhắn cho học sinh (hiện ở đầu trang lớp)"><input className="field" maxLength={160} placeholder="VD: Buổi sau mang tai nghe nhé!" value={form.noteForStudents || ""} onChange={set("noteForStudents")} /></Field></div>
        </section>

        {!robot && hasPresentation(cls) && (
          <section className="chunk-sm flex flex-wrap items-center gap-3 p-4">
            <Toggle checked={!!form.slidesOpen} onChange={(v) => setForm((f) => ({ ...f, slidesOpen: v }))} label="Cho học sinh tự gửi dự án" />
            <span className="text-xs text-ink-soft">Bật thì học sinh tự điền tên dự án, link slides Canva và link sản phẩm ở trang lớp. Nhận đủ thì tắt để khoá lại. Tiêu chí buổi 14 luôn hiện, sửa ở Mẫu theo mã lớp.</span>
          </section>
        )}
        {students ? <ProjectsEditor rows={students} onChange={setStudents} onInherit={() => setInherit(true)} robot={robot} />
          : studentsErr ? <section className="chunk-sm flex flex-wrap items-center gap-3 p-4 text-sm"><p className="min-w-0 flex-1"><b>Chưa tải được danh sách học sinh.</b> {studentsErr}</p><button type="button" onClick={loadStudents} className="btn btn-ghost !py-1.5 !text-sm">Thử lại</button></section>
          : <p className="text-sm text-ink-soft">Đang tải danh sách học sinh...</p>}
        {inherit && <InheritModal target={cls} classes={classes} drafts={students.filter((r) => r._new && r.name.trim()).map((r) => r.name)} onDone={inherited} onClose={() => setInherit(false)} />}
        {robot && students && <TeamsEditor exams={exams.filter((e) => e.group === form.group && e.checkpoint !== "trial").sort((a, b) => (a.checkpoint === "s14" ? 0 : 1) - (b.checkpoint === "s14" ? 0 : 1) || a.title.localeCompare(b.title))} names={[...new Set(students.map((r) => formatName(r.name)).filter(Boolean))]} teams={form.teams || []} onChange={(t) => setForm((f) => ({ ...f, teams: t }))} />}

        <section>
          <h4 className="mb-2 font-display text-2xl font-extrabold">Giao đề checkpoint</h4>
          <div className="grid gap-3">
            {CLASS_CHECKPOINTS.map((cp) => <ExamSlot key={cp.id} cls={form} cp={cp} exams={exams} examById={examById} onMode={onMode} onOpen={onOpen} />)}
          </div>
        </section>



        <section className="chunk-sm space-y-4 p-4">
          <h4 className="font-display text-xl font-extrabold">Đường link của lớp</h4>
          <p className="-mt-2 text-xs text-ink-soft">Để trống thì dùng link của mẫu <b>{presetKey(cls) || "—"}</b> (Quản trị → Mẫu theo mã lớp).</p>
          {!robot && linkField("slidesUrl", "Sách bài học", "Link sách bài học (student book) của khoá")}
          {!robot && linkField("productUrl", "Sản phẩm tham khảo", "Thư mục Drive / GitHub tổng hợp bài các khoá trước")}
          {linkField("resourceUrl", "Tài nguyên môn học", "Hình ảnh, âm thanh, file mẫu, bài giải")}
        </section>
        {cls.syncedAt && <p className="text-xs text-ink-soft">Đồng bộ lần cuối từ Salary Tracker: {new Date(cls.syncedAt).toLocaleString("vi-VN")}</p>}
      </div>
    </Drawer>
  );
}

function BulkBar({ ids, clear }) {
  const { classes, setClasses, reconcile } = useAdmin();
  const patchAll = async (patch, msg) => {
    await api.bulkUpdateClasses(ids, patch);
    const updated = [];
    for (const c of classes.filter((x) => ids.includes(x.id))) updated.push(patch.strength && !isFinished(c) ? await reconcile({ ...c, ...patch }) : { ...c, ...patch });
    setClasses((l) => l.map((c) => updated.find((u) => u.id === c.id) || c)); toast.ok(msg);
  };
  return (
    <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
      className="chunk fixed inset-x-3 bottom-3 z-40 flex flex-wrap items-center gap-2 bg-ink p-3 text-white shadow-chunk-lg lg:left-[268px]">
      <span className="font-display text-lg font-bold">{ids.length} lớp</span>
      <button onClick={() => patchAll({ hidden: false }, "Đã bật hiện")} className="btn btn-mint !py-1.5 !text-sm"><Eye size={15} /> Hiện</button>
      <button onClick={() => patchAll({ hidden: true }, "Đã ẩn")} className="btn btn-ghost !py-1.5 !text-sm"><EyeOff size={15} /> Ẩn</button>
      <div className="w-48"><Select tone="dark" size="sm" value="" placeholder="Đặt lực học (tự đổi đề)…" onChange={(v) => patchAll({ strength: v }, "Đã đặt lực học, đề được giao lại")} options={STRENGTHS.map((x) => ({ value: x.id, label: x.label }))} /></div>
      <button onClick={clear} className="ml-auto text-sm text-white/70 hover:text-white">Bỏ chọn</button>
    </motion.div>
  );
}

export default function ClassesAdmin({ onSync, syncing }) {
  const { classes, exams, setClasses, reconcile, roster, openReview } = useAdmin();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState("");
  const [level, setLevel] = useState("all");
  const [vis, setVis] = useState("all");
  const [sel, setSel] = useState([]);
  const [status, setStatus] = useState("active");
  const editId = params.get("edit");
  const editing = classes.find((c) => c.id === editId) || null;
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);

  const matched = classes
    .filter((c) => !q || normalize(`${c.code} ${c.group} ${c.campus}`).includes(normalize(q)))
    .filter((c) => level === "all" || c.level === level)
    .filter((c) => vis === "all" || (vis === "on" ? !c.hidden : c.hidden))
    .sort((a, b) => a.code.localeCompare(b.code));
  const count = matched.reduce((n, c) => { n[statusOf(c)]++; return n; }, { active: 0, upcoming: 0, finished: 0 });
  const list = status === "all" ? matched : matched.filter((c) => statusOf(c) === status);
  const statusTabs = [["active", "Đang học", count.active], ["upcoming", "Sắp khai giảng", count.upcoming], ["finished", "Đã hoàn thành", count.finished], ["all", "Tất cả", matched.length]]
    .map(([id, label, n]) => ({ id, label: <>{label} <span className="font-mono text-xs opacity-60">{n}</span></> }));

  const quickStrength = async (c, strength) => { await api.saveClass(c.id, { strength }); const next = isFinished(c) ? { ...c, strength } : await reconcile({ ...c, strength }); setClasses((l) => l.map((x) => (x.id === c.id ? next : x))); };
  const quickShow = async (c, show) => { const hidden = !show; await api.saveClass(c.id, { hidden }); setClasses((l) => l.map((x) => (x.id === c.id ? { ...x, hidden } : x))); };
  const addManual = async () => {
    const code = await promptDialog({ title: "Thêm lớp thủ công", text: "Nhập mã lớp, ví dụ TRIAL-PT 21/12.", placeholder: "Mã lớp" });
    if (!code) return;
    const id = `manual-${Date.now().toString(36)}`;
    const data = { ...ADMIN_DEFAULTS, id, manual: true, code: code.trim().toUpperCase(), group: "Python", level: "basic", campus: "", startDate: new Date().toISOString().slice(0, 10), totalSessions: 14, createdAt: Date.now() };
    await api.saveClass(id, data); setClasses((l) => [...l, data]); setParams({ edit: id });
  };
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="pb-24">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Lớp học & giao đề</h1><p className="text-sm text-ink-soft">Lấy từ Salary Tracker. Học sinh chỉ thấy lớp đang học và không bị ẩn.</p></div>
        <button onClick={addManual} className="btn btn-ghost"><Plus size={16} /> Lớp thủ công</button>
        <button onClick={onSync} disabled={syncing} className="btn btn-sun"><RefreshCw size={16} className={syncing ? "animate-spin" : ""} /> Đồng bộ</button>
      </div>

      {(roster.review.length > 0 || roster.errors.length > 0) && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm">
          <div className="min-w-[200px] flex-1">
            {roster.review.length > 0 && <p><b>{roster.review.length} lớp mới còn thiếu học sinh của khoá trước:</b> {roster.review.map((x) => classes.find((c) => c.id === x.to)?.code).filter(Boolean).join(", ")}</p>}
            {roster.errors.length > 0 && <p className="text-coral"><b>Chưa kiểm tra được {roster.errors.map((x) => x.code).join(", ")}.</b> {roster.errors[0].message}</p>}
          </div>
          {roster.review.length > 0 ? <button type="button" onClick={() => openReview()} className="btn btn-primary !py-1.5 !text-sm">Xem và chọn</button> : <button type="button" onClick={onSync} disabled={syncing} className="btn btn-ghost !py-1.5 !text-sm">Đồng bộ lại</button>}
        </div>
      )}

      <div className="mt-5"><Seg className="!grid w-full grid-cols-2 sm:!inline-flex sm:w-auto" value={status} onChange={(v) => { setStatus(v); setSel([]); }} options={statusTabs} /></div>
      <div className="chunk mt-3 flex flex-wrap items-center gap-3 p-3">
        <SearchInput className="min-w-[200px] flex-1" placeholder="Tìm mã lớp, môn, cơ sở..." value={q} onChange={setQ} />
        <Seg value={level} onChange={setLevel} options={[{ id: "all", label: "Mọi khoá" }, ...LEVELS]} />
        <Seg value={vis} onChange={setVis} options={[{ id: "all", label: "Ẩn và hiện" }, { id: "on", label: "Đang hiện" }, { id: "off", label: "Đang ẩn" }]} />
      </div>

      <div className="mt-4 min-h-[60vh]">
      <div className="chunk overflow-hidden">
        <div className="hidden grid-cols-[32px_1.3fr_1fr_190px_1.6fr_92px_44px] items-center gap-3 border-b border-ink bg-cream px-4 py-2 text-xs font-bold uppercase tracking-wide text-ink-soft lg:grid">
          <Checkbox ariaLabel="Chọn tất cả" checked={list.length > 0 && list.every((c) => sel.includes(c.id))} indeterminate={sel.length > 0 && !(list.length > 0 && list.every((c) => sel.includes(c.id)))} onChange={(v) => setSel(v ? list.map((c) => c.id) : [])} />
          <span>Lớp</span><span>Lịch · tiến độ</span><span>Lực học</span><span>Checkpoint</span><span>Hiện</span><span />
        </div>
        <motion.div key={status}>
          <AnimatePresence initial={false}>
            {list.map((c) => {
              const p = estimateSession(c);
              return (
                <motion.div key={c.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}
                  onClick={() => setParams({ edit: c.id })}
                  className={`grid cursor-pointer grid-cols-[32px_1fr_44px] items-center gap-3 border-b border-ink/10 px-4 py-3 transition last:border-0 lg:grid-cols-[32px_1.3fr_1fr_190px_1.6fr_92px_44px] ${sel.includes(c.id) ? "bg-violet-soft/60" : "hover:bg-paper"}`}>
                  <div onClick={(e) => e.stopPropagation()}><Checkbox checked={sel.includes(c.id)} onChange={() => toggle(c.id)} ariaLabel={`Chọn ${c.code}`} /></div>
                  <button className="flex min-w-0 items-center gap-3 text-left">
                    <GroupEmoji group={c.group} size={36} />
                    <div className="min-w-0"><div className="font-display text-lg font-bold leading-tight">{c.code}</div><div className="flex items-center gap-1.5 text-xs text-ink-soft">{c.group} <LevelPill level={c.level} className="!py-0 !text-[10px]" /></div><div className="mt-0.5 truncate text-xs text-ink-soft lg:hidden">{progressText(c)}</div></div>
                  </button>
                  <div className="hidden text-xs text-ink-soft lg:block">
                    <div>{c.campus} · {scheduleText(c)}</div>
                    <div className="mt-1 flex items-center gap-2"><div className="h-1.5 w-20 overflow-hidden rounded-full bg-cream"><div className="h-full bg-violet" style={{ width: `${(Math.min(p.session, p.total) / p.total) * 100}%` }} /></div>{p.started && !p.finished ? `B${p.session}/${p.total}` : progressText(c)}</div>
                  </div>
                  <div className="hidden lg:block" onClick={(e) => e.stopPropagation()}><Seg size="sm" value={c.strength || "average"} onChange={(v) => quickStrength(c, v)} options={STRENGTHS.map((s) => ({ id: s.id, label: s.label === "Trung bình" ? "TB" : s.label, color: s.color }))} /></div>
                  <div className="col-span-3 col-start-2 flex flex-wrap gap-1.5 lg:col-span-1 lg:col-start-auto">
                    {CLASS_CHECKPOINTS.map((cp) => {
                      const a = c.assignments?.[cp.id]; const e = a?.examId ? examById[a.examId] : null;
                      return (
                        <span key={cp.id} title={e ? `${e.title} · ${difficultyOf(e.difficulty).label}` : "Chưa giao đề"}
                          className={`flex items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[11px] font-bold transition hover:-translate-y-0.5 ${e ? (isOpenNow(a) ? "border-ink bg-mint" : "border-ink bg-white") : "border-dashed border-ink/25 text-ink-soft"}`}>
                          {e && <span className="h-2 w-2 rounded-full" style={{ background: difficultyOf(e.difficulty).color }} />}
                          {cp.label.replace("Buổi ", "B")}{e ? (isOpenNow(a) ? <Unlock size={10} /> : <Lock size={10} />) : <Plus size={10} />}
                        </span>
                      );
                    })}
                  </div>
                  <div className="hidden lg:block" onClick={(e) => e.stopPropagation()}><Toggle small checked={!c.hidden} onChange={(v) => quickShow(c, v)} /></div>
                  <span className="col-start-3 row-start-1 rounded-lg p-2 text-ink-soft lg:col-start-auto lg:row-start-auto" aria-hidden><Pencil size={16} /></span>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {!list.length && <div className="p-10 text-center text-sm text-ink-soft">{matched.length ? "Không có lớp nào ở mục này." : "Không có lớp nào khớp bộ lọc."}</div>}
        </motion.div>
      </div>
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
