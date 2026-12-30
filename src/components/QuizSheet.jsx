import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Download, Loader2, Play, Send } from "lucide-react";
import Markdown from "./Markdown";
import { toast } from "./Toaster";
import { Modal } from "./ui";
import CodeIDE from "./CodeIDE";
import WebIDE from "./WebIDE";
import TaskSteps from "./TaskSteps";
import { readTicks } from "../lib/webcheck";
import ResultView from "./ResultView";
import { pointsOf } from "../lib/grading";

const fmtN = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/\.?0+$/, ""));

const LETTERS = "ABCDEFGH";
const TYPE_LABEL = { choice: "Trắc nghiệm", code: "Viết code", web: "Làm trang web", task: "Thực hành" };
// Không cho dán nội dung từ ngoài (ví dụ code chép từ ChatGPT) vào ô trả lời.
const blockPaste = (e) => { e.preventDefault(); toast.err("Không dán được vào ô trả lời, hãy tự gõ"); };
// Ô trả lời chữ: chỉ cho dán đúng một link (nộp bài thực hành), chữ khác vẫn phải tự gõ.
const pasteLinkOnly = (e) => {
  if (/^https?:\/\/\S{4,500}$/i.test((e.clipboardData?.getData("text") || "").trim())) return;
  e.preventDefault(); toast.err("Ô này chỉ dán được link, nội dung khác hãy tự gõ");
};
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const filled = (v) => String(v ?? "").trim() !== "";

// Chạy thử code Python ngay trên trang (không cần cài gì).

