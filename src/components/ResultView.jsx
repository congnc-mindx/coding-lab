import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpenCheck, Check, Clock, Compass, Flag, Lightbulb, Target, Trophy, X } from "lucide-react";
import Markdown from "./Markdown";
import CodeIDE from "./CodeIDE";
import WebIDE from "./WebIDE";
import TaskSteps from "./TaskSteps";
import { Modal } from "./ui";
import { toast } from "./Toaster";
import { buildReport } from "../lib/report";
import { api } from "../lib/store";

const LETTERS = "ABCDEFGH";
const fmt = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/\.?0+$/, ""));
const blank = (v) => v === undefined || v === null || String(v).trim() === "";

function Status({ got, max }) {
  if (got === null || got === undefined) return <span className="rounded-md bg-sun/25 px-2 py-0.5 font-mono text-xs font-semibold">chờ chấm</span>;
  const full = got >= max; const zero = !got;
  return <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${full ? "bg-mint/20 text-[#167a5c]" : zero ? "bg-coral/15 text-coral" : "bg-sun/25"}`}>{fmt(got)}/{fmt(max)}</span>;
}

// Phần đáp án & hướng dẫn giải của một câu, kèm nút khiếu nại.
function ReviewItem({ r, answer, complaint, onComplain, canRun, auto }) {
  const { q } = r;
  const right = q.options?.findIndex((o) => o.correct);
  const det = auto?.details || [];
  const firstErr = det.find((d) => d.error)?.error;
  const ok = r.got !== null && r.got !== undefined && r.got >= r.max;
  return (
    <section id={`rv-${q.id}`} className="chunk scroll-mt-28 overflow-hidden">
      <div className={`flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5 ${ok ? "bg-mint/5" : r.got === null || r.got === undefined ? "bg-sun/5" : "bg-coral/5"}`}>
        <span className="font-display text-lg font-bold">Câu {q.no}</span>
        <Status got={r.got} max={r.max} />
        <span className="ml-auto font-mono text-[11px] uppercase tracking-wide text-ink-soft">{r.skill}</span>
      </div>
      <div className="p-4 sm:p-5">
        <div className="text-[15px]"><Markdown>{q.prompt}</Markdown></div>
        <p className={`mt-2 text-sm font-semibold ${ok ? "text-[#167a5c]" : "text-ink-soft"}`}>{r.note}</p>

        {q.type === "choice" && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {q.options.map((o, i) => {
              const mine = answer === i; const correct = i === right;
              return (
                <div key={i} className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${correct ? "border-mint bg-mint/10" : mine ? "border-coral bg-coral/10" : "border-line"}`}>
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md font-mono text-sm font-semibold ${correct ? "bg-mint text-white" : mine ? "bg-coral text-white" : "bg-cream"}`}>{correct ? <Check size={15} /> : mine ? <X size={15} /> : LETTERS[i]}</span>
                  <span className="min-w-0 flex-1 text-sm [&_p]:!m-0"><Markdown>{o.text}</Markdown></span>
                  {mine && <span className="shrink-0 font-mono text-[10px] uppercase text-ink-soft">bạn chọn</span>}
                </div>
              );
            })}
          </div>
        )}
        {q.type === "choice" && q.solution && <Explain>{q.solution}</Explain>}

        {q.type === "code" && (
          <div className="mt-4 space-y-3">
            <CodeIDE canRun={canRun}
              tabs={[
                { id: "mine", label: "Code của bạn", file: "bai_lam.py", code: blank(answer) ? "" : String(answer), error: firstErr, state: ok ? "ok" : "bad" },
                ...(q.solution ? [{ id: "sol", label: "Code mẫu", file: "code_mau.py", code: q.solution, state: "sample" }] : []),
              ]}
              cases={(q.tests || []).map((t, i) => ({ input: t.input || [], expect: [...(t.exact || []), ...(t.out || [])], label: `thử ${i + 1}${t.input?.length ? `: nhập ${t.input.join(", ")}` : ""}`, ok: det[i] ? det[i].ok : undefined })).filter((c) => c.input.length || c.expect.length)} />
          </div>
        )}

        {q.type === "web" && (
          <div className="mt-4">
            <WebIDE steps={q.steps} tests={q.tests} base={q.base}
              tabs={[{ id: "mine", label: "Bài của bạn", code: blank(answer) ? "" : String(answer) }, ...(q.solution ? [{ id: "sol", label: "Bài mẫu", code: q.solution }] : [])]} />
          </div>
        )}
        {q.type === "task" && <div className="mt-4"><TaskSteps steps={q.steps} value={answer} /></div>}
        {(q.type === "web" || q.type === "task") && q.solution && !/^\s*</.test(q.solution) && <Explain>{q.solution}</Explain>}

        {q.type === "text" && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line p-3">
              <p className="mb-1 font-mono text-[11px] uppercase tracking-wide text-ink-soft">Bạn trả lời</p>
              {blank(answer) ? <p className="text-sm text-ink-soft">Chưa làm</p> : /^https?:\/\//.test(String(answer).trim()) ? <a href={String(answer).trim()} target="_blank" rel="noreferrer" className="break-all text-sm font-semibold underline">{answer}</a> : <p className="whitespace-pre-wrap text-sm">{answer}</p>}
            </div>
            <div className="rounded-lg border border-mint/50 bg-mint/5 p-3">
              <p className="mb-1 font-mono text-[11px] uppercase tracking-wide text-[#167a5c]">Đáp án</p>
              {(q.tests || [])[0] && ((q.tests[0].exact[0] || q.tests[0].out[0]) ? <p className="text-sm font-semibold">{q.tests[0].exact[0] || q.tests[0].out[0]}</p> : null)}
              {!q.tests?.length && !q.solution && <p className="text-sm text-ink-soft">Giáo viên sẽ chấm và nhận xét câu này.</p>}
            </div>
          </div>
        )}
        {q.type === "text" && q.solution && <Explain>{q.solution}</Explain>}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {complaint ? (
            <span className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${complaint.status === "accepted" ? "bg-mint/20 text-[#167a5c]" : complaint.status === "rejected" ? "bg-cream text-ink-soft" : "bg-sun/25"}`}>
              {complaint.status === "accepted" ? <Check size={13} /> : complaint.status === "rejected" ? <X size={13} /> : <Clock size={13} />}
              {complaint.status === "accepted" ? `Khiếu nại được chấp nhận${typeof complaint.score === "number" ? ` · ${fmt(complaint.score)}/${fmt(r.max)} điểm` : ""}` : complaint.status === "rejected" ? "Khiếu nại chưa được chấp nhận" : "Đã gửi khiếu nại, đang chờ giáo viên"}
              {complaint.reply ? ` · ${complaint.reply}` : ""}
            </span>
          ) : onComplain && !blank(answer) && r.got !== null && r.got !== undefined && r.got < r.max ? (
            <button type="button" onClick={() => onComplain(r)} className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-coral"><Flag size={13} /> Khiếu nại câu này</button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Explain({ children }) {
  return (
    <div className="mt-3 rounded-lg bg-paper p-3 text-sm">
      <p className="mb-1 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wide text-ink-soft"><Lightbulb size={13} /> Hướng dẫn giải</p>
      <Markdown>{children}</Markdown>
    </div>
  );
}

