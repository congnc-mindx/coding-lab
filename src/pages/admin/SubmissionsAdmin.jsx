import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Play, RotateCcw, Trash2, X } from "lucide-react";
import { buildReport } from "../../lib/report";
import { api } from "../../lib/store";
import { CLASS_CHECKPOINTS } from "../../lib/constants";
import { isActive } from "../../lib/visibility";
import { parseQuiz } from "../../lib/quiz";
import { gradeChoice, pointsOf, runTests, scoreSubmission } from "../../lib/grading";
import { runPython } from "../../lib/pyRunner";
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
                <span className="font-mono text-xs text-ink-soft">{q.type === "choice" ? "trắc nghiệm" : q.type === "code" ? "code" : "tự luận"}</span>
                <span className="ml-auto flex items-center gap-1.5 text-sm">
                  <input type="number" step="0.25" min="0" max={pointsOf(q)} value={manual[q.id] ?? ""} placeholder={s === null ? "?" : fmt(s)}
                    onChange={(e) => setManual((m) => ({ ...m, [q.id]: e.target.value }))} className="w-16 rounded-md border border-line px-2 py-1 text-right font-mono text-sm" title="Điểm chấm tay (để trống = điểm tự chấm)" />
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
                  <div className="mt-2 text-sm"><Markdown>{"```python\n" + (String(v || "").trim() || "# (bỏ trống)") + "\n```"}</Markdown></div>
                  {q.tests?.length > 0 && (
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
                  {!q.tests?.length && <p className="mt-1 text-xs text-ink-soft">Câu này không có test tự động, nhập điểm chấm tay.</p>}
                </>
              )}
            </section>
          );
        })}
      </div>
    </Drawer>
  );
}

