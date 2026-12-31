import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Play, RotateCcw, Trash2, X } from "lucide-react";
import { buildReport } from "../../lib/report";
import { api } from "../../lib/store";
import { DIFFICULTIES, SUBJECT_GROUPS, checkpointOf } from "../../lib/constants";
import { isActive } from "../../lib/visibility";
import { parseQuiz } from "../../lib/quiz";
import { gradeChoice, pointsOf, runTests, scoreSubmission } from "../../lib/grading";
import { runPython } from "../../lib/pyRunner";
import WebIDE from "../../components/WebIDE";
import TaskSteps from "../../components/TaskSteps";
import Markdown from "../../components/Markdown";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import { Drawer, Seg, Select, confirmBox } from "./ui";

const LETTERS = "ABCDEFGH";
const fmt = (n) => (Number.isInteger(n) ? n : Number(n).toFixed(2).replace(/\.?0+$/, ""));

// Đánh giá theo nhóm năng lực + nhận xét phụ huynh (giống màn hình kết quả của học sinh).
function ReportBox({ quiz, sub, score, auto, levels, title }) {
  const rep = buildReport(quiz, sub.answers || {}, { ...score, auto }, levels, { name: sub.name, title });
  return (
    <section className="chunk p-4">
      <div className="flex flex-wrap items-center gap-2"><b>Đánh giá</b><span className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">{rep.level.name}</span></div>
      <div className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {rep.groups.map((g) => <div key={g.name} className="flex justify-between"><span>{g.name}</span><span className="font-mono text-ink-soft">{g.pct === null ? "chờ chấm" : `${fmt(g.got)}/${fmt(g.max - g.pending)}`}</span></div>)}
      </div>
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-paper p-3 text-sm">
        <p className="flex-1">{rep.parentNote}</p>
        <button type="button" onClick={() => navigator.clipboard?.writeText(rep.parentNote).then(() => toast.ok("Đã chép nhận xét"))} className="shrink-0 text-xs font-semibold text-ink-soft hover:text-ink"><Copy size={13} /></button>
      </div>
    </section>
  );
}

