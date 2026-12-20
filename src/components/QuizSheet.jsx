import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Download, Loader2, Play, Send } from "lucide-react";
import Markdown from "./Markdown";
import { toast } from "./Toaster";
import { Modal } from "./ui";
import { runPython, warmUp } from "../lib/pyRunner";
import { pointsOf } from "../lib/grading";

const fmtN = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/\.?0+$/, ""));

const LETTERS = "ABCDEFGH";
// Không cho dán nội dung từ ngoài (ví dụ code chép từ ChatGPT) vào ô trả lời.
const blockPaste = (e) => { e.preventDefault(); toast.err("Không dán được vào ô trả lời, hãy tự gõ"); };
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const filled = (v) => String(v ?? "").trim() !== "";

function CodeBox({ value, onChange, placeholder }) {
  const lines = Math.max(10, (value || "").split("\n").length + 1);
  const onKey = (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const el = e.currentTarget; const s = el.selectionStart;
    onChange(value.slice(0, s) + "    " + value.slice(el.selectionEnd));
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 4; });
  };
  return (
    <div className="overflow-hidden rounded-lg bg-ink">
      <div className="border-b border-white/10 px-3 py-1.5 font-mono text-[11px] text-white/50">bai_lam.py · Tab = 4 dấu cách</div>
      <div className="flex max-h-[520px] overflow-auto">
        <div aria-hidden className="select-none py-3 pl-3 pr-2 text-right font-mono text-sm leading-6 text-white/25">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <textarea value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} onPaste={blockPaste} onDrop={(e) => e.preventDefault()} spellCheck={false} autoComplete="off" rows={lines}
          placeholder={placeholder} className="flex-1 resize-none bg-transparent py-3 pr-3 font-mono text-sm leading-6 text-white caret-sun outline-none placeholder:text-white/30" />
      </div>
    </div>
  );
}

// Chạy thử code Python ngay trên trang (không cần cài gì).
// Cửa sổ chạy thử kiểu terminal: gặp input() thì hiện ô nhập ngay tại dòng đó, Enter để chạy tiếp.
function Runner({ code }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const inputs = useRef([]); const seed = useRef(1); const box = useRef(null); const field = useRef(null);
  useEffect(() => { warmUp(); }, []);
  const exec = async () => {
    setBusy(true);
    const r = await runPython(code, inputs.current, [], 6000, { interactive: true, seed: seed.current });
    setRes(r); setBusy(false);
    setTimeout(() => { field.current?.focus(); if (box.current) box.current.scrollTop = box.current.scrollHeight; }, 30);
  };
  const run = () => {
    if (!filled(code)) return toast.err("Viết code trước rồi chạy thử");
    inputs.current = []; seed.current = Math.floor(Math.random() * 1e6) + 1; setTyped(""); setRes(null); exec();
  };
  const send = (e) => { e.preventDefault(); inputs.current = [...inputs.current, typed]; setTyped(""); exec(); };
  const stop = () => { setRes((r) => r && { ...r, needInput: false, stopped: true }); };
  const waiting = res?.needInput && !busy;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" onClick={run} disabled={busy} className="btn btn-primary flex-1">{busy && !res ? <><Loader2 size={15} className="animate-spin" /> Đang chạy...</> : <><Play size={15} /> {res ? "Chạy lại" : "Chạy thử"}</>}</button>
        {waiting && <button type="button" onClick={stop} className="btn btn-ghost">Dừng</button>}
      </div>
      <div ref={box} onClick={() => field.current?.focus()} className="min-h-[160px] max-h-80 flex-1 overflow-auto rounded-lg bg-[#16181d] p-3 font-mono text-[13px] leading-relaxed text-[#e6e6e6]">
        {!res && !busy && <span className="text-white/40">// bấm Chạy thử. Gặp lệnh input() thì gõ ngay tại đây rồi Enter (lần đầu cần vài giây để tải Python)</span>}
        {!res && busy && <span className="text-white/40">Đang tải Python...</span>}
        {res && (
          <pre className="whitespace-pre-wrap break-words">{res.out}{waiting && (
            <form onSubmit={send} className="inline">
              <input ref={field} value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus spellCheck={false} aria-label="Nhập dữ liệu"
                className="inline-block min-w-[6ch] bg-transparent text-[#7ee2b8] caret-[#7ee2b8] outline-none" style={{ width: `${Math.max(6, typed.length + 1)}ch` }} />
            </form>
          )}{busy && <Loader2 size={12} className="inline animate-spin text-white/50" />}</pre>
        )}
        {res?.error && <pre className="mt-1 whitespace-pre-wrap break-words font-semibold text-[#ff8a80]">{res.error}</pre>}
        {res && !res.needInput && !busy && !res.error && <p className="mt-2 text-white/40">{res.stopped ? "— đã dừng —" : res.out ? "— chương trình kết thúc —" : "(chương trình không in gì)"}</p>}
        {waiting && <p className="mt-2 text-[11px] text-white/35">đang chờ nhập · gõ rồi bấm Enter</p>}
      </div>
    </div>
  );
}

