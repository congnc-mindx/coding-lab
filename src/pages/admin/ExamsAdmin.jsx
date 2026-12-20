import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Code2, Copy, Download, FileUp, Heading2, Image, List, ListOrdered, Pencil, Plus, Quote, Search, Table, Trash2 } from "lucide-react";
import { api } from "../../lib/store";
import { CHECKPOINTS, DIFFICULTIES, LEVELS, SUBJECT_GROUPS, checkpointOf, difficultyOf, levelOf } from "../../lib/constants";
import { isUrl, normalize } from "../../lib/text";
import { parseQuiz } from "../../lib/quiz";
import { pointsOf } from "../../lib/grading";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import Markdown from "../../components/Markdown";
import { toast } from "../../components/Toaster";
import { rise, stagger } from "../../components/Reveal";
import { useAdmin } from "./AdminApp";
import { SearchInput } from "../../components/ui";
import { Drawer, Field, Seg, Select, confirmBox } from "./ui";

const BLANK = { title: "", group: "Python", level: "basic", checkpoint: "s5", difficulty: "medium", durationMin: 45, attachmentUrl: "", content: "## Đề bài\n\n\n## Yêu cầu\n1. \n2. \n\n## Nộp bài\n" };

const SNIPPETS = [
  [ListOrdered, "Câu trắc nghiệm", "\n### Câu 1 (1.0đ)\nNội dung câu hỏi?\n- [ ] Phương án A\n- [x] Phương án đúng\n- [ ] Phương án C\n- [ ] Phương án D\n"],
  [Code2, "Câu viết code", "\n### Câu 2 (2.0đ) {code}\nYêu cầu viết chương trình...\n"],
  [Pencil, "Câu tự luận", "\n### Câu 3 (1.0đ) {text}\nCâu hỏi...\n"],
  [Heading2, "Tiêu đề", "\n## Tiêu đề\n"],
  [List, "Danh sách", "\n- Ý 1\n- Ý 2\n"],
  [ListOrdered, "Các bước", "\n1. Bước 1\n2. Bước 2\n"],
  [Quote, "Gợi ý", "\n> 💡 Gợi ý: \n"],
  [Code2, "Code", "\n```python\nprint(\"Xin chào\")\n```\n"],
  [Table, "Bảng điểm", "\n| Tiêu chí | Điểm |\n|---|---|\n| Chạy đúng | 4 |\n| Đặt tên rõ ràng | 2 |\n| Sáng tạo | 4 |\n"],
  [Image, "Ảnh", "\n![mô tả](https://link-anh.png)\n"],
];