function Question({ q, value, onChange, canRun }) {
  const answered = filled(value);
  const label = q.type === "code" && /THỰC HÀNH/.test(q.prompt) ? "Thực hành" : `Câu ${q.no}`;
  return (
    <section id={q.id} className={`chunk scroll-mt-48 p-5 sm:p-6 ${answered ? "border-ink/30" : ""}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className={`grid h-7 min-w-7 place-items-center rounded-md px-1.5 font-mono text-sm font-semibold ${answered ? "bg-ink text-white" : "bg-cream"}`}>{answered ? <Check size={15} /> : String(q.no).padStart(2, "0")}</span>
        <span className="font-display text-lg font-bold">{label}</span>
        {q.points > 0 && <span className="font-mono text-xs text-ink-soft">{q.points}đ</span>}
        <span className="ml-auto font-mono text-[11px] uppercase tracking-wide text-ink-soft">{TYPE_LABEL[q.type] || "Tự luận"}</span>
      </div>
      <Markdown>{q.prompt.replace(/^\*\*THỰC HÀNH\*\*\s*/, "")}</Markdown>
      {q.type === "choice" && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {q.options.map((o, idx) => {
            const on = value === idx;
            return (
              <motion.button key={idx} type="button" whileTap={{ scale: 0.98 }} onClick={() => onChange(idx)} aria-pressed={on}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/50"}`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md font-mono text-sm font-semibold ${on ? "bg-white/15" : "bg-cream"}`}>{LETTERS[idx]}</span>
                <span className="prose-exam font-medium [&_code]:!bg-transparent [&_code]:!text-inherit [&_p]:!m-0"><Markdown>{o.text}</Markdown></span>
              </motion.button>
            );
          })}
        </div>
      )}
      {q.type === "code" && (
        <div className="mt-3"><CodeIDE value={value || ""} onChange={onChange} canRun={canRun} onPaste={blockPaste} /></div>
      )}
      {q.type === "web" && (
        <div className="mt-3"><WebIDE value={value} onChange={onChange} starter={q.starter} chips={q.chips} steps={q.steps} tests={q.tests} base={q.base} onPaste={blockPaste} /></div>
      )}
      {q.type === "task" && <div className="mt-3"><TaskSteps steps={q.steps} value={value} onChange={onChange} /></div>}
      {q.type === "text" && <textarea value={value || ""} onChange={(e) => onChange(e.target.value)} onPaste={pasteLinkOnly} onDrop={(e) => e.preventDefault()} rows={3} className="field mt-3" placeholder={/Đoán kết quả/.test(q.prompt) ? "Ghi đúng kết quả chương trình in ra" : "Câu trả lời"} />}
    </section>
  );
}

/**
 * Bài làm: tách Phần 1 (trắc nghiệm) và Phần 2 (thực hành) thành 2 trang, nộp trực tiếp lên hệ thống.
 * onSubmit(answers) → Promise; không truyền onSubmit (thử đề) thì không nộp.
 */
export default function QuizSheet({ quiz, storeKey, title, classCode, fixedName, leaves = 0, canRun, onSubmit, gradeNow, gradeFirst, onFinish, after, full, levels, reviewAt, complaintCtx, submitRef, demo }) {
  const [ans, setAns] = useState(() => load(storeKey));
  const [done, setDone] = useState(() => load(`${storeKey}:done`));
  const [confirm, setConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  const [grading, setGrading] = useState(false);
  // Đã nộp: báo trang làm bài dừng đồng hồ, tắt theo dõi rời trang, thoát toàn màn hình.
  useEffect(() => { if (done?.at || grading) onFinish?.(); }, [done?.at, grading]); // eslint-disable-line react-hooks/exhaustive-deps
  // Bài học thử nộp trước khi có chấm ngay: chấm lại từ bài làm đã lưu trên máy.
  useEffect(() => {
    if (!done?.at || done.score || !gradeNow) return;
    let on = true; setGrading(true);
    gradeNow(answers()).then((score) => { if (!on || !score) return; const d = { ...done, score }; setDone(d); localStorage.setItem(`${storeKey}:done`, JSON.stringify(d)); })
      .catch(() => {}).finally(() => on && setGrading(false));
    return () => { on = false; };
  }, [done?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  const name = fixedName || ans.__name || "";
  useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify({ ...ans, __name: name })); } catch { /* đầy */ } }, [ans, name, storeKey]);

  // Đề có lý thuyết (đề học thử): Lý thuyết → Trắc nghiệm → Thực hành.
  const parts = [
    ...(quiz.theory ? [{ id: "p0", name: "Lý thuyết", qs: [] }] : []),
    { id: "p1", name: "Trắc nghiệm", qs: quiz.questions.filter((q) => q.type === "choice") },
    { id: "p2", name: "Thực hành", qs: quiz.questions.filter((q) => q.type !== "choice") },
  ].filter((p) => p.qs.length || p.id === "p0").map((p, i) => ({ ...p, label: `Phần ${i + 1} · ${p.name}` }));
  const [part, setPart] = useState(parts[0].id);
  const cur = parts.find((p) => p.id === part) || parts[0];
  const top = useRef(null);
  const go = (id) => { setPart(id); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const set = (id, v) => setAns((a) => ({ ...a, [id]: v }));
  const missing = quiz.questions.filter((q) => !filled(ans[q.id]));

  const answers = () => Object.fromEntries(quiz.questions.map((q) => [q.id, ans[q.id] ?? ""]));
  const download = () => {
    const text = [`BÀI LÀM: ${title}`, `Lớp: ${classCode}`, `Họ tên: ${name}`, `Số lần rời trang: ${leaves}`, "", ...quiz.questions.map((q) => {
      const v = ans[q.id];
      if (q.type === "task") return `Câu ${q.no}:\n${q.steps.map((st, i) => `${readTicks(v, q.steps.length)[i] ? "[x]" : "[ ]"} ${st.label}`).join("\n")}`;
      return q.type === "choice" ? `Câu ${q.no}: ${v === undefined || v === "" ? "(bỏ trống)" : `${LETTERS[v]}. ${q.options[v]?.text}`}` : `Câu ${q.no}:\n${filled(v) ? v : "(bỏ trống)"}`;
    })].join("\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = `bai-lam-${classCode}-${name.replace(/\s+/g, "-") || "hoc-sinh"}.txt`; a.click();
  };
  const retry = () => {
    const tail = storeKey.replace(/^lm-ans:/, "");
    [localStorage, sessionStorage].forEach((st) => Object.keys(st).filter((k) => k.startsWith("lm-") && k.includes(tail)).forEach((k) => st.removeItem(k)));
    window.location.reload();
  };
  if (submitRef) submitRef.current = () => submit();
  const submit = async () => {
    if (!onSubmit) { toast.info("Không nộp được bài ở chế độ này"); setConfirm(false); return; }
    setSending(true);
    try {
      const a = answers();
      let score = null;
      // Bài kiểm tra của lớp: chấm ngay trên máy rồi nộp kèm điểm (quản trị vẫn chấm lại được).
      if (gradeFirst) { setConfirm(false); setGrading(true); try { score = await gradeFirst(a); } catch { score = null; } }
      let res; try { res = await onSubmit(a, score); } finally { if (gradeFirst) setGrading(false); }
      if (gradeNow && !score) { setConfirm(false); setGrading(true); try { score = await gradeNow(a); } catch { /* chấm sau */ } setGrading(false); }
      const d = { at: Date.now(), score, subId: typeof res === "string" ? res : undefined }; setDone(d); localStorage.setItem(`${storeKey}:done`, JSON.stringify(d));
      toast.ok("Đã nộp bài");
    } catch (e) {
      if (e.code === "submit/exists") { const d = { at: Date.now(), dup: true }; setDone(d); localStorage.setItem(`${storeKey}:done`, JSON.stringify(d)); }
      else toast.err("Chưa nộp được, kiểm tra mạng rồi thử lại");
    }
    setSending(false); setConfirm(false);
  };

  if (grading) return (
    <div className="chunk grid place-items-center p-12 text-center">
      <Loader2 size={28} className="animate-spin text-ink-soft" />
      <p className="mt-4 font-display text-xl font-bold">Đang chấm bài...</p>
      <p className="mt-1 text-sm text-ink-soft">Máy đang chạy thử code của từng câu, đợi vài giây.</p>
    </div>
  );
  if (done?.at && done.score && full) {
    const sc = done.score;
    return (
      <ResultView full={full} answers={answers()} score={sc} levels={levels} name={name} title={title} at={done.at}
        reviewAt={reviewAt} canRun={canRun} storeKey={storeKey} note={sc.note}
        complaintCtx={complaintCtx ? { ...complaintCtx, ...(done.subId ? { subId: done.subId } : {}) } : null}
        actions={<><button onClick={download} className="btn btn-ghost"><Download size={15} /> Tải bản sao bài làm</button>{after}{gradeNow && <button onClick={retry} className="btn btn-ghost">Làm lại đề</button>}</>} />
    );
  }
  if (done?.at && done.score) {
    const sc = done.score; const gm = sc.max - (sc.summary?.pendingMax || 0); const pct = gm ? sc.total / gm : 0;
    return (
      <div className="chunk overflow-hidden">
        <div className="grid gap-6 p-8 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="text-center sm:text-left">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Điểm của bạn</p>
            <p className="mt-1 font-display text-6xl font-extrabold leading-none">{fmtN(sc.total)}<span className="text-2xl text-ink-soft">/{fmtN(sc.max)}</span></p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold">{pct >= 0.8 ? "Rất tốt!" : pct >= 0.5 ? "Làm tốt lắm!" : "Cố lên, bạn làm được mà!"}</h2>
            <p className="mt-1 text-ink-soft">{name} · {new Date(done.at).toLocaleString("vi-VN")}</p>
            {sc.note && <p className="mt-2 font-medium">{sc.note}</p>}
            {sc.pending > 0 && <p className="mt-2 text-sm text-ink-soft">{sc.pending} câu tự luận{sc.summary?.pendingMax ? ` (${sc.summary.pendingMax} điểm)` : ""} do giáo viên chấm thêm, điểm sẽ tăng nếu làm đúng.</p>}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream"><div className="h-full rounded-full bg-mint" style={{ width: `${Math.round(pct * 100)}%` }} /></div>
          </div>
        </div>
        <div className="grid grid-cols-4 border-t border-line sm:grid-cols-8">
          {quiz.questions.map((q) => {
            const v = sc.per[q.id]; const wait = v === null || v === undefined; const full = !wait && v >= pointsOf(q); const zero = !wait && !v;
            return (
              <div key={q.id} className="border-b border-r border-line px-3 py-3 text-center">
                <p className="font-mono text-[11px] text-ink-soft">Câu {q.no}</p>
                <p className={`mt-0.5 font-mono text-sm font-semibold ${full ? "text-mint" : zero ? "text-coral" : ""}`}>{wait ? "chờ chấm" : `${fmtN(v)}/${pointsOf(q)}`}</p>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 p-5">
          <button onClick={download} className="btn btn-ghost"><Download size={15} /> Tải bản sao bài làm</button>
          {after}
          {gradeNow && <button onClick={retry} className="btn btn-primary">Làm lại đề</button>}
        </div>
      </div>
    );
  }
  if (done?.at) return (
    <div className="chunk p-8 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-white"><Check size={26} /></div>
      <h2 className="mt-4 font-display text-2xl font-extrabold">{done.dup ? "Bài này đã được nộp trước đó" : "Đã nộp bài"}</h2>
      <p className="mt-1 text-ink-soft">{name} · {classCode} · {new Date(done.at).toLocaleString("vi-VN")}</p>
      <p className="mt-1 text-sm text-ink-soft">Điểm sẽ được thông báo sau khi chấm.</p>
      <button onClick={download} className="btn btn-ghost mt-5"><Download size={15} /> Tải bản sao bài làm</button>
    </div>
  );

  return (
    <div className="space-y-4" ref={top}>
      <div className="no-print sticky top-[8.4rem] z-20 space-y-2 rounded-xl border border-line bg-white/95 p-2 backdrop-blur">
        {parts.length > 1 && (
          <div className={`grid gap-1 ${parts.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
            {parts.map((p) => {
              const n = p.qs.filter((q) => filled(ans[q.id])).length;
              return (
                <button key={p.id} onClick={() => go(p.id)} className={`flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-left text-sm font-semibold transition sm:px-3 ${part === p.id ? "bg-ink text-white" : "hover:bg-paper"}`}>
                  <span className="min-w-0"><span className="max-sm:hidden">{p.label}</span><span className="sm:hidden">{p.name}</span></span>
                  {p.qs.length > 0 && <span className="shrink-0 font-mono text-xs opacity-70">{n}/{p.qs.length}</span>}
                </button>
              );
            })}
          </div>
        )}
        <div className="flex items-center gap-3 px-1">
          <span className="text-sm">Học sinh: <b>{name}</b></span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream"><div className="h-full bg-mint transition-all" style={{ width: `${((quiz.questions.length - missing.length) / quiz.questions.length) * 100}%` }} /></div>
          <div className="hidden gap-1 sm:flex">
            {cur.qs.map((q) => (
              <a key={q.id} href={`#${q.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(q.id)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                className={`grid h-6 w-6 place-items-center rounded font-mono text-[11px] font-semibold ${filled(ans[q.id]) ? "bg-ink text-white" : "border border-line text-ink-soft"}`}>{q.no}</a>
            ))}
          </div>
        </div>
      </div>

      {quiz.intro && part === parts[0].id && <div className="rounded-xl border-l-4 border-accent bg-accent-soft/60 px-4 py-3 text-[0.95em]"><Markdown>{quiz.intro}</Markdown></div>}

      {cur.id === "p0" && (
        <section className="chunk p-5 sm:p-7">
          <p className="kicker">Đọc trước khi làm bài</p>
          <div className="theory mt-3 text-[15.5px] leading-7"><Markdown>{quiz.theory}</Markdown></div>
        </section>
      )}
      {cur.qs.map((q) => <Question key={q.id} q={q} value={ans[q.id]} onChange={(v) => set(q.id, v)} canRun={canRun} />)}

      <div className="chunk no-print flex flex-wrap items-center gap-3 p-4">
        <p className="min-w-[220px] flex-1 text-sm text-ink-soft"><b className="text-ink">Bài làm tự lưu trên máy này.</b></p>
        {cur !== parts[parts.length - 1]
          ? <button onClick={() => go(parts[parts.indexOf(cur) + 1].id)} className="btn btn-primary">Sang {parts[parts.indexOf(cur) + 1].name.toLowerCase()} <ArrowRight size={15} /></button>
          : <button onClick={() => setConfirm(true)} className="btn btn-sun"><Send size={15} /> Nộp bài</button>}
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Nộp bài?"
        actions={<><button onClick={() => setConfirm(false)} className="btn btn-ghost flex-1">Làm tiếp</button><button onClick={submit} disabled={sending} className="btn btn-sun flex-1">{sending ? "Đang nộp..." : "Nộp bài"}</button></>}>
        <p>{missing.length ? `Còn ${missing.length} câu chưa làm (${missing.map((q) => q.no).join(", ")}).` : "Đã làm hết các câu."} Nộp xong sẽ không sửa được nữa.</p>
      </Modal>
    </div>
  );
}