function Question({ q, value, onChange, canRun }) {
  const answered = filled(value);
  const label = q.type === "code" && /THỰC HÀNH/.test(q.prompt) ? "Thực hành" : `Câu ${q.no}`;
  return (
    <section id={q.id} className={`chunk scroll-mt-48 p-5 sm:p-6 ${answered ? "border-ink/30" : ""}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className={`grid h-7 min-w-7 place-items-center rounded-md px-1.5 font-mono text-sm font-semibold ${answered ? "bg-ink text-white" : "bg-cream"}`}>{answered ? <Check size={15} /> : String(q.no).padStart(2, "0")}</span>
        <span className="font-display text-lg font-bold">{label}</span>
        {q.points > 0 && <span className="font-mono text-xs text-ink-soft">{q.points}đ</span>}
        <span className="ml-auto font-mono text-[11px] uppercase tracking-wide text-ink-soft">{q.type === "choice" ? "Trắc nghiệm" : q.type === "code" ? "Viết code" : "Tự luận"}</span>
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
        <div className={`mt-3 grid gap-3 ${canRun ? "lg:grid-cols-[1.5fr_1fr]" : ""}`}>
          <CodeBox value={value || ""} onChange={onChange} placeholder="# Viết code ở đây" />
          {canRun && <Runner code={value} />}
        </div>
      )}
      {q.type === "text" && <textarea value={value || ""} onChange={(e) => onChange(e.target.value)} onPaste={blockPaste} onDrop={(e) => e.preventDefault()} rows={3} className="field mt-3" placeholder={/Đoán kết quả/.test(q.prompt) ? "Ghi đúng kết quả chương trình in ra" : "Câu trả lời"} />}
    </section>
  );
}

/**
 * Bài làm: tách Phần 1 (trắc nghiệm) và Phần 2 (thực hành) thành 2 trang, nộp trực tiếp lên hệ thống.
 * onSubmit(answers) → Promise; không truyền onSubmit (thử đề) thì không nộp.
 */
export default function QuizSheet({ quiz, storeKey, title, classCode, fixedName, leaves = 0, canRun, onSubmit, gradeNow, gradeFirst, onFinish, after }) {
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

  const parts = [
    { id: "p1", label: "Phần 1 · Trắc nghiệm", qs: quiz.questions.filter((q) => q.type === "choice") },
    { id: "p2", label: "Phần 2 · Thực hành", qs: quiz.questions.filter((q) => q.type !== "choice") },
  ].filter((p) => p.qs.length);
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
  const submit = async () => {
    if (!onSubmit) { toast.info("Đang thử đề: không nộp bài"); setConfirm(false); return; }
    setSending(true);
    try {
      const a = answers();
      let score = null;
      // Bài kiểm tra của lớp: chấm ngay trên máy rồi nộp kèm điểm (quản trị vẫn chấm lại được).
      if (gradeFirst) { setConfirm(false); setGrading(true); try { score = await gradeFirst(a); } catch { score = null; } }
      try { await onSubmit(a, score); } finally { if (gradeFirst) setGrading(false); }
      if (gradeNow) { setConfirm(false); setGrading(true); try { score = await gradeNow(a); } catch { /* chấm sau */ } setGrading(false); }
      const d = { at: Date.now(), score }; setDone(d); localStorage.setItem(`${storeKey}:done`, JSON.stringify(d));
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
          <div className="grid grid-cols-2 gap-1">
            {parts.map((p) => {
              const n = p.qs.filter((q) => filled(ans[q.id])).length;
              return (
                <button key={p.id} onClick={() => go(p.id)} className={`flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold transition ${part === p.id ? "bg-ink text-white" : "hover:bg-paper"}`}>
                  {p.label}<span className="font-mono text-xs opacity-70">{n}/{p.qs.length}</span>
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

      {cur.qs.map((q) => <Question key={q.id} q={q} value={ans[q.id]} onChange={(v) => set(q.id, v)} canRun={canRun} />)}

      <div className="chunk no-print flex flex-wrap items-center gap-3 p-4">
        <p className="min-w-[220px] flex-1 text-sm text-ink-soft"><b className="text-ink">Bài làm tự lưu trên máy này.</b> {missing.length ? `Còn ${missing.length} câu chưa làm.` : "Đã làm hết các câu."}</p>
        {cur !== parts[parts.length - 1]
          ? <button onClick={() => go(parts[parts.length - 1].id)} className="btn btn-primary">Sang {parts[parts.length - 1].label.split("·")[1].trim().toLowerCase()} <ArrowRight size={15} /></button>
          : <button onClick={() => setConfirm(true)} className="btn btn-sun"><Send size={15} /> Nộp bài</button>}
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Nộp bài?"
        actions={<><button onClick={() => setConfirm(false)} className="btn btn-ghost flex-1">Làm tiếp</button><button onClick={submit} disabled={sending} className="btn btn-sun flex-1">{sending ? "Đang nộp..." : "Nộp bài"}</button></>}>
        <p>{missing.length ? `Còn ${missing.length} câu chưa làm (${missing.map((q) => q.no).join(", ")}).` : "Đã làm hết các câu."} Nộp xong sẽ không sửa được nữa.</p>
      </Modal>
    </div>
  );
}
