import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import confetti from "canvas-confetti";
import { AlarmClock, ArrowLeft, Expand, FileDown, Lock, Minus, Plus, Printer, Rocket, Shrink } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api, track } from "../../lib/store";
import { checkpointOf } from "../../lib/constants";
import Markdown from "../../components/Markdown";
import QuizSheet from "../../components/QuizSheet";
import { parseQuiz } from "../../lib/quiz";
import Spinner from "../../components/Spinner";
import NotFound from "./NotFound";

const burst = () => {
  const colors = ["#6C4CF1", "#FFC83D", "#2BD9A6", "#FF6B9A", "#3DB4FF"];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors });
  setTimeout(() => confetti({ particleCount: 50, angle: 60, spread: 60, origin: { x: 0 }, colors }), 180);
  setTimeout(() => confetti({ particleCount: 50, angle: 120, spread: 60, origin: { x: 1 }, colors }), 300);
};

function useTimer(key, minutes, started) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (!started || !minutes) return;
    let end = Number(sessionStorage.getItem(key));
    if (!end) { end = Date.now() + minutes * 60000; sessionStorage.setItem(key, String(end)); }
    const tick = () => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)));
    tick(); const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [key, minutes, started]);
  return left;
}

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function ExamPage() {
  const { id, cp } = useParams();
  const meta = checkpointOf(cp);
  const { data, loading } = useAsync(async () => {
    const [cls, paper] = await Promise.all([api.getPublicClass(id), api.getPaper(id, cp)]);
    return { cls, paper };
  }, [id, cp]);
  const startKey = `lm-start:${id}:${cp}`;
  const [started, setStarted] = useState(() => !!sessionStorage.getItem(startKey));
  const [size, setSize] = useState(1);
  const [focus, setFocus] = useState(false);
  const left = useTimer(`lm-end:${id}:${cp}`, data?.paper?.durationMin, started);

  useEffect(() => { if (data?.paper) track("open_paper", id, cp); }, [data?.paper, id, cp]);
  useEffect(() => { if (left === 0) confetti({ particleCount: 40, spread: 100, origin: { y: 0.2 } }); }, [left]);
  useEffect(() => {
    const on = () => setFocus(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  if (loading) return <div className="py-24"><Spinner label="Đang mở đề..." /></div>;
  const { cls, paper } = data || {};
  if (!cls || !meta) return <NotFound />;
  if (!paper) return (
    <div className="mx-auto grid max-w-lg place-items-center px-5 py-20 text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -10, 10, 0] }} transition={{ type: "spring" }} className="grid h-24 w-24 place-items-center rounded-3xl border-2 border-ink bg-sun shadow-chunk"><Lock size={40} /></motion.div>
      <h1 className="mt-6 font-display text-4xl font-extrabold">Đề {meta.label} đang khoá</h1>
      <p className="mt-2 text-ink-soft">Đề sẽ mở vào đúng buổi kiểm tra. Trong lúc chờ, ôn lại slide và làm lại bài cũ nhé!</p>
      <Link to={`/lop/${id}`} className="btn btn-primary mt-6"><ArrowLeft size={18} /> Về trang lớp {cls.code}</Link>
    </div>
  );

  const start = () => { sessionStorage.setItem(startKey, "1"); setStarted(true); burst(); };
  const toggleFocus = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
  const low = left !== null && left <= 300;
  const quiz = parseQuiz(paper.content);

  return (
    <div className="mx-auto max-w-4xl px-5 pt-6">
      <Link to={`/lop/${id}`} className="no-print inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-ink-soft hover:bg-white"><ArrowLeft size={16} /> Lớp {cls.code}</Link>
      <div className="mt-2 flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <span className="rounded-full border-2 border-ink bg-violet px-3 py-0.5 text-sm font-bold text-white">{meta.label} · {cls.code}</span>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{paper.title}</h1>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!started ? (
          <motion.div key="pre" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="chunk mt-6 p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold">Trước khi bắt đầu 💪</h2>
            <ul className="mt-3 space-y-2">
              {["Đọc hết đề một lượt rồi mới bắt tay làm.", "Tự làm bằng sức mình — sai thì sửa, không sao cả!", "Lưu bài thường xuyên để không mất code.", quiz ? `Đề có ${quiz.questions.length} câu, tổng ${quiz.total} điểm. Bài làm tự lưu, xong thì bấm Lưu bài làm.` : paper.durationMin ? `Thời gian làm bài: ${paper.durationMin} phút, đồng hồ chạy khi bấm Bắt đầu.` : "Làm xong thì nộp theo hướng dẫn trong đề."].map((t, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 border-ink bg-mint font-display font-bold">{i + 1}</span><span className="pt-0.5">{t}</span>
                </motion.li>
              ))}
            </ul>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={start} className="btn btn-sun mt-6 !px-6 !py-3.5 font-display text-xl">
              <Rocket /> Bắt đầu làm bài
            </motion.button>
          </motion.div>
        ) : (
          <motion.div key="paper" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 160, damping: 20 }}>
            <div className="no-print sticky top-20 z-30 mt-5 flex flex-wrap items-center gap-2">
              {left !== null && (
                <motion.div animate={low ? { scale: [1, 1.06, 1] } : {}} transition={{ repeat: Infinity, duration: 1 }}
                  className={`chunk-sm flex items-center gap-2 px-3 py-2 font-mono text-lg font-bold ${left === 0 ? "bg-coral text-white" : low ? "bg-sun" : "bg-white"}`}>
                  <AlarmClock size={18} /> {left === 0 ? "Hết giờ — lưu & nộp bài nhé!" : mmss(left)}
                </motion.div>
              )}
              <div className="chunk-sm ml-auto flex items-center">
                <button onClick={() => setSize((s) => Math.max(0.85, s - 0.1))} className="px-2.5 py-2" aria-label="Chữ nhỏ hơn"><Minus size={16} /></button>
                <span className="px-1 text-sm font-bold">Aa</span>
                <button onClick={() => setSize((s) => Math.min(1.6, s + 0.1))} className="px-2.5 py-2" aria-label="Chữ to hơn"><Plus size={16} /></button>
              </div>
              <button onClick={toggleFocus} className="btn btn-ghost !px-3 !py-2" title="Toàn màn hình">{focus ? <Shrink size={16} /> : <Expand size={16} />}</button>
              <button onClick={() => window.print()} className="btn btn-ghost !px-3 !py-2" title="In đề"><Printer size={16} /></button>
            </div>
            <article className={quiz ? "mt-4" : "chunk mt-4 p-6 sm:p-9"} style={{ fontSize: `${size}rem` }}>
              {quiz ? <QuizSheet quiz={quiz} storeKey={`lm-ans:${id}:${cp}`} title={paper.title} classCode={cls.code} /> : <Markdown>{paper.content}</Markdown>}
              {paper.attachmentUrl && (
                <a href={paper.attachmentUrl} target="_blank" rel="noreferrer" className="btn btn-mint no-print mt-6"><FileDown size={18} /> Tải file đính kèm</a>
              )}
            </article>
            <p className="no-print mt-4 text-center text-sm text-ink-soft">Cố lên! Làm từng phần nhỏ, chạy thử thường xuyên là sẽ xong thôi 🚀</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