function Detail({ sub, quiz, levels, title, onClose, onSave }) {
  const [manual, setManual] = useState(sub.grade?.manual || {});
  const [auto, setAuto] = useState(sub.grade?.auto || {});
  const [busy, setBusy] = useState("");
  const score = scoreSubmission(quiz, { ...sub, grade: { manual, auto } });
  const regrade = async (q) => {
    setBusy(q.id);
    const r = await runTests(q, sub.answers?.[q.id], runPython);
    setAuto((a) => ({ ...a, [q.id]: { passed: r.passed, total: r.total, details: r.details.map((d) => ({ ok: d.ok, reasons: d.reasons, out: d.out.slice(0, 500), error: d.error })) } }));
    setBusy("");
  };
  return (
    <Drawer open onClose={onClose} width="max-w-3xl" title={<span>{sub.name} <span className="font-mono text-sm font-normal text-ink-soft">· {fmt(score.total)}/{score.max}{score.pending ? ` · ${score.pending} câu chờ chấm` : ""}</span></span>}
      footer={<><span className="text-xs text-ink-soft">Rời trang {sub.leaves || 0} lần · làm trong {Math.round((sub.durationSec || 0) / 60)} phút</span><button onClick={onClose} className="btn btn-ghost ml-auto">Đóng</button><button onClick={() => onSave({ manual, auto, total: score.total, max: score.max, pending: score.pending })} className="btn btn-primary"><Check size={15} /> Lưu điểm</button></>}>
      <div className="space-y-3">
        <ReportBox quiz={quiz} sub={sub} score={score} auto={auto} levels={levels} title={title} />
        {quiz.questions.map((q) => {
          const v = sub.answers?.[q.id];
          const s = score.per[q.id];
          return (
            <section key={q.id} className="chunk p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-semibold">Câu {q.no}</span>
                <span className="font-mono text-xs text-ink-soft">{{ choice: "trắc nghiệm", code: "code", web: "trang web", task: "thực hành" }[q.type] || "tự luận"}</span>
                <span className="ml-auto flex items-center gap-1.5 text-sm">
                  <input type="number" step="0.25" min="0" max={pointsOf(q)} value={manual[q.id] ?? ""} placeholder={s === null ? "?" : fmt(s)}
                    onChange={(e) => setManual((m) => ({ ...m, [q.id]: e.target.value }))} className="w-16 rounded-md border border-field-line bg-field px-2 py-1 text-right font-mono text-sm" title="Điểm chấm tay (để trống = điểm tự chấm)" />
                  <span className="font-mono text-xs text-ink-soft">/ {pointsOf(q)}</span>
                </span>
              </div>
              {q.type === "choice" ? (
                <p className={`mt-2 text-sm ${gradeChoice(q, v) ? "text-mint" : "text-coral"}`}>
                  Chọn: <b>{v === "" || v === undefined ? "bỏ trống" : `${LETTERS[v]}. ${String(q.options[v]?.text || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "(hình)").replace(/`/g, "")}`}</b>
                  {!gradeChoice(q, v) && <span className="text-ink-soft"> · Đúng: {LETTERS[q.options.findIndex((o) => o.correct)]}</span>}
                </p>
              ) : (
                <>
                  {q.type === "web" ? <div className="mt-2"><WebIDE steps={q.steps} tests={q.tests} base={q.base} tabs={[{ id: "mine", label: "Bài làm", code: String(v || "") }, ...(q.solution ? [{ id: "sol", label: "Bài mẫu", code: q.solution }] : [])]} /></div>
                    : q.type === "task" ? <div className="mt-2"><TaskSteps steps={q.steps} value={v} /><p className="mt-1 text-xs text-ink-soft">Học sinh tự đánh dấu, xem sản phẩm trên máy rồi sửa điểm nếu cần.</p></div>
                    : <div className="mt-2 text-sm"><Markdown>{"```python\n" + (String(v || "").trim() || "# (bỏ trống)") + "\n```"}</Markdown></div>}
                  {q.tests?.length > 0 && q.type !== "web" && (
                    <div className="mt-2 rounded-lg border border-line bg-paper p-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">Test tự động</span>
                        {auto[q.id] && <span className="font-mono text-xs">{auto[q.id].passed}/{auto[q.id].total} đạt</span>}
                        <button onClick={() => regrade(q)} disabled={busy === q.id} className="btn btn-ghost ml-auto !px-2.5 !py-1 !text-xs">{busy === q.id ? "Đang chạy..." : <><Play size={12} /> Chạy test</>}</button>
                      </div>
                      {auto[q.id]?.details?.map((d, i) => (
                        <p key={i} className={`mt-1 font-mono text-xs ${d.ok ? "text-mint" : "text-coral"}`}>#{i + 1} {d.ok ? "đạt" : d.reasons.join("; ")}{d.error ? ` · ${d.error}` : ""}</p>
                      ))}
                    </div>
                  )}
                  {!q.tests?.length && q.type !== "task" && <p className="mt-1 text-xs text-ink-soft">Câu này không có test tự động, nhập điểm chấm tay.</p>}
                </>
              )}
            </section>
          );
        })}
      </div>
    </Drawer>
  );
}