// Trang xem đáp án: thay cho trang kết quả (không tải lại trang), nút Quay lại / nút back của trình duyệt đều về kết quả.
function ReviewPage({ report, answers, auto, status, onComplain, canRun, onBack }) {
  return (
    <motion.div initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
      <div className="rounded-xl border border-line bg-white p-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} className="btn btn-ghost !px-3 !py-2 text-sm"><ArrowLeft size={15} /> Kết quả</button>
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">Đáp án & hướng dẫn giải</h2>
        </div>
        <div className="mt-2.5 flex gap-1.5 overflow-x-auto scrollbar-none">
          {report.per.map((r) => {
            const ok = r.got !== null && r.got !== undefined && r.got >= r.max; const wait = r.got === null || r.got === undefined;
            return (
              <button key={r.q.id} type="button" onClick={() => document.getElementById(`rv-${r.q.id}`)?.scrollIntoView({ behavior: "smooth" })}
                className={`grid h-8 min-w-8 shrink-0 place-items-center rounded-md px-1.5 font-mono text-xs font-semibold text-white ${ok ? "bg-mint" : wait ? "bg-sun !text-ink" : "bg-coral"}`}>{r.q.no}</button>
            );
          })}
        </div>
      </div>
      {report.per.map((r) => <ReviewItem key={r.q.id} r={r} answer={answers?.[r.q.id]} auto={auto?.[r.q.id]} complaint={status[r.q.id]} onComplain={onComplain} canRun={canRun} />)}
      <div className="flex justify-center pb-4"><button type="button" onClick={onBack} className="btn btn-primary"><ArrowLeft size={16} /> Về trang kết quả</button></div>
    </motion.div>
  );
}