function ExamEditor({ exam, onClose }) {
  const { classes, exams, setExams, reconcileAll } = useAdmin();
  const [f, setF] = useState(exam);
  const [view, setView] = useState("split");
  const [saving, setSaving] = useState(false);
  const ta = useRef(null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v?.target ? v.target.value : v }));
  const used = classes.filter((c) => Object.values(c.assignments || {}).some((a) => a.examId === exam.id));

  const insert = (text) => {
    const el = ta.current; if (!el) return;
    const s = el.selectionStart; const e = el.selectionEnd;
    const next = f.content.slice(0, s) + text + f.content.slice(e);
    setF((x) => ({ ...x, content: next }));
    requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = s + text.length; });
  };
  const save = async () => {
    if (!f.title.trim()) return toast.err("Đặt tên đề trước nhé");
    if (f.attachmentUrl && !isUrl(f.attachmentUrl)) return toast.err("Link đính kèm chưa đúng");
    setSaving(true);
    try {
      const saved = await api.saveExam({ ...f, title: f.title.trim(), durationMin: Number(f.durationMin) || 0 }, classes);
      const list = exams.some((x) => x.id === saved.id) ? exams.map((x) => (x.id === saved.id ? saved : x)) : [...exams, saved];
      setExams(list); reconcileAll(classes, list);
      toast.ok(used.length ? `Đã lưu & cập nhật cho ${used.length} lớp` : "Đã lưu đề"); onClose();
    } catch (e) { toast.err(e.message); }
    setSaving(false);
  };

  return (
    <Drawer open onClose={onClose} width="max-w-5xl" title={exam.id ? "Sửa đề" : "Đề mới"}
      footer={<>
        {used.length > 0 && <span className="text-xs text-ink-soft">Đang giao cho: {used.map((c) => c.code).join(", ")}</span>}
        <button onClick={onClose} className="btn btn-ghost ml-auto">Huỷ</button>
        <button onClick={save} disabled={saving} className="btn btn-primary">{saving ? "Đang lưu..." : "Lưu đề"}</button>
      </>}>
      <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
        <Field label="Tên đề"><input className="field font-semibold" value={f.title} onChange={set("title")} placeholder="VD: Máy tính tiền trà sữa" autoFocus /></Field>
        <Field label="Môn"><Select value={f.group} onChange={set("group")} options={SUBJECT_GROUPS.map((g) => ({ value: g, label: g }))} /></Field>
        <Field label="Thời gian (phút)" hint="0 = không đếm giờ"><input type="number" min="0" className="field" value={f.durationMin} onChange={set("durationMin")} /></Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-5">
        <div><span className="label">Khoá</span><Seg value={f.level} onChange={set("level")} options={LEVELS} /></div>
        <div><span className="label">Buổi</span><Seg value={f.checkpoint} onChange={set("checkpoint")} options={CHECKPOINTS} />{f.checkpoint === "trial" ? <p className="mt-1 text-xs text-ink-soft">Đề học thử hiện công khai ở mục Học thử, theo môn và khoá. Không gắn với lớp.</p> : <p className="mt-1 text-xs text-ink-soft">Lớp đúng môn, khoá và buổi tự nhận đề có độ khó hợp lực học.</p>}</div>
        <div><span className="label">Độ khó</span><Seg value={f.difficulty} onChange={set("difficulty")} options={DIFFICULTIES} /></div>
      </div>
      <div className="mt-4"><Field label="File đính kèm (tuỳ chọn)" hint="Link Drive tới file mẫu, hình ảnh, project khởi đầu..."><input className="field" placeholder="https://..." value={f.attachmentUrl} onChange={set("attachmentUrl")} /></Field></div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="label !mb-0 mr-auto">Nội dung đề (Markdown) <span className="font-normal">— viết “### Câu N (xđ)” để thành bài làm tương tác; “- [x]” = đáp án đúng, học sinh không thấy</span></span>
        <Seg size="sm" value={view} onChange={setView} options={[{ id: "edit", label: "Soạn" }, { id: "split", label: "Song song" }, { id: "preview", label: "Xem trước" }]} />
      </div>
      {view !== "preview" && (
        <div className="mt-2 flex flex-wrap gap-1">
          {SNIPPETS.map(([Icon, label, text]) => (
            <button key={label} type="button" onClick={() => insert(text)} className="flex items-center gap-1 rounded-lg border border-ink/10 bg-white px-2 py-1 text-xs font-semibold hover:border-ink"><Icon size={13} />{label}</button>
          ))}
        </div>
      )}
      <div className={`mt-2 grid gap-3 ${view === "split" ? "md:grid-cols-2" : ""}`}>
        {view !== "preview" && <textarea ref={ta} value={f.content} onChange={set("content")} spellCheck={false} className="field min-h-[420px] font-mono text-sm leading-relaxed" />}
        {view !== "edit" && <div className="chunk-sm min-h-[420px] overflow-auto p-5 scrollbar-thin"><Markdown>{f.content}</Markdown></div>}
      </div>
    </Drawer>
  );
}

function parseExams(text) {
  const data = JSON.parse(text);
  const arr = Array.isArray(data) ? data : [data];
  return arr.filter((x) => x && typeof x === "object" && x.title && x.content);
}