export default function SubmissionsAdmin() {
  const { classes, exams } = useAdmin();
  const active = useMemo(() => classes.filter(isActive).sort((a, b) => a.code.localeCompare(b.code)), [classes]);
  const [classId, setClassId] = useState(active[0]?.id || "");
  const [cp, setCp] = useState("s5");
  const [src, setSrc] = useState("class");
  const [trialExam, setTrialExam] = useState("all");
  const trial = src === "trial";
  const [subs, setSubs] = useState(null);
  const [open, setOpen] = useState(null);
  const [auto, setAuto] = useState("");
  const cls = classes.find((c) => c.id === classId);
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);

  const loadSubs = () => {
    if (!trial && !classId) return;
    setSubs(null);
    (trial ? api.listTrialSubs() : api.listSubmissions(classId)).then(setSubs).catch((e) => { toast.err(e.message); setSubs([]); });
  };
  useEffect(loadSubs, [classId, trial]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveG = async (id, g) => {
    if (trial) return api.saveTrialGrade(id, g);
    await api.saveGrade(classId, id, g);
    // Cập nhật điểm (thang 10) ở bảng xếp hạng trang lớp.
    const s = (subs || []).find((x) => x.id === id);
    if (s && g.max) await api.setStudentScore(classId, s.studentKey, s.checkpoint, Math.round((g.total / g.max) * 100) / 10);
    return true;
  };

  const list = (subs || []).filter((s) => (trial ? trialExam === "all" || s.examId === trialExam : s.checkpoint === cp))
    .sort((a, b) => (trial ? (b.submittedAt || 0) - (a.submittedAt || 0) : a.name.localeCompare(b.name, "vi")));
  const quizOf = (s) => { const e = examById[s.examId || cls?.assignments?.[s.checkpoint]?.examId]; return e ? parseQuiz(e.content) : null; };
  const counts = Object.fromEntries(CLASS_CHECKPOINTS.map((c) => [c.id, (subs || []).filter((s) => s.checkpoint === c.id).length]));
  const trialExams = exams.filter((e) => e.checkpoint === "trial").sort((a, b) => a.title.localeCompare(b.title));

  const save = async (s, grade) => {
    await saveG(s.id, { ...grade, gradedAt: Date.now() });
    setSubs((l) => l.map((x) => (x.id === s.id ? { ...x, grade } : x))); toast.ok("Đã lưu điểm"); setOpen(null);
  };
  const autoAll = async () => {
    const todo = list.filter((s) => { const q = quizOf(s); return q && q.questions.some((x) => x.tests?.length && !s.grade?.auto?.[x.id]); });
    if (!todo.length) return toast.info("Không còn bài nào cần chấm code");
    for (let i = 0; i < todo.length; i++) {
      const s = todo[i]; const quiz = quizOf(s); setAuto(`${i + 1}/${todo.length}`);
      const autoG = { ...(s.grade?.auto || {}) };
      for (const q of quiz.questions.filter((x) => x.tests?.length && !autoG[x.id])) {
        const r = await runTests(q, s.answers?.[q.id], runPython);
        autoG[q.id] = { passed: r.passed, total: r.total, details: r.details.map((d) => ({ ok: d.ok, reasons: d.reasons, out: d.out.slice(0, 500), error: d.error })) };
      }
      const grade = { ...(s.grade || {}), auto: autoG };
      const sc = scoreSubmission(quiz, { ...s, grade });
      Object.assign(grade, { total: sc.total, max: sc.max, pending: sc.pending, gradedAt: Date.now() });
      await saveG(s.id, grade);
      setSubs((l) => l.map((x) => (x.id === s.id ? { ...x, grade } : x)));
    }
    setAuto(""); toast.ok(`Đã chấm code ${todo.length} bài`);
  };
  const exportCsv = () => {
    const rows = [["Học sinh", ...(trial ? ["Đề"] : []), "Nộp lúc", "Rời trang", "Trắc nghiệm", "Thực hành", "Tổng", "Tối đa", "Chờ chấm tay"]];
    list.forEach((s) => {
      const quiz = quizOf(s); if (!quiz) return;
      const sc = scoreSubmission(quiz, s);
      const mc = quiz.questions.filter((q) => q.type === "choice").reduce((t, q) => t + (sc.per[q.id] || 0), 0);
      rows.push([s.name, ...(trial ? [examById[s.examId]?.title || s.title || ""] : []), new Date(s.submittedAt).toLocaleString("vi-VN"), s.leaves || 0, fmt(mc), fmt(sc.total - mc), fmt(sc.total), sc.max, sc.pending]);
    });
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = trial ? "diem-hoc-thu.csv" : `diem-${cls?.code}-${cp}.csv`; a.click();
  };
  const remove = async (s) => {
    if (!(await confirmBox(`Xoá bài nộp của ${s.name}?${trial ? "" : " Học sinh sẽ được làm lại."}`))) return;
    await (trial ? api.deleteTrialSub(s.id) : api.deleteSubmission(classId, s.id)); setSubs((l) => l.filter((x) => x.id !== s.id)); toast.ok("Đã xoá bài nộp");
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Bài nộp & điểm</h1><p className="text-sm text-ink-soft">Trắc nghiệm chấm ngay. Code chạy bộ test (không bắt bẻ cách trình bày); câu không có test thì chấm tay.</p></div>
        <button onClick={exportCsv} disabled={!list.length} className="btn btn-ghost"><Download size={16} /> Xuất CSV</button>
        <button onClick={autoAll} disabled={!!auto || !list.length} className="btn btn-primary"><Play size={16} /> {auto ? `Đang chấm ${auto}` : "Chấm code tự động"}</button>
      </div>
      <div className="chunk mt-5 flex flex-wrap items-center gap-3 p-3">
        <Seg value={src} onChange={setSrc} options={[{ id: "class", label: "Lớp học" }, { id: "trial", label: "Học thử" }]} />
        {trial ? (
          <div className="w-72"><Select value={trialExam} onChange={setTrialExam} options={[{ value: "all", label: "Mọi đề học thử", hint: subs ? `${subs.length} bài` : "" }, ...trialExams.map((e) => ({ value: e.id, label: e.title, hint: `${e.group} · ${(subs || []).filter((s) => s.examId === e.id).length} bài` }))]} /></div>
        ) : (
          <>
            <div className="w-48"><Select mono value={classId} onChange={setClassId} placeholder="Chọn lớp" options={active.map((c) => ({ value: c.id, label: c.code, hint: c.group }))} /></div>
            <Seg value={cp} onChange={setCp} options={CLASS_CHECKPOINTS.map((c) => ({ id: c.id, label: `${c.label}${counts[c.id] ? ` (${counts[c.id]})` : ""}` }))} />
          </>
        )}
        <button onClick={loadSubs} className="btn btn-ghost !px-3 !py-2 ml-auto" title="Tải lại"><RotateCcw size={15} /></button>
      </div>
      <div className="chunk mt-4 overflow-x-auto">
        {subs === null ? <Spinner /> : !list.length ? <p className="p-10 text-center text-sm text-ink-soft">Chưa có bài nộp nào.</p> : (
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-wide text-ink-soft">
              <tr><th className="px-4 py-2.5">Học sinh</th>{trial && <th className="px-4 py-2.5">Đề</th>}<th className="px-4 py-2.5">Nộp lúc</th><th className="px-4 py-2.5">Rời trang</th><th className="px-4 py-2.5">Trắc nghiệm</th><th className="px-4 py-2.5">Thực hành</th><th className="px-4 py-2.5">Tổng</th><th className="w-20" /></tr>
            </thead>
            <tbody>
              {list.map((s) => {
                const quiz = quizOf(s);
                if (!quiz) return <tr key={s.id} className="border-t border-line"><td className="px-4 py-3 font-semibold">{s.name}</td><td colSpan={trial ? 7 : 6} className="px-4 py-3 text-coral">Không tìm thấy đề của bài nộp</td></tr>;
                const sc = scoreSubmission(quiz, s);
                const mcQ = quiz.questions.filter((q) => q.type === "choice");
                const mc = mcQ.reduce((t, q) => t + (sc.per[q.id] || 0), 0);
                const prQ = quiz.questions.filter((q) => q.type !== "choice");
                const prPending = prQ.filter((q) => sc.per[q.id] === null).length;
                return (
                  <tr key={s.id} className="cursor-pointer border-t border-line hover:bg-paper" onClick={() => setOpen(s)}>
                    <td className="px-4 py-3 font-semibold">{s.name}</td>
                    {trial && <td className="max-w-[220px] truncate px-4 py-3 text-ink-soft">{examById[s.examId]?.title || s.title}</td>}
                    <td className="px-4 py-3 font-mono text-xs text-ink-soft">{new Date(s.submittedAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</td>
                    <td className={`px-4 py-3 font-mono ${s.leaves >= 3 ? "font-semibold text-coral" : ""}`}>{s.leaves || 0}</td>
                    <td className="px-4 py-3 font-mono">{fmt(mc)}/{mcQ.reduce((t, q) => t + pointsOf(q), 0)}</td>
                    <td className="px-4 py-3 font-mono">{prPending ? <span className="text-ink-soft">chờ chấm</span> : `${fmt(sc.total - mc)}/${prQ.reduce((t, q) => t + pointsOf(q), 0)}`}</td>
                    <td className="px-4 py-3 font-mono font-semibold">{fmt(sc.total)}/{sc.max}</td>
                    <td className="px-2 text-right" onClick={(e) => e.stopPropagation()}><button onClick={() => remove(s)} className="rounded p-1.5 text-ink-soft hover:bg-cream" title={trial ? "Xoá bài nộp" : "Xoá để học sinh làm lại"}><Trash2 size={15} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {open && quizOf(open) && <Detail key={open.id} sub={open} quiz={quizOf(open)} levels={examById[open.examId]?.levels} title={examById[open.examId]?.title} onClose={() => setOpen(null)} onSave={(g) => save(open, g)} />}
    </div>
  );
}