// Đánh giá nhanh ở góc phải: mức xếp loại + số câu đúng, điểm từng phần.
function QuickSummary({ report, className = "" }) {
  const per = report.per;
  const part = (f) => { const l = per.filter(f); const max = l.reduce((t, r) => t + r.max, 0); const got = l.reduce((t, r) => t + (r.got || 0), 0); const wait = l.some((r) => r.got === null || r.got === undefined); return l.length ? { got, max, wait } : null; };
  const rows = [
    ["Câu đúng", `${per.filter((r) => r.got >= r.max && r.max > 0).length}/${per.length}`],
    ...[["Trắc nghiệm", part((r) => r.q.type === "choice")], ["Thực hành", part((r) => r.q.type !== "choice")]].filter(([, v]) => v).map(([k, v]) => [k, `${fmt(v.got)}/${fmt(v.max)}${v.wait ? " · chờ chấm" : ""}`]),
  ];
  const tone = report.pct >= 0.85 ? "bg-mint text-white" : report.pct >= 0.65 ? "bg-[#2F7DE1] text-white" : report.pct >= 0.4 ? "bg-sun text-ink" : "bg-coral text-white";
  return (
    <div className={`rounded-xl border border-line bg-paper p-4 ${className}`}>
      <p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">Đánh giá nhanh</p>
      <p className={`mt-1.5 inline-block rounded-md px-2.5 py-1 text-sm font-bold ${tone}`}>{report.level.name}</p>
      <dl className="mt-3 space-y-1.5 text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-ink-soft">{k}</dt><dd className="font-mono font-semibold">{v}</dd></div>)}
      </dl>
    </div>
  );
}

const TIP_STYLE = {
  good: { icon: Trophy, ring: "bg-mint/15 text-[#167a5c]" },
  fix: { icon: Target, ring: "bg-coral/15 text-coral" },
  next: { icon: Compass, ring: "bg-[#2F7DE1]/15 text-[#2F7DE1]" },
};

/**
 * Kết quả sau khi nộp: điểm, đánh giá theo nhóm năng lực, lời nhắn phụ huynh, đáp án & hướng dẫn giải, khiếu nại.
 * full: đề có đáp án; answers: bài làm; score: kết quả chấm; reviewAt: thời điểm được xem đáp án (bài lớp: hết buổi kiểm tra).
 */