// Bài nộp của mọi lớp: gom theo lớp + buổi, nhóm mới nộp lên đầu (không cần chọn lớp, chọn buổi).
export default function SubmissionsAdmin() {
  const { classes, exams } = useAdmin();
  const withExams = useMemo(() => classes.filter((c) => Object.values(c.assignments || {}).some((a) => a?.examId) || isActive(c)), [classes]);
  const [classId, setClassId] = useState("all");
  const [src, setSrc] = useState("class");
  const [trialGroup, setTrialGroup] = useState("all");
  const [trialLevel, setTrialLevel] = useState("all");
  const [q, setQ] = useState("");
  const trial = src === "trial";
  const [subs, setSubs] = useState(null);
  const [open, setOpen] = useState(null);
  const [auto, setAuto] = useState("");
  const byClass = useMemo(() => Object.fromEntries(classes.map((c) => [c.id, c])), [classes]);
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);

  // Bài mới nộp tự hiện, không cần bấm tải lại.
  const [turn, setTurn] = useState(0);
  const loadSubs = () => setTurn((n) => n + 1);
  const watched = withExams.map((c) => c.id).join();
  useEffect(() => {
    setSubs(null);
    if (trial) return api.watchTrialSubs(setSubs, (e) => { toast.err(e.message); setSubs((l) => l || []); });
    const ids = watched ? watched.split(",") : [];
    if (!ids.length) { setSubs([]); return; }
    const parts = {}; let warned = false;
    const put = (id, l) => { parts[id] = l.map((x) => ({ ...x, classId: id })); if (ids.every((x) => parts[x])) setSubs(ids.flatMap((x) => parts[x])); };
    const stops = ids.map((id) => api.watchSubmissions(id, (l) => put(id, l), () => {
      if (!warned) { warned = true; toast.err("Có lớp chưa tải được bài nộp, bấm Tải lại để thử lại"); }
      if (!parts[id]) put(id, []);
    }));
    return () => stops.forEach((f) => f());
  }, [trial, watched, turn]);
  const saveG = async (s, g) => {
    if (trial) return api.saveTrialGrade(s.id, g);
    await api.saveGrade(s.classId, s.id, g);
    // Cập nhật điểm (thang 10) ở bảng xếp hạng trang lớp.
    if (g.max) await api.setStudentScore(s.classId, s.studentKey, s.checkpoint, Math.round((g.total / g.max) * 100) / 10);
    return true;
  };

  // Bài học thử: lọc theo môn và theo mức Dễ / Vừa / Khó của đề.
  const subGroup = (s) => examById[s.examId]?.group || s.group || "";
  const subLevel = (s) => examById[s.examId]?.difficulty || "medium";
  const norm = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const list = (subs || [])
    .filter((s) => (trial ? (trialGroup === "all" || subGroup(s) === trialGroup) && (trialLevel === "all" || subLevel(s) === trialLevel) : classId === "all" || s.classId === classId))
    .filter((s) => !q || norm(s.name).includes(norm(q)))
    .sort((a, b) => (trial ? (b.submittedAt || 0) - (a.submittedAt || 0) : a.name.localeCompare(b.name, "vi")));
  const quizOf = (s) => { const e = examById[s.examId || byClass[s.classId]?.assignments?.[s.checkpoint]?.examId]; return e ? parseQuiz(e.content) : null; };
  const trialSubs = trial ? subs || [] : [];
  const trialGroups = [...new Set([...exams.filter((e) => e.checkpoint === "trial").map((e) => e.group), ...trialSubs.map(subGroup)].filter(Boolean))].sort((a, b) => (SUBJECT_GROUPS.indexOf(a) + 99) % 99 - (SUBJECT_GROUPS.indexOf(b) + 99) % 99 || a.localeCompare(b));
  const inGroup = trialSubs.filter((s) => trialGroup === "all" || subGroup(s) === trialGroup);
  // Nhóm theo lớp + buổi kiểm tra, nhóm có bài mới nhất lên trước.
  const groups = useMemo(() => {
    if (trial) return [{ key: "trial", list }];
    const m = new Map();
    list.forEach((s) => { const k = `${s.classId}|${s.checkpoint}`; if (!m.has(k)) m.set(k, { key: k, cls: byClass[s.classId], cp: checkpointOf(s.checkpoint), examId: s.examId, list: [] }); m.get(k).list.push(s); });
    return [...m.values()].sort((a, b) => Math.max(...b.list.map((x) => x.submittedAt || 0)) - Math.max(...a.list.map((x) => x.submittedAt || 0)));
  }, [list, trial, byClass]);
  const classOptions = useMemo(() => {
    const ids = [...new Set((subs || []).map((s) => s.classId).filter(Boolean))];
    return ids.map((id) => byClass[id]).filter(Boolean).sort((a, b) => a.code.localeCompare(b.code));
  }, [subs, byClass]);

  const save = async (s, grade) => {
    await saveG(s, { ...grade, gradedAt: Date.now() });
    setSubs((l) => l.map((x) => (x.id === s.id && x.classId === s.classId ? { ...x, grade } : x))); toast.ok("Đã lưu điểm"); setOpen(null);
  };
  const autoAll = async () => {
    const todo = list.filter((s) => { const qz = quizOf(s); return qz && qz.questions.some((x) => (x.tests?.length || x.type === "task") && !s.grade?.auto?.[x.id]); });
    if (!todo.length) return toast.info("Không còn bài nào cần chấm code");
    for (let i = 0; i < todo.length; i++) {
      const s = todo[i]; const quiz = quizOf(s); setAuto(`${i + 1}/${todo.length}`);
      const autoG = { ...(s.grade?.auto || {}) };
      for (const qq of quiz.questions.filter((x) => (x.tests?.length || x.type === "task") && !autoG[x.id])) {
        const r = await runTests(qq, s.answers?.[qq.id], runPython);
        autoG[qq.id] = { passed: r.passed, total: r.total, details: r.details.map((d) => ({ ok: d.ok, reasons: d.reasons, out: d.out.slice(0, 500), error: d.error })) };
      }
      const grade = { ...(s.grade || {}), auto: autoG };
      const sc = scoreSubmission(quiz, { ...s, grade });
      Object.assign(grade, { total: sc.total, max: sc.max, pending: sc.pending, gradedAt: Date.now() });
      await saveG(s, grade);
      setSubs((l) => l.map((x) => (x.id === s.id && x.classId === s.classId ? { ...x, grade } : x)));
    }
    setAuto(""); toast.ok(`Đã chấm code ${todo.length} bài`);
  };
  const exportCsv = () => {
    const rows = [["Học sinh", ...(trial ? ["Môn · mức"] : ["Lớp", "Buổi"]), "Nộp lúc", "Rời trang", "Trắc nghiệm", "Thực hành", "Tổng", "Tối đa", "Chờ chấm tay"]];
    list.forEach((s) => {
      const quiz = quizOf(s); if (!quiz) return;
      const sc = scoreSubmission(quiz, s);
      const mc = quiz.questions.filter((x) => x.type === "choice").reduce((t, x) => t + (sc.per[x.id] || 0), 0);
      rows.push([s.name, ...(trial ? [`${subGroup(s)} · ${DIFFICULTIES.find((d) => d.id === subLevel(s))?.label || ""}`] : [byClass[s.classId]?.code || "", checkpointOf(s.checkpoint)?.label || s.checkpoint]), new Date(s.submittedAt).toLocaleString("vi-VN"), s.leaves || 0, fmt(mc), fmt(sc.total - mc), fmt(sc.total), sc.max, sc.pending]);
    });
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = trial ? "diem-hoc-thu.csv" : classId === "all" ? "diem-cac-lop.csv" : `diem-${byClass[classId]?.code}.csv`; a.click();
  };
  const remove = async (s) => {
    if (!(await confirmBox(`Xoá bài nộp của ${s.name}?${trial ? "" : " Học sinh sẽ được làm lại."}`))) return;
    await (trial ? api.deleteTrialSub(s.id) : api.deleteSubmission(s.classId, s.id)); setSubs((l) => l.filter((x) => !(x.id === s.id && x.classId === s.classId))); toast.ok("Đã xoá bài nộp");
  };

  const Table = ({ rows }) => (
    <table className="w-full min-w-[720px] text-left text-sm">
      <thead className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-wide text-ink-soft">
        <tr><th className="px-4 py-2.5">Học sinh</th>{trial && <th className="px-4 py-2.5">Môn · mức</th>}<th className="px-4 py-2.5">Nộp lúc</th><th className="px-4 py-2.5">Rời trang</th><th className="px-4 py-2.5">Trắc nghiệm</th><th className="px-4 py-2.5">Thực hành</th><th className="px-4 py-2.5">Tổng</th><th className="w-20" /></tr>
      </thead>
      <tbody>
        {rows.map((s) => {
          const quiz = quizOf(s);
          if (!quiz) return <tr key={s.classId + s.id} className="border-t border-line"><td className="px-4 py-3 font-semibold">{s.name}</td><td colSpan={trial ? 7 : 6} className="px-4 py-3 text-coral">Không tìm thấy đề của bài nộp</td></tr>;
          const sc = scoreSubmission(quiz, s);
          const mcQ = quiz.questions.filter((x) => x.type === "choice");
          const mc = mcQ.reduce((t, x) => t + (sc.per[x.id] || 0), 0);
          const prQ = quiz.questions.filter((x) => x.type !== "choice");
          const prPending = prQ.filter((x) => sc.per[x.id] === null).length;
          return (
            <tr key={s.classId + s.id} className="cursor-pointer border-t border-line hover:bg-paper" onClick={() => setOpen(s)}>
              <td className="px-4 py-3 font-semibold">{s.name}</td>
              {trial && <td className="max-w-[240px] px-4 py-3 text-ink-soft"><span className="block truncate">{subGroup(s) || examById[s.examId]?.title || s.title}</span>{examById[s.examId] && <span className="font-mono text-[11px]">{DIFFICULTIES.find((d) => d.id === subLevel(s))?.label}</span>}</td>}
              <td className="px-4 py-3 font-mono text-xs text-ink-soft">{new Date(s.submittedAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</td>
              <td className={`px-4 py-3 font-mono ${s.leaves >= 3 ? "font-semibold text-coral" : ""}`}>{s.leaves || 0}</td>
              <td className="px-4 py-3 font-mono">{fmt(mc)}/{mcQ.reduce((t, x) => t + pointsOf(x), 0)}</td>
              <td className="px-4 py-3 font-mono">{prPending ? <span className="text-ink-soft">chờ chấm</span> : `${fmt(sc.total - mc)}/${prQ.reduce((t, x) => t + pointsOf(x), 0)}`}</td>
              <td className="px-4 py-3 font-mono font-semibold">{fmt(sc.total)}/{sc.max}</td>
              <td className="px-2 text-right" onClick={(e) => e.stopPropagation()}><button onClick={() => remove(s)} className="rounded p-1.5 text-ink-soft hover:bg-cream" title={trial ? "Xoá bài nộp" : "Xoá để học sinh làm lại"}><Trash2 size={15} /></button></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Bài nộp & điểm</h1><p className="text-sm text-ink-soft">Trắc nghiệm chấm ngay. Code chạy bộ test (không bắt bẻ cách trình bày); câu không có test thì chấm tay.</p></div>
        <button onClick={exportCsv} disabled={!list.length} className="btn btn-ghost"><Download size={16} /> Xuất CSV</button>
        <button onClick={autoAll} disabled={!!auto || !list.length} className="btn btn-primary"><Play size={16} /> {auto ? `Đang chấm ${auto}` : "Chấm code tự động"}</button>
      </div>
      <div className="chunk mt-5 flex flex-wrap items-center gap-3 p-3">
        <Seg value={src} onChange={(v) => { setSrc(v); setQ(""); }} options={[{ id: "class", label: "Lớp học" }, { id: "trial", label: "Học thử" }]} />
        {trial ? (
          <>
            <div className="w-56"><Select value={trialGroup} onChange={setTrialGroup} options={[{ value: "all", label: "Mọi môn", hint: subs ? `${trialSubs.length} bài` : "" }, ...trialGroups.map((g) => ({ value: g, label: g, hint: `${trialSubs.filter((s) => subGroup(s) === g).length} bài` }))]} /></div>
            <div className="w-44"><Select value={trialLevel} onChange={setTrialLevel} options={[{ value: "all", label: "Mọi mức", hint: subs ? `${inGroup.length} bài` : "" }, ...DIFFICULTIES.map((d) => ({ value: d.id, label: d.label, hint: `${inGroup.filter((s) => subLevel(s) === d.id).length} bài` }))]} /></div>
          </>
        ) : (
          <div className="w-52"><Select mono value={classId} onChange={setClassId} options={[{ value: "all", label: "Mọi lớp", hint: subs ? `${subs.length} bài` : "" }, ...classOptions.map((c) => ({ value: c.id, label: c.code, hint: `${(subs || []).filter((s) => s.classId === c.id).length} bài` }))]} /></div>
        )}
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm học sinh..." className="field !w-56 !py-2" />
        <button onClick={loadSubs} className="btn btn-ghost !px-3 !py-2 ml-auto" title="Tải lại"><RotateCcw size={15} /></button>
      </div>
      {subs === null ? <div className="chunk mt-4"><Spinner /></div> : !list.length ? <div className="chunk mt-4"><p className="p-10 text-center text-sm text-ink-soft">Chưa có bài nộp nào.</p></div> : (
        <div className="mt-4 space-y-4">
          {groups.map((g) => (
            <section key={g.key} className="chunk overflow-hidden">
              {!trial && (() => {
                const done = g.list.map((s) => { const qz = quizOf(s); return qz ? scoreSubmission(qz, s) : null; }).filter(Boolean);
                const avg = done.length ? done.reduce((t, x) => t + x.total / (x.max || 1), 0) / done.length * 10 : 0;
                const exam = examById[g.examId || g.cls?.assignments?.[g.cp?.id]?.examId];
                return (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-paper/60 px-4 py-2.5">
                    <b className="font-mono text-base">{g.cls?.code || "Lớp đã xoá"}</b>
                    {g.cp && <span className="flex items-center gap-1.5 rounded-full border border-line bg-white px-2 py-0.5 text-xs font-semibold"><i className="h-2 w-2 rounded-full" style={{ background: g.cp.color }} />{g.cp.label}</span>}
                    <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">{exam?.title || ""}</span>
                    <span className="font-mono text-xs text-ink-soft">{g.list.length} bài · TB {fmt(Math.round(avg * 10) / 10)}/10</span>
                  </div>
                );
              })()}
              <div className="overflow-x-auto"><Table rows={g.list} /></div>
            </section>
          ))}
        </div>
      )}
      {open && quizOf(open) && <Detail key={open.classId + open.id} sub={open} quiz={quizOf(open)} levels={examById[open.examId]?.levels} title={examById[open.examId]?.title} onClose={() => setOpen(null)} onSave={(g) => save(open, g)} />}
    </div>
  );
}
