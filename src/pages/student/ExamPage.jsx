import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlarmClock, ArrowLeft, Expand, FileDown, Lock, Minus, Plus, Printer, Rocket, Send, Shrink } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api, track } from "../../lib/store";
import { checkpointOf, DIFFICULTIES } from "../../lib/constants";
import Markdown from "../../components/Markdown";
import QuizSheet from "../../components/QuizSheet";
import { parseQuiz, stripAnswers } from "../../lib/quiz";
import Spinner from "../../components/Spinner";
import NotFound from "./NotFound";
import StudentPicker from "../../components/StudentPicker";
import useExamGuard from "../../hooks/useExamGuard";
import useWake from "../../hooks/useWake";
import { Modal, Segmented } from "../../components/ui";
import { nameKey } from "../../lib/names";
import { hideKey, showKey } from "../../lib/store";
import { isOpenNow, roomLive, teamAssignment } from "../../lib/assign";
import Lobby, { fmtTime } from "./Lobby";
import { pointsOf, runTests, scoreSubmission } from "../../lib/grading";
import { saveAttempt } from "../../lib/attempts";
import { runPython } from "../../lib/pyRunner";

// Lời nhắn sau khi chấm: dùng số liệu các bạn đã làm cùng đề để chúc mừng hoặc động viên.
function noteFor(pct, stats) {
  const n = stats.n || 0;
  const mine = Math.round(pct * 10);
  const count = (f) => Object.entries(stats.b || {}).reduce((t, [k, v]) => t + (f(Number(k)) ? v : 0), 0);
  const above = count((k) => k > mine); const below = count((k) => k < mine); const low = count((k) => k < 5);
  if (pct >= 0.5) {
    if (!n) return "Bạn là người đầu tiên làm đề này, mở màn rất ấn tượng!";
    const top = Math.max(1, Math.ceil(((above + 1) / (n + 1)) * 100));
    if (top <= 30) return `Bạn nằm trong top ${top}% điểm cao nhất của ${n + 1} lượt làm đề này. Xuất sắc!`;
    return `Bạn cao điểm hơn ${Math.round((below / n) * 100)}% số bạn đã làm đề này. Làm lại để lên top nhé!`;
  }
  const share = n ? Math.round((low / n) * 100) : 0;
  if (share >= 20) return `Đừng buồn nhé: ${share}% các bạn làm đề này cũng được dưới 5 điểm ở lần đầu. Xem lại câu sai rồi làm lại, lần sau sẽ khá hơn.`;
  return "Lần đầu làm chưa quen là bình thường. Xem lại các câu sai rồi bấm Làm lại đề, điểm sẽ lên ngay thôi!";
}

// Chấm ngay trên máy học sinh: trắc nghiệm so đáp án, code chạy bộ test. Câu tự luận để quản trị chấm.
async function gradeWith(key, answers) {
  const full = parseQuiz(showKey(key));
  if (!full) return null;
  const auto = {};
  for (const q of full.questions.filter((x) => x.tests?.length || (x.type === "task" && x.steps?.length))) {
    const r = await runTests(q, answers[q.id], runPython);
    auto[q.id] = { passed: r.passed, total: r.total, details: r.details.map((d) => ({ ok: d.ok, reasons: d.reasons, out: String(d.out || "").slice(0, 300), error: d.error || null, input: d.input || [] })) };
  }
  const sc = scoreSubmission(full, { answers, grade: { auto } });
  // Tóm tắt theo phần để viết nhận xét / phiếu đánh giá.
  const part = (f) => { const qs = full.questions.filter(f); return { got: qs.reduce((t, q) => t + (sc.per[q.id] || 0), 0), max: qs.reduce((t, q) => t + pointsOf(q), 0), n: qs.length, right: qs.filter((q) => (sc.per[q.id] || 0) >= pointsOf(q)).length }; };
  const pendingMax = full.questions.filter((q) => sc.per[q.id] === null).reduce((t, q) => t + pointsOf(q), 0);
  return { ...sc, auto, summary: { choice: part((q) => q.type === "choice"), practice: part((q) => q.type !== "choice"), pendingMax } };
}