export default function ResultView({ full, answers, score, levels, name, title, at, reviewAt, canRun, complaintCtx, storeKey, headline, note, actions }) {
  const report = useMemo(() => buildReport(full, answers, score, levels, { name, title }), [full, answers, score, levels, name, title]);
  const [view, setView] = useState("result");
  useEffect(() => {
    const onPop = () => setView((v) => (v === "review" ? "result" : v));
    window.addEventListener("popstate", onPop); return () => window.removeEventListener("popstate", onPop);
  }, []);
  const openReview = () => { window.history.pushState({ lmReview: 1 }, ""); setView("review"); window.scrollTo({ top: 0 }); };
  const closeReview = () => { if (window.history.state?.lmReview) window.history.back(); else setView("result"); window.scrollTo({ top: 0 }); };
  const [ask, setAsk] = useState(null);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const cKey = `${storeKey}:complaints`;
  const [ids, setIds] = useState(() => { try { return JSON.parse(localStorage.getItem(cKey)) || {}; } catch { return {}; } });
  const [status, setStatus] = useState({});
  useEffect(() => {
    const stops = Object.entries(ids).map(([qid, id]) => api.watchComplaint(id, (c) => c && setStatus((s) => ({ ...s, [qid]: c })), () => {}));
    return () => stops.forEach((f) => f());
  }, [ids]);
  const released = !reviewAt || Date.now() >= reviewAt;
  const pct = report.pct;

  const send = async () => {
    if (reason.trim().length < 5) return toast.err("Ghi rõ lý do khiếu nại nhé");
    setSending(true);
    try {
      const r = ask; const a = answers?.[r.q.id];
      const id = await api.addComplaint({ ...complaintCtx, qid: r.q.id, qno: r.q.no, name, reason: reason.trim().slice(0, 500), answer: String(a ?? "").slice(0, 3000), got: r.got ?? 0, max: r.max });
      const next = { ...ids, [r.q.id]: id }; setIds(next); localStorage.setItem(cKey, JSON.stringify(next));
      setStatus((s) => ({ ...s, [r.q.id]: { status: "open" } }));
      toast.ok("Đã gửi khiếu nại"); setAsk(null); setReason("");
    } catch { toast.err("Chưa gửi được, thử lại sau"); }
    setSending(false);
  };
  const modal = (
      <Modal open={!!ask} onClose={() => setAsk(null)} kicker={ask ? `Câu ${ask.q.no} · ${fmt(ask.got || 0)}/${fmt(ask.max)} điểm` : ""} title="Khiếu nại chấm điểm" width="max-w-md"
        actions={<><button onClick={() => setAsk(null)} className="btn btn-ghost">Huỷ</button><button onClick={send} disabled={sending} className="btn btn-primary">{sending ? "Đang gửi..." : "Gửi khiếu nại"}</button></>}>
        <p className="text-sm text-ink-soft">Ghi rõ vì sao bạn nghĩ câu này đúng (ví dụ: code chạy đúng với dữ liệu nào). Giáo viên sẽ xem lại.</p>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={500} className="field mt-3" placeholder="Lý do khiếu nại…" />
      </Modal>
  );

  if (view === "review" && released) return (
    <>
      <ReviewPage report={report} answers={answers} auto={score.auto} status={status} onComplain={complaintCtx ? setAsk : null} canRun={canRun} onBack={closeReview} />
      {modal}
    </>
  );

  return (
    <div className="space-y-4">
      <div className="chunk overflow-hidden">
        <div className="grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8 lg:grid-cols-[auto_1fr_260px]">
          <div className="text-center sm:text-left">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Điểm của bạn</p>
            <p className="mt-1 font-display text-6xl font-extrabold leading-none">{fmt(score.total)}<span className="text-2xl text-ink-soft">/{fmt(score.max)}</span></p>
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold">{headline || (pct >= 0.8 ? "Rất tốt!" : pct >= 0.5 ? "Làm tốt lắm!" : "Cố lên, bạn làm được mà!")}</h2>
            <p className="mt-1 text-ink-soft">{name} · {new Date(at).toLocaleString("vi-VN")}</p>
            {note && <p className="mt-2 font-medium">{note}</p>}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream"><motion.div initial={{ width: 0 }} animate={{ width: `${Math.round(pct * 100)}%` }} transition={{ duration: 0.8 }} className="h-full rounded-full bg-mint" /></div>
          </div>
          <QuickSummary report={report} className="sm:col-span-2 lg:col-span-1" />
        </div>

        {/* Đánh giá theo nhóm năng lực */}
        <div className="border-t border-line p-6 sm:p-8">
          <h3 className="font-display text-lg font-bold">Theo nhóm kỹ năng</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {report.groups.map((g) => (
              <div key={g.name}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{g.name}</span><span className="font-mono text-ink-soft">{g.pct === null ? "chờ chấm" : `${fmt(g.got)}/${fmt(g.max - g.pending)}`}</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream"><div className={`h-full rounded-full ${g.pct >= 0.7 ? "bg-mint" : g.pct >= 0.4 ? "bg-sun" : "bg-coral"}`} style={{ width: `${Math.round((g.pct || 0) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </div>

        {/* Lời khuyên cho học sinh */}
        <div className="border-t border-line p-6 sm:p-8">
          <h3 className="font-display text-lg font-bold">Lời khuyên cho bạn</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {report.tips.map((t, i) => {
              const st = TIP_STYLE[t.kind]; const Icon = st.icon;
              return (
                <motion.div key={t.kind} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }} className="rounded-xl border border-line bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${st.ring}`}><Icon size={16} /></span>
                    <p className="font-display text-base font-bold">{t.title}</p>
                  </div>
                  <p title={t.text} className="mt-2.5 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-ink-soft">{t.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Từng câu */}
        <div className="border-t border-line">
          {report.per.map((r) => (
            <div key={r.q.id} className="flex items-start gap-3 border-b border-line px-6 py-2.5 last:border-0 sm:px-8">
              <span className="w-14 shrink-0 font-mono text-xs text-ink-soft">Câu {r.q.no}</span>
              <span className="min-w-0 flex-1 text-sm">{r.note}</span>
              <Status got={r.got} max={r.max} />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line p-5">
          {released
            ? <button onClick={openReview} className="btn btn-primary"><BookOpenCheck size={16} /> Xem đáp án & hướng dẫn giải <ArrowRight size={15} /></button>
            : <p className="flex items-center gap-1.5 text-sm text-ink-soft"><Clock size={15} /> Đáp án hiện sau khi kết thúc buổi kiểm tra ({new Date(reviewAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}).</p>}
          {actions}
        </div>
      </div>

      {modal}
    </div>
  );
}
