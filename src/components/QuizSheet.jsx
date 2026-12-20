import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Check, Download, Loader2, Play, Send } from "lucide-react";
import Markdown from "./Markdown";
import { toast } from "./Toaster";
import { Modal } from "./ui";
import { runPython, warmUp } from "../lib/pyRunner";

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
function Runner({ code }) {
  const [stdin, setStdin] = useState("");
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { warmUp(); }, []);
  const run = async () => {
    if (!filled(code)) return toast.err("Viết code trước rồi chạy thử");
    setBusy(true); setRes(null);
    const r = await runPython(code, stdin.split("\n").filter((l, i, a) => i < a.length - 1 || l !== ""));
    setRes(r); setBusy(false);
  };
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-semibold text-ink-soft">Dữ liệu nhập (mỗi dòng là một lần input)</label>
      <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={3} className="field font-mono text-sm" placeholder={"Ví dụ:\nNguyễn An\n12"} />
      <button type="button" onClick={run} disabled={busy} className="btn btn-primary">{busy ? <><Loader2 size={15} className="animate-spin" /> Đang chạy...</> : <><Play size={15} /> Chạy thử</>}</button>
      <div className="min-h-[140px] flex-1 overflow-auto rounded-lg border border-line bg-paper p-3 font-mono text-[13px] leading-relaxed">
        {!res && !busy && <span className="text-ink-soft">// kết quả chạy sẽ hiện ở đây (lần đầu cần vài giây để tải Python)</span>}
        {res && <pre className="whitespace-pre-wrap break-words">{res.out || (!res.error && "(chương trình không in gì)")}</pre>}
        {res?.error && <pre className="mt-1 whitespace-pre-wrap break-words font-semibold text-coral">{res.error}</pre>}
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
      {q.type === "text" && <textarea value={value || ""} onChange={(e) => onChange(e.target.value)} onPaste={blockPaste} onDrop={(e) => e.preventDefault()} rows={3} className="field mt-3" placeholder="Câu trả lời" />}
    </section>
  );
}

/**
 * Bài làm: tách Phần 1 (trắc nghiệm) và Phần 2 (thực hành) thành 2 trang, nộp trực tiếp lên hệ thống.
 * onSubmit(answers) → Promise; không truyền onSubmit (thử đề) thì không nộp.
 */
export default function QuizSheet({ quiz, storeKey, title, classCode, fixedName, leaves = 0, canRun, onSubmit }) {
  const [ans, setAns] = useState(() => load(storeKey));
  const [done, setDone] = useState(() => load(`${storeKey}:done`));
  const [confirm, setConfirm] = useState(false);
  const [sending, setSending] = useState(false);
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
  const submit = async () => {
    if (!onSubmit) { toast.info("Đang thử đề: không nộp bài"); setConfirm(false); return; }
    setSending(true);
    try {
      await onSubmit(answers());
      const d = { at: Date.now() }; setDone(d); localStorage.setItem(`${storeKey}:done`, JSON.stringify(d));
      toast.ok("Đã nộp bài");
    } catch (e) {
      if (e.code === "submit/exists") { const d = { at: Date.now(), dup: true }; setDone(d); localStorage.setItem(`${storeKey}:done`, JSON.stringify(d)); }
      else toast.err("Chưa nộp được, kiểm tra mạng rồi thử lại");
    }
    setSending(false); setConfirm(false);
  };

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
