import { useEffect, useMemo, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import useLive from "../../hooks/useLive";
import { api } from "../../lib/store";
import { parseQuiz } from "../../lib/quiz";
import { pointsOf, scoreSubmission } from "../../lib/grading";
import Markdown from "../../components/Markdown";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import { Seg } from "./ui";

const LETTERS = "ABCDEFGH";
const fmt = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/\.?0+$/, ""));

function Item({ c, quiz, onDone }) {
  const q = quiz?.questions.find((x) => x.id === c.qid);
  const [score, setScore] = useState(String(c.max ?? (q ? pointsOf(q) : 1)));
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const isChoice = q?.type === "choice";
  const answerView = isChoice ? (c.answer === "" ? "Bỏ trống" : `${LETTERS[Number(c.answer)]}. ${q.options[Number(c.answer)]?.text || ""}`) : c.answer;

  // Chấp nhận: ghi điểm chấm tay cho câu đó vào bài nộp rồi tính lại tổng.
  const accept = async () => {
    const val = Number(score);
    if (Number.isNaN(val)) return toast.err("Điểm chưa đúng");
    setBusy(true);
    try {
      if (quiz && c.subId) {
        const list = c.kind === "class" ? await api.listSubmissions(c.classId) : await api.listTrialSubs();
        const sub = list.find((s) => s.id === c.subId);
        if (sub) {
          const grade = { ...(sub.grade || {}), manual: { ...(sub.grade?.manual || {}), [c.qid]: val } };
          const sc = scoreSubmission(quiz, { ...sub, grade });
          Object.assign(grade, { total: sc.total, max: sc.max, pending: sc.pending, gradedAt: Date.now() });
          if (c.kind === "class") {
            await api.saveGrade(c.classId, c.subId, grade);
            if (sc.max) await api.setStudentScore(c.classId, sub.studentKey, sub.checkpoint, Math.round((sc.total / sc.max) * 100) / 10);
          } else await api.saveTrialGrade(c.subId, grade);
        }
      }
      await api.resolveComplaint(c.id, { status: "accepted", score: val, reply: reply.trim() });
      toast.ok("Đã chấp nhận, điểm đã cập nhật"); onDone();
    } catch (e) { toast.err(e.message); }
    setBusy(false);
  };
  const reject = async () => {
    setBusy(true);
    await api.resolveComplaint(c.id, { status: "rejected", reply: reply.trim() });
    toast.ok("Đã trả lời khiếu nại"); setBusy(false); onDone();
  };

  return (
    <section className="chunk p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <b>{c.name}</b>
        <span className="text-sm text-ink-soft">{c.kind === "class" ? `Lớp ${c.classCode || ""}` : "Học thử"} · {c.title} · Câu {c.qno}</span>
        <span className="font-mono text-xs text-ink-soft">{fmt(c.got)}/{fmt(c.max)} điểm</span>
        <span className="ml-auto font-mono text-xs text-ink-soft">{new Date(c.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span>
      </div>
      <p className="mt-2 rounded-lg bg-sun/15 px-3 py-2 text-sm"><b>Lý do:</b> {c.reason}</p>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-line bg-paper p-3 text-sm">
          <p className="mb-1 font-mono text-[11px] uppercase text-ink-soft">Bài làm</p>
          {q?.type === "code" ? <Markdown>{"```python\n" + (c.answer || "") + "\n```"}</Markdown> : <p className="whitespace-pre-wrap">{answerView}</p>}
        </div>
        <div className="min-w-0 rounded-lg border border-mint/40 bg-mint/5 p-3 text-sm">
          <p className="mb-1 font-mono text-[11px] uppercase text-[#167a5c]">Đáp án</p>
          {!q ? <p className="text-ink-soft">Không tìm thấy câu hỏi trong ngân hàng đề.</p> : isChoice
            ? <p>{LETTERS[q.options.findIndex((o) => o.correct)]}. {q.options.find((o) => o.correct)?.text}</p>
            : q.solution ? <Markdown>{q.type === "code" ? "```python\n" + q.solution + "\n```" : q.solution}</Markdown>
            : <p className="text-ink-soft">Chưa có đáp án mẫu.</p>}
        </div>
      </div>
      {c.status === "open" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-sm">Điểm câu này <input type="number" step="0.25" min="0" max={c.max} value={score} onChange={(e) => setScore(e.target.value)} className="w-20 rounded-md border border-field-line bg-field px-2 py-1.5 text-right font-mono" />/ {fmt(c.max)}</label>
          <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Trả lời học sinh (không bắt buộc)" className="field min-w-0 flex-1 !py-2 text-sm" />
          <button onClick={accept} disabled={busy} className="btn btn-primary !py-2 text-sm"><Check size={15} /> Chấp nhận</button>
          <button onClick={reject} disabled={busy} className="btn btn-ghost !py-2 text-sm"><X size={15} /> Từ chối</button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-soft">{c.status === "accepted" ? `Đã chấp nhận · ${fmt(c.score)} điểm` : "Đã từ chối"}{c.reply ? ` · “${c.reply}”` : ""}</p>
      )}
    </section>
  );
}

export default function ComplaintsAdmin() {
  const { exams } = useAdmin();
  const { data, error, reload: load } = useLive((cb, err) => api.watchComplaints(cb, err), []);
  const list = data || (error ? [] : null);
  useEffect(() => { if (error) toast.err(error.message); }, [error]);
  const [tab, setTab] = useState("open");
  const quizOf = useMemo(() => { const m = {}; exams.forEach((e) => { m[e.id] = parseQuiz(e.content || ""); }); return m; }, [exams]);
  const shown = (list || []).filter((c) => (tab === "open" ? c.status === "open" : c.status !== "open"));
  const nOpen = (list || []).filter((c) => c.status === "open").length;
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Khiếu nại</h1><p className="text-sm text-ink-soft">Học sinh xem đáp án sau khi nộp và gửi khiếu nại từng câu. Chấp nhận thì điểm câu đó được sửa và tổng điểm tự tính lại.</p></div>
        <button onClick={load} className="btn btn-ghost !px-3" title="Tải lại"><RotateCcw size={15} /></button>
      </div>
      <div className="mt-5"><Seg value={tab} onChange={setTab} options={[{ id: "open", label: `Đang chờ${nOpen ? ` (${nOpen})` : ""}` }, { id: "done", label: "Đã xử lý" }]} /></div>
      <div className="mt-4 space-y-3">
        {list === null ? <Spinner /> : shown.length ? shown.map((c) => <Item key={c.id} c={c} quiz={quizOf[c.examId]} onDone={() => {}} />)
          : <p className="chunk p-10 text-center text-sm text-ink-soft">{tab === "open" ? "Không có khiếu nại nào đang chờ." : "Chưa có khiếu nại đã xử lý."}</p>}
      </div>
    </div>
  );
}