// Nhập đề từ file .json (kéo thả / chọn file) hoặc dán nội dung JSON. Đề trùng id sẽ được cập nhật.
// Tóm tắt đề trên thẻ: số câu, điểm từng phần, câu nào máy tự chấm được.
const PARTS = [
  { id: "choice", label: "Trắc nghiệm", color: "#2F7DE1" },
  { id: "code", label: "Viết code", color: "#E0522B" },
  { id: "text", label: "Tự luận / sản phẩm", color: "#7A4FE0" },
];
function ExamSummary({ content }) {
  const info = useMemo(() => {
    const qs = parseQuiz(content || "")?.questions || [];
    const parts = PARTS.map((p) => { const list = qs.filter((q) => q.type === p.id); return { ...p, n: list.length, pts: list.reduce((s, q) => s + pointsOf(q), 0) }; }).filter((p) => p.n);
    const total = parts.reduce((s, p) => s + p.pts, 0);
    const auto = qs.filter((q) => q.type === "choice" ? q.options?.some((o) => o.correct) : q.tests?.length).length;
    const skills = [...new Set(qs.map((q) => q.skill).filter(Boolean))];
    return { qs, parts, total, auto, skills };
  }, [content]);
  const fmt = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
  if (!info.qs.length) return <p className="mt-3 flex-1 rounded-lg border border-dashed border-line px-3 py-2.5 text-sm text-ink-soft">Đề dạng văn bản, không có câu hỏi chấm tự động.</p>;
  return (
    <div className="mt-3 flex-1 space-y-2.5">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-cream">
        {info.parts.map((p) => <div key={p.id} style={{ width: `${(p.pts / (info.total || 1)) * 100}%`, background: p.color }} title={`${p.label}: ${fmt(p.pts)}đ`} />)}
      </div>
      <ul className="space-y-1 text-sm">
        {info.parts.map((p) => (
          <li key={p.id} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.color }} />
            <span className="flex-1">{p.label}</span>
            <span className="text-ink-soft">{p.n} câu</span>
            <b className="w-12 text-right">{fmt(p.pts)}đ</b>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full bg-cream px-2 py-0.5 font-semibold">{info.qs.length} câu · {fmt(info.total)} điểm</span>
        <span className="rounded-full bg-cream px-2 py-0.5 font-semibold">Máy chấm {info.auto}/{info.qs.length} câu</span>
        {info.skills.length > 0 && <span className="rounded-full bg-cream px-2 py-0.5 font-semibold">{info.skills.length} nhóm kỹ năng</span>}
      </div>
    </div>
  );
}

function ImportBox({ onClose }) {
  const { classes, exams, setExams, reconcileAll } = useAdmin();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  let list = []; let error = "";
  if (text.trim()) { try { list = parseExams(text); if (!list.length) error = "Không thấy đề nào (mỗi đề cần có title và content)."; } catch { error = "JSON chưa đúng định dạng."; } }
  const have = new Set(exams.map((e) => e.id));

  const readFiles = async (files) => {
    const parts = [];
    for (const f of files) { try { parts.push(...parseExams(await f.text())); } catch { toast.err(`File ${f.name} không đọc được`); } }
    if (parts.length) setText(JSON.stringify(parts, null, 2));
  };
  const run = async () => {
    setBusy(true);
    const saved = [];
    for (const x of list) saved.push(await api.saveExam({ ...BLANK, ...x, id: x.id || undefined }, classes));
    const m = new Map(exams.map((e) => [e.id, e])); saved.forEach((e) => m.set(e.id, e)); const list = [...m.values()];
    setExams(list); reconcileAll(classes, list);
    toast.ok(`Đã nhập ${saved.length} đề`); setBusy(false); onClose();
  };
  return (
    <Drawer open onClose={onClose} title="Nhập đề từ JSON"
      footer={<><span className="text-xs text-ink-soft">{list.length ? `${list.length} đề · ${list.filter((x) => x.id && have.has(x.id)).length} đề sẽ được cập nhật` : ""}</span><button onClick={onClose} className="btn btn-ghost ml-auto">Huỷ</button><button onClick={run} disabled={busy || !list.length} className="btn btn-primary">{busy ? "Đang nhập..." : `Nhập ${list.length || ""} đề`}</button></>}>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); readFiles([...e.dataTransfer.files]); }}
        onClick={() => fileRef.current?.click()}
        className={`grid cursor-pointer place-items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${drag ? "border-accent bg-accent-soft" : "border-line bg-white hover:border-ink/40"}`}>
        <FileUp size={22} className="text-ink-soft" />
        <p className="mt-2 font-semibold">Kéo thả file .json vào đây hoặc bấm để chọn</p>
        <p className="text-xs text-ink-soft">Chọn được nhiều file cùng lúc</p>
        <input ref={fileRef} type="file" accept=".json,application/json" multiple hidden onChange={(e) => { readFiles([...e.target.files]); e.target.value = ""; }} />
      </div>
      <p className="mt-4 text-xs text-ink-soft">Hoặc dán nội dung JSON. Mỗi đề gồm: <code>title, group, level (basic|advanced|intensive), checkpoint (s5|s9|s14|trial), difficulty (easy|medium|hard), durationMin, content</code>; có <code>id</code> thì đề cùng id sẽ được cập nhật.</p>
      <textarea className="field mt-2 min-h-[180px] font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)} placeholder='[{"title":"...","group":"Python","level":"basic","checkpoint":"s5","difficulty":"easy","content":"### Câu 1 ..."}]' />
      {error && <p className="mt-2 text-sm font-semibold text-coral">{error}</p>}
      {list.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-lg border border-line bg-white">
          {list.map((x, i) => {
            const q = parseQuiz(x.content);
            return (
              <div key={i} className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 text-sm first:border-0">
                <span className="font-semibold">{x.title}</span>
                <span className="font-mono text-xs text-ink-soft">{x.group || "?"} · {levelOf(x.level).label} · {checkpointOf(x.checkpoint)?.label || x.checkpoint} · {difficultyOf(x.difficulty).label}{q ? ` · ${q.questions.length} câu` : ""}</span>
                <span className={`ml-auto rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${x.id && have.has(x.id) ? "bg-sun/30" : "bg-mint/15 text-mint"}`}>{x.id && have.has(x.id) ? "CẬP NHẬT" : "MỚI"}</span>
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
}

export default function ExamsAdmin() {
  const { exams, classes, setExams, reconcileAll } = useAdmin();
  const [edit, setEdit] = useState(null);
  const [importing, setImporting] = useState(false);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("all");
  const [level, setLevel] = useState("all");
  const [cp, setCp] = useState("all");
  const [diff, setDiff] = useState("all");
  const usage = useMemo(() => {
    const m = {};
    classes.forEach((c) => Object.values(c.assignments || {}).forEach((a) => { if (a.examId) m[a.examId] = (m[a.examId] || 0) + 1; }));
    return m;
  }, [classes]);
  const list = exams
    .filter((e) => (group === "all" || e.group === group) && (level === "all" || e.level === level) && (cp === "all" || e.checkpoint === cp) && (diff === "all" || e.difficulty === diff))
    .filter((e) => !q || normalize(`${e.title} ${e.content}`).includes(normalize(q)))
    .sort((a, b) => a.group.localeCompare(b.group) || (a.level || "").localeCompare(b.level || "") || a.checkpoint.localeCompare(b.checkpoint) || a.title.localeCompare(b.title));

  const del = async (e) => {
    if (!(await confirmBox(`Xoá đề “${e.title}”?${usage[e.id] ? ` Đề đang giao cho ${usage[e.id]} lớp, các lớp này sẽ được giao đề khác phù hợp.` : ""}`))) return;
    await api.deleteExam(e.id); const list = exams.filter((x) => x.id !== e.id); setExams(list); reconcileAll(classes, list); toast.ok("Đã xoá đề");
  };
  const all = (label) => [{ id: "all", label }];

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Ngân hàng đề</h1><p className="text-sm text-ink-soft">Chỉ tài khoản quản trị xem được. Học sinh chỉ thấy đề khi đề đã được giao và mở cho lớp.</p></div>
        <button onClick={() => { const blob = new Blob([JSON.stringify(exams, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `ngan-hang-de-${new Date().toLocaleDateString("sv-SE")}.json`; a.click(); }} disabled={!exams.length} className="btn btn-ghost" title="Tải toàn bộ đề về máy để lưu trữ"><Download size={16} /> Xuất JSON</button>
        <button onClick={() => setImporting(true)} className="btn btn-ghost"><FileUp size={16} /> Nhập JSON</button>
        <button onClick={() => setEdit({ ...BLANK })} className="btn btn-primary"><Plus size={16} /> Đề mới</button>
      </div>
      <div className="chunk mt-5 space-y-3 p-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput className="min-w-[220px] flex-1" placeholder="Tìm theo tên hoặc nội dung đề..." value={q} onChange={setQ} />
          <div className="w-52"><Select value={group} onChange={setGroup} options={[{ value: "all", label: "Mọi môn" }, ...SUBJECT_GROUPS.map((g) => ({ value: g, label: g }))]} /></div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Seg value={level} onChange={setLevel} options={[...all("Mọi khoá"), ...LEVELS]} />
          <Seg value={cp} onChange={setCp} options={[...all("Mọi buổi"), ...CHECKPOINTS]} />
          <Seg value={diff} onChange={setDiff} options={[...all("Mọi độ khó"), ...DIFFICULTIES]} />
        </div>
      </div>

      <motion.div key={`${group}${level}${cp}${diff}`} variants={stagger} initial="hidden" animate="show" className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence>
          {list.map((e) => {
            const d = difficultyOf(e.difficulty);
            return (
              <motion.div layout key={e.id} variants={rise} exit={{ opacity: 0, scale: 0.9 }} className="chunk group flex flex-col p-4">
                <div className="flex items-start gap-3">
                  <GroupEmoji group={e.group} size={38} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-xl font-bold leading-tight">{e.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                      <LevelPill level={e.level} /><span className="rounded-full border border-ink/15 px-2 py-0.5 font-bold">{checkpointOf(e.checkpoint)?.label}</span>
                      <span className="rounded-full border border-line px-2 py-0.5 font-bold" style={{ background: d.color }}>{d.label}</span>
                    </div>
                  </div>
                </div>
                <ExamSummary content={e.content} />
                <div className="mt-3 flex items-center gap-1 border-t border-ink/5 pt-3 text-xs text-ink-soft">
                  <span>{usage[e.id] ? `Đang giao ${usage[e.id]} lớp` : "Chưa giao"}{e.durationMin ? ` · ${e.durationMin}′` : ""}</span>
                  <button onClick={() => setEdit({ ...e, id: undefined, title: `${e.title} (bản sao)` })} className="ml-auto rounded-lg p-1.5 hover:bg-cream" title="Nhân bản"><Copy size={15} /></button>
                  <button onClick={() => del(e)} className="rounded-lg p-1.5 hover:bg-cream" title="Xoá"><Trash2 size={15} /></button>
                  <a href={`#/thu-de/${e.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost !px-2.5 !py-1 !text-xs" title="Làm thử đề như học sinh">Thử đề</a>
                  <button onClick={() => setEdit(e)} className="btn btn-ghost !px-2.5 !py-1 !text-xs"><Pencil size={13} /> Sửa</button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {!list.length && <div className="chunk col-span-full p-10 text-center"><p className="mt-2 font-display text-2xl font-bold">Chưa có đề nào ở mục này</p><button onClick={() => setEdit({ ...BLANK, group: group === "all" ? "Python" : group, level: level === "all" ? "basic" : level, checkpoint: cp === "all" ? "s5" : cp, difficulty: diff === "all" ? "medium" : diff })} className="btn btn-primary mt-4"><Plus size={16} /> Tạo đề</button></div>}
      </motion.div>
      {edit && <ExamEditor key={edit.id || "new"} exam={edit} onClose={() => setEdit(null)} />}
      {importing && <ImportBox onClose={() => setImporting(false)} />}
    </div>
  );
}