async function gradeTrial(key, answers, examId) {
  const sc = await gradeWith(key, answers);
  if (!sc) return null;
  // Câu tự luận không có đáp án để "chờ chấm"; so sánh với các bạn khác theo phần đã chấm được.
  const graded = sc.max - (sc.summary?.pendingMax || 0);
  const pct = graded ? sc.total / graded : 0;
  const stats = await api.getTrialStats(examId);
  sc.note = noteFor(pct, stats);
  api.addTrialStat(examId, Math.round(pct * 10));
  return sc;
}

function useTimer(key, minutes, started, fixedEnd) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (!started || !minutes) return;
    // Bài kiểm tra của lớp: cả lớp hết giờ cùng lúc (tính từ lúc giáo viên bấm Bắt đầu).
    let end = fixedEnd || Number(sessionStorage.getItem(key));
    if (!end) { end = Date.now() + minutes * 60000; sessionStorage.setItem(key, String(end)); }
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick(); const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [key, minutes, started, fixedEnd]);
  return left;
}

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function ExamPage() {
  const params = useParams();
  const { examId, trialId } = params;
  const nav = useNavigate();
  const { data, loading } = useAsync(async () => {
    if (trialId) {
      // Học thử: đề công khai, không gắn với lớp nào.
      const [paper, all] = await Promise.all([api.getTrialPaper(trialId), api.listTrialPapers()]);
      // Các mức Dễ / Vừa / Khó của cùng môn, cùng khoá để học sinh chọn trước khi làm.
      const siblings = (all || []).filter((p) => paper && p.group === paper.group);
      return { cls: { id: "hoc-thu", code: "Học thử", group: paper?.group }, paper, cp: "trial", siblings };
    }
    if (examId) {
      // Thử đề từ ngân hàng đề (chỉ tài khoản quản trị).
      const exam = await api.getExam(examId);
      return { cls: { id: "thu-de", code: "Thử đề" }, paper: exam && { ...exam, content: stripAnswers(exam.content), key: hideKey(exam.content || ""), levels: exam.levels || null }, cp: exam?.checkpoint || "s5" };
    }
    const [cls, live] = await Promise.all([api.getPublicClass(params.id), api.getPaper(params.id, params.cp)]);
    // Đã nộp bài: đề hết giờ mở vẫn xem lại được kết quả và đáp án từ bản lưu trên máy.
    let paper = live;
    if (!paper && localStorage.getItem(`lm-ans:${params.id}:${params.cp}:done`)) { try { paper = JSON.parse(localStorage.getItem(`lm-paper:${params.id}:${params.cp}`)); } catch { paper = null; } }
    return { cls: cls || (paper ? { id: params.id, code: paper.classCode || "Lớp", group: paper.group } : null), paper, cp: params.cp };
  }, [examId, trialId, params.id, params.cp]);
  const id = trialId ? `trial-${trialId}` : examId ? `thu-${examId}` : params.id;
  const cp = trialId ? "trial" : data?.cp || params.cp || "s5";
  // Đề theo nhóm (môn robot, buổi 14): mã dạng s14-<nhóm>, vẫn tính là buổi 14.
  const baseCp = String(cp).split("-")[0];
  const meta = checkpointOf(baseCp);
  const full = useMemo(() => (data?.paper?.key ? parseQuiz(showKey(data.paper.key)) : null), [data?.paper?.key]);
  const back = trialId ? "/hoc-thu" : examId ? "/admin/de" : `/lop/${id}`;
  const startKey = `lm-start:${id}:${cp}`;
  // Đã bắt đầu (tải lại trang giữa chừng) hoặc đã nộp thì vào thẳng bài làm / kết quả.
  const [started, setStarted] = useState(() => !!sessionStorage.getItem(startKey) || !!localStorage.getItem(`lm-ans:${id}:${cp}:done`));
  const [size, setSize] = useState(1);
  const [student, setStudent] = useState(() => { try { return JSON.parse(localStorage.getItem(`lm-ans:${trialId ? `trial-${trialId}` : params.id}:${trialId ? "trial" : params.cp}`) || "{}").__name || ""; } catch { return ""; } });
  // Mã học sinh trong danh sách lớp (hai em trùng tên vẫn có mã riêng); máy chưa lưu mã thì lấy theo tên.
  const studentKey = student ? localStorage.getItem(`lm-me:${params.id}`) || nameKey(student) : "";
  const [focus, setFocus] = useState(false);
  const [finished, setFinished] = useState(false);
  const [askSubmit, setAskSubmit] = useState(false);
  const submitRef = useRef(null);
  // Bài kiểm tra của lớp: học sinh vào phòng chờ, giáo viên bấm Bắt đầu ở trang quản trị thì mới mở đề.
  const isClass = !trialId && !examId;
  const [room, setRoom] = useState(null);
  const [lobby, setLobby] = useState([]);
  const [livePaper, setLivePaper] = useState(null);
  const waitKey = `lm-wait:${id}:${cp}`;
  const [waiting, setWaiting] = useState(() => !!sessionStorage.getItem(waitKey));
  const live = roomLive(room);
  useEffect(() => { if (!isClass || !params.id) return; return api.watchRoom(params.id, cp, setRoom); }, [isClass, params.id, cp]);
  useEffect(() => { if (!isClass || !params.id || !waiting || live) return; return api.watchLobby(params.id, cp, setLobby); }, [isClass, params.id, cp, waiting, live]);
  useEffect(() => {
    if (!isClass || !live || data?.paper || livePaper) return;
    let on = true; api.getPaper(params.id, cp).then((p) => { if (on && p) { setLivePaper(p); try { navigator.vibrate?.(200); } catch { /* không hỗ trợ */ } } });
    return () => { on = false; };
  }, [isClass, live, data?.paper, livePaper, params.id, cp]);
  const curPaper = data?.paper || livePaper;
  const fixedEnd = isClass && room?.startedAt && curPaper?.durationMin ? room.startedAt + curPaper.durationMin * 60000 : null;
  const left = useTimer(`lm-end:${id}:${cp}`, curPaper?.durationMin, started && !finished, fixedEnd);

  useEffect(() => { if (curPaper && !examId) track(trialId ? "open_trial" : "open_paper", trialId || id, cp); }, [curPaper, id, cp, examId, trialId]);
  // Số lần rời trang chỉ gửi kèm bài nộp (xem ở Quản trị → Bài nộp & điểm).
  const guard = useExamGuard(`lm-leave:${id}:${cp}`, started && !!curPaper && !finished);
  useEffect(() => { if (finished && document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); }, [finished]);
  useEffect(() => {
    const on = () => setFocus(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  const { cls } = data || {};
  // Giờ mở phòng của bài này; tới giờ thì trang tự chuyển sang phòng chờ.
  const team = cp.includes("-") ? (cls?.teams || []).find((t) => `s14-${t.id}` === cp) : null;
  const a = team ? teamAssignment(cls, team) : cls?.assignments?.[baseCp];
  useWake([a?.openAt, a?.closeAt]);

  if (loading) return <div className="py-24"><Spinner label="Đang mở đề..." /></div>;
  const paper = curPaper;
  if (!cls || !meta) return <NotFound />;
  if (!paper && !isClass) return <NotFound />;
  if (!paper) {
    // Chưa bắt đầu: phòng chờ mở trong giờ học của buổi kiểm tra (theo lịch Salary Tracker).
    if (!isOpenNow(a) && !live) return (
      <div className="mx-auto grid max-w-lg place-items-center px-5 py-20 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-cream text-ink-soft"><Lock size={26} /></div>
        <h1 className="mt-6 font-display text-3xl font-extrabold">Đề {meta.label.toLowerCase()} đang khoá</h1>
        <p className="mt-2 text-ink-soft">{a?.openAt && a.openAt > Date.now() ? `Phòng làm bài mở lúc ${fmtTime(a.openAt)}. ` : "Phòng làm bài mở trong giờ học của buổi kiểm tra. "}Trong lúc chờ, hãy xem lại sách bài học và làm lại bài cũ.</p>
        <Link to={back} className="btn btn-primary mt-6"><ArrowLeft size={18} /> Về trang lớp {cls.code}</Link>
      </div>
    );
    return <Lobby cls={cls} meta={meta} info={a?.info || {}} back={back} classId={params.id} baseCp={baseCp} student={student} setStudent={setStudent}
      waiting={waiting} lobby={lobby} live={live} me={studentKey}
      onJoin={async () => { await api.joinLobby(params.id, cp, studentKey, student); sessionStorage.setItem(waitKey, "1"); try { const k = `lm-ans:${id}:${cp}`; localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || "{}"), __name: student })); } catch { /* ẩn danh */ } setWaiting(true); }}
      onLeave={() => { sessionStorage.removeItem(waitKey); setWaiting(false); }} />;
  }

  const start = () => { document.documentElement.requestFullscreen?.().catch(() => {}); sessionStorage.setItem(startKey, "1"); sessionStorage.setItem(startKey + ":t", String(Date.now())); setStarted(true); };
  const toggleFocus = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  const low = left !== null && left <= 300;
  const secs = () => Math.round((Date.now() - (Number(sessionStorage.getItem(startKey + ":t")) || Date.now())) / 1000);
  const quiz = parseQuiz(paper.content);
  const nChoice = quiz ? quiz.questions.filter((q) => q.type === "choice").length : 0;
  const nOther = quiz ? quiz.questions.length - nChoice : 0;
  const info = quiz?.theory ? [
    ["Thời gian", paper.durationMin ? `${paper.durationMin} phút` : "Không giới hạn"],
    ["Phần 1 · Lý thuyết", "Đọc trước"],
    ["Phần 2 · Trắc nghiệm", `${nChoice} câu`],
    ["Phần 3 · Thực hành", `${nOther} câu`],
  ] : quiz ? [
    ["Thời gian", paper.durationMin ? `${paper.durationMin} phút` : "Không giới hạn"],
    ["Trắc nghiệm", `${nChoice} câu`],
    ["Thực hành / tự luận", `${nOther} câu`],
    quiz.total ? ["Tổng điểm", `${quiz.total} điểm`] : ["Môn", paper.group || cls.group || "—"],
  ] : [
    ["Thời gian", paper.durationMin ? `${paper.durationMin} phút` : "Không giới hạn"],
    ["Hình thức", "Thực hành"],
    ["Môn", paper.group || cls.group || "—"],
    ["Lớp", cls.code],
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 pt-6">
      <Link to={back} className="no-print inline-flex items-center gap-1.5 font-mono text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> {trialId ? "đề học thử" : examId ? "ngân hàng đề" : `lớp ${cls.code.toLowerCase()}`}</Link>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <p className="kicker">{trialId ? `Học thử · ${paper.group}` : `${meta.label} · ${cls.code}`}{paper.durationMin ? ` · ${paper.durationMin} phút` : ""}</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{paper.title}</h1>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!started ? (
          <motion.div key="pre" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="chunk mt-6 overflow-hidden">
            <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
              {info.map(([k, v]) => (
                <div key={k} className="border-line px-5 py-4 even:border-l sm:border-l sm:first:border-l-0 max-sm:[&:nth-child(n+3)]:border-t">
                  <dt className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">{k}</dt>
                  <dd className="mt-1 font-display text-lg font-bold">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-8 p-6 md:grid-cols-2">
              <div>
                <h2 className="font-display text-lg font-bold">Lưu ý khi làm bài</h2>
                <ul className="mt-3 space-y-2 text-[15px]">
                  {["Đọc hết đề một lượt rồi mới bắt tay làm.", <>Bài làm mở toàn màn hình. Không mở tab hay ứng dụng khác: <b className="text-coral">mỗi lần rời trang đều được ghi lại.</b></>, "Không dán được nội dung từ ngoài vào ô trả lời, trừ link bài thực hành.", paper.durationMin ? (isClass ? "Đồng hồ chạy từ lúc giáo viên bấm Bắt đầu, cả lớp hết giờ cùng lúc." : "Đồng hồ bắt đầu chạy khi bấm Bắt đầu làm bài.") : "Bài làm tự lưu trên máy đang dùng.", trialId ? "Làm xong bấm Nộp bài để xem điểm ngay." : "Làm xong bấm Nộp bài, bài được gửi thẳng lên hệ thống."].map((t, i) => (
                    <li key={i} className="flex gap-3"><span className="w-6 shrink-0 pt-0.5 font-mono text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span><span>{t}</span></li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="mb-3 font-display text-lg font-bold">Thông tin học sinh</h2>
                {trialId && data.siblings?.length > 0 && (
                  <div className="mb-4">
                    <p className="mb-2 text-sm font-semibold">Chọn mức đề</p>
                    <Segmented value={paper.difficulty || "medium"} onChange={(d) => { const p = data.siblings.find((x) => x.difficulty === d); if (p) nav(`/hoc-thu/${p.examId}`, { replace: true }); }}
                      options={DIFFICULTIES.map((d) => ({ id: d.id, label: d.label, color: d.color, disabled: !data.siblings.some((x) => x.difficulty === d.id), title: data.siblings.some((x) => x.difficulty === d.id) ? "" : "Chưa có đề mức này" }))} />
                  </div>
                )}
                {isClass && room?.startedAt && (
                  <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-4 flex items-center gap-3 rounded-xl border border-mint bg-mint/15 px-4 py-3">
                    <span className="relative flex h-3 w-3 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-70" /><span className="relative inline-flex h-3 w-3 rounded-full bg-mint" /></span>
                    <p className="text-sm"><b>Đã bắt đầu lúc {fmtTime(room.startedAt)}.</b> {fixedEnd ? `Cả lớp nộp bài trước ${fmtTime(fixedEnd)}.` : "Bấm bắt đầu để làm bài."}</p>
                  </motion.div>
                )}
                <StudentPicker classId={params.id || id} prevId={cls.previousId} cp={baseCp} save={!examId && !trialId} value={student} onChange={setStudent} />
                <motion.button whileTap={{ scale: 0.98 }} onClick={start} disabled={!student} className="btn btn-sun mt-5 w-full py-3 text-base">
                  <Rocket size={17} /> Bắt đầu làm bài
                </motion.button>
                {!student && <p className="mt-2 text-center text-xs text-ink-soft">Ghi hoặc chọn tên để bắt đầu.</p>}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div key="paper" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}>
            <div className="no-print sticky top-[4.5rem] z-30 mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-paper/90 p-1.5 backdrop-blur">
              {left !== null && !finished && (
                <motion.div animate={low ? { scale: [1, 1.06, 1] } : {}} transition={{ repeat: Infinity, duration: 1 }}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-base font-semibold ${left === 0 ? "bg-coral text-white" : low ? "bg-sun" : "bg-white border border-line"}`}>
                  <AlarmClock size={18} /> {left === 0 ? "Hết giờ — lưu & nộp bài nhé!" : mmss(left)}
                </motion.div>
              )}
              {finished && <Link to={back} className="btn btn-primary !px-3 !py-2"><ArrowLeft size={16} /> {trialId ? "Về danh sách đề học thử" : examId ? "Về ngân hàng đề" : `Về trang lớp ${cls.code}`}</Link>}
              <div className="chunk-sm ml-auto flex items-center">
                <button onClick={() => setSize((s) => Math.max(0.85, s - 0.1))} className="px-2.5 py-2" aria-label="Chữ nhỏ hơn"><Minus size={16} /></button>
                <span className="px-1 text-sm font-bold">Aa</span>
                <button onClick={() => setSize((s) => Math.min(1.6, s + 0.1))} className="px-2.5 py-2" aria-label="Chữ to hơn"><Plus size={16} /></button>
              </div>
              <button onClick={toggleFocus} className="btn btn-ghost !px-3 !py-2" title="Toàn màn hình">{focus ? <Shrink size={16} /> : <Expand size={16} />}</button>
              <button onClick={() => window.print()} className="btn btn-ghost !px-3 !py-2" title="In đề"><Printer size={16} /></button>
            </div>
            <article onCopy={(e) => e.preventDefault()} onCut={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()} className={`select-none [&_input]:select-text [&_textarea]:select-text ${quiz ? "mt-4" : "chunk mt-4 p-6 sm:p-9"}`} style={{ fontSize: `${size}rem` }}>
              {quiz ? <QuizSheet quiz={quiz} storeKey={`lm-ans:${id}:${cp}`} title={paper.title} classCode={cls.code} fixedName={student} leaves={guard.count}
                canRun={["Python", "Computer Science"].includes(paper.group || cls.group)}
                onFinish={() => setFinished(true)}
                gradeNow={trialId && paper.key ? async (answers) => { const sc = await gradeTrial(paper.key, answers, trialId); if (sc) saveAttempt({ name: student, examId: trialId, title: paper.title, group: paper.group || "", level: paper.level || "", difficulty: paper.difficulty || "", score: sc }); return sc; } : null}
                after={trialId ? <Link to="/hoc-thu/danh-gia" className="btn btn-ghost">Viết phiếu đánh giá</Link> : null}
                full={full} levels={paper.levels} reviewAt={!trialId && !paper.open && paper.closeAt ? paper.closeAt : null}
                complaintCtx={examId ? null : trialId ? { kind: "trial", examId: trialId, title: paper.title } : { kind: "class", classId: params.id, classCode: cls.code, subId: `${studentKey}_${baseCp}`, checkpoint: baseCp, examId: paper.examId || "", title: paper.title }}
                submitRef={submitRef}
                gradeFirst={examId && paper.key ? (answers) => gradeWith(paper.key, answers) : !examId && paper.key ? (trialId ? async (answers) => { const sc = await gradeTrial(paper.key, answers, trialId); if (sc) saveAttempt({ name: student, examId: trialId, title: paper.title, group: paper.group || "", level: paper.level || "", difficulty: paper.difficulty || "", score: sc }); return sc; } : (answers) => gradeWith(paper.key, answers)) : null}
                onSubmit={examId ? async () => { await new Promise((r) => setTimeout(r, 300)); return null; } : trialId ? (answers, sc) => api.submitTrial({ examId: trialId, title: paper.title, group: paper.group || "", name: student, answers, leaves: guard.count, durationSec: secs(), ...(sc ? { grade: { auto: sc.auto, total: sc.total, max: sc.max, pending: sc.pending, by: "auto" } } : {}) }) : async (answers, sc) => {
                  const key = studentKey;
                  const grade = sc ? { auto: sc.auto, total: sc.total, max: sc.max, pending: sc.pending, by: "auto" } : null;
                  await api.submitExam(params.id, { studentKey: key, name: student, checkpoint: baseCp, examId: paper.examId || "", answers, leaves: guard.count, durationSec: secs(), ...(grade ? { grade } : {}) });
                  try { localStorage.setItem(`lm-paper:${params.id}:${params.cp}`, JSON.stringify({ ...paper, classCode: cls.code })); } catch { /* đầy */ }
                  if (sc?.max) api.setStudentScore(params.id, key, baseCp, Math.round((sc.total / sc.max) * 100) / 10);
                }} /> : <Markdown>{paper.content}</Markdown>}
              {paper.attachmentUrl && (
                <a href={paper.attachmentUrl} target="_blank" rel="noreferrer" className="btn btn-mint no-print mt-6"><FileDown size={18} /> Tải file đính kèm</a>
              )}
            </article>
            <p className="no-print mt-4 text-center font-mono text-xs text-ink-soft">// làm từng phần nhỏ, chạy thử thường xuyên</p>
          </motion.div>
        )}
      </AnimatePresence>
      <Modal open={started && !finished && guard.away && !askSubmit} dismissable={false} kicker={`Đã rời trang làm bài · lần ${guard.count}`} title="Quay lại bài làm"
        actions={<><button onClick={() => setAskSubmit(true)} className="btn btn-ghost flex-1"><Send size={15} /> Nộp bài</button><button onClick={guard.back} className="btn btn-primary flex-1">Tiếp tục làm bài</button></>}>
        <p>Chuyển tab, mở ứng dụng khác hay thoát toàn màn hình: <b className="text-coral">mỗi lần rời trang đều được ghi lại.</b></p>
      </Modal>
      <Modal open={started && !finished && askSubmit} dismissable={false} kicker="Xác nhận" title="Chắc chắn nộp bài?"
        actions={<><button onClick={() => setAskSubmit(false)} className="btn btn-ghost flex-1">Quay lại</button><button onClick={() => { setAskSubmit(false); guard.close(); submitRef.current?.(); }} className="btn btn-sun flex-1"><Send size={15} /> Nộp bài</button></>}>
        <p>Nộp xong sẽ không sửa được bài làm nữa. Nếu còn muốn làm tiếp, chọn <b>Quay lại</b>.</p>
      </Modal>
    </div>
  );
}
