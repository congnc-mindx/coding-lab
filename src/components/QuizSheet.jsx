import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, ClipboardCopy, Download, RotateCcw } from "lucide-react";
import Markdown from "./Markdown";
import { toast } from "./Toaster";

const LETTERS = "ABCDEFGH";
// Không cho dán nội dung từ ngoài (ví dụ code chép từ ChatGPT) vào ô trả lời.
const blockPaste = (e) => { e.preventDefault(); toast.err("Không dán được vào ô trả lời, hãy tự gõ"); };
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

function CodeBox({ value, onChange, placeholder }) {
  const ref = useRef(null);
  const lines = Math.max(4, (value || "").split("\n").length + 1);
  const onKey = (e) => {
    if (e.key !== "Tab") return;
    e.preventDefault();
    const el = e.currentTarget; const s = el.selectionStart;
    const next = value.slice(0, s) + "    " + value.slice(el.selectionEnd);
    onChange(next);
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 4; });
  };
  return (
    <div className="mt-3 overflow-hidden rounded-lg bg-ink">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-[11px] text-white/50">bai_lam.py · Tab = 4 dấu cách</span>
      </div>
      <div className="flex">
        <div aria-hidden className="select-none py-3 pl-3 pr-2 text-right font-mono text-sm leading-6 text-white/25">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <textarea ref={ref} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} onPaste={blockPaste} onDrop={(e) => e.preventDefault()} spellCheck={false} autoComplete="off" rows={lines}
          placeholder={placeholder} className="flex-1 resize-none bg-transparent py-3 pr-3 font-mono text-sm leading-6 text-white caret-sun outline-none placeholder:text-white/30" />
      </div>
    </div>
  );
}

export default function QuizSheet({ quiz, storeKey, title, classCode, fixedName, leaves = 0 }) {
  const [ans, setAns] = useState(() => load(storeKey));
  const [name, setName] = useState(() => fixedName || load(storeKey).__name || "");
  const celebrated = useRef(false);
  useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify({ ...ans, __name: name })); } catch { /* đầy */ } }, [ans, name, storeKey]);

  const done = quiz.questions.filter((q) => String(ans[q.id] ?? "").trim() !== "").length;
  const all = done === quiz.questions.length;
  useEffect(() => {
    if (all && !celebrated.current) { celebrated.current = true; toast.ok("Đã làm hết các câu, nhớ bấm Lưu bài làm"); }
  }, [all]);
  const set = (id, v) => setAns((a) => ({ ...a, [id]: v }));

  const text = useMemo(() => {
    const head = [`BÀI LÀM: ${title}`, `Lớp: ${classCode}`, `Họ tên: ${name || "(chưa ghi)"}`, `Thời gian nộp: ${new Date().toLocaleString("vi-VN")}`, `Số lần rời trang làm bài: ${leaves}`, ""];
    const body = quiz.questions.map((q) => {
      const v = ans[q.id];
      const pts = q.points ? ` (${q.points}đ)` : "";
      if (q.type === "choice") return `Câu ${q.no}${pts}: ${v === undefined ? "(bỏ trống)" : `${LETTERS[v]}. ${q.options[v]?.text}`}`;
      return `Câu ${q.no}${pts}:\n${v?.trim() ? v : "(bỏ trống)"}`;
    });
    return [...head, ...body].join("\n\n");
  }, [ans, name, quiz, title, classCode, leaves]);

  const download = () => {
    if (!name.trim()) return toast.err("Ghi họ tên trước khi lưu nhé");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bai-lam-${classCode}-${name.trim().replace(/\s+/g, "-")}.txt`;
    a.click(); URL.revokeObjectURL(a.href);
    toast.ok("Đã tải file bài làm");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); toast.ok("Đã sao chép bài làm"); } catch { toast.err("Không sao chép được, hãy dùng nút tải file"); } };
  const reset = () => { if (window.confirm("Xoá hết câu trả lời để làm lại?")) { setAns({}); celebrated.current = false; } };

  return (
    <div className="space-y-4">
      <div className="chunk flex flex-wrap items-center gap-3 p-3 pl-4">
        {fixedName ? <span className="text-sm">Học sinh: <b>{name}</b></span> : (
          <label className="flex min-w-[220px] flex-1 items-center gap-2">
            <span className="whitespace-nowrap text-sm font-semibold text-ink-soft">Họ tên</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Gõ họ tên" className="field !py-2 font-semibold" />
          </label>
        )}
        <div className="ml-auto font-mono text-xs text-ink-soft">{quiz.questions.length} câu{quiz.total > 0 ? ` · ${quiz.total} điểm` : ""}</div>
      </div>

      <div className="no-print sticky top-[8.4rem] z-20">
        <div className="flex items-center gap-3 rounded-lg border border-line bg-white/95 px-3 py-2 backdrop-blur">
          <span className="font-mono text-xs font-semibold">{done}/{quiz.questions.length} câu</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream">
            <motion.div className="h-full bg-mint" animate={{ width: `${(done / quiz.questions.length) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          </div>
          <div className="hidden gap-1 sm:flex">
            {quiz.questions.map((q) => (
              <a key={q.id} href={`#${q.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(q.id)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                className={`grid h-6 w-6 place-items-center rounded font-mono text-[11px] font-semibold ${String(ans[q.id] ?? "").trim() ? "bg-ink text-white" : "border border-line text-ink-soft"}`}>{q.no}</a>
            ))}
          </div>
        </div>
      </div>

      {quiz.intro && <div className="rounded-xl border-l-4 border-accent bg-accent-soft/60 px-4 py-3 text-[0.95em]"><Markdown>{quiz.intro}</Markdown></div>}

      {quiz.questions.map((q, i) => {
        const answered = String(ans[q.id] ?? "").trim() !== "";
        return (
          <motion.section id={q.id} key={q.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: Math.min(i, 3) * 0.04 }}
            className={`chunk scroll-mt-48 p-5 sm:p-6 ${answered ? "border-ink/30" : ""}`}>
            <div className="mb-2 flex items-center gap-2">
              <span className={`grid h-7 min-w-7 place-items-center rounded-md px-1.5 font-mono text-sm font-semibold ${answered ? "bg-ink text-white" : "bg-cream"}`}>{answered ? <Check size={15} /> : String(q.no).padStart(2, "0")}</span>
              <span className="font-display text-lg font-bold">{q.type === "code" && /THỰC HÀNH/.test(q.prompt) ? "Thực hành" : `Câu ${q.no}`}</span>
              {q.points > 0 && <span className="font-mono text-xs text-ink-soft">{q.points}đ</span>}
              <span className="ml-auto font-mono text-[11px] uppercase tracking-wide text-ink-soft">{q.type === "choice" ? "Trắc nghiệm" : q.type === "code" ? "Viết code" : "Tự luận"}</span>
            </div>
            <Markdown>{q.prompt}</Markdown>
            {q.type === "choice" && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, idx) => {
                  const on = ans[q.id] === idx;
                  return (
                    <motion.button key={idx} type="button" whileTap={{ scale: 0.97 }} onClick={() => set(q.id, idx)} aria-pressed={on}
                      className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/50"}`}>
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md font-mono text-sm font-semibold ${on ? "bg-white/15" : "bg-cream"}`}>{LETTERS[idx]}</span>
                      <span className="prose-exam [&_code]:!bg-transparent [&_code]:!text-inherit [&_p]:!m-0 font-medium"><Markdown>{o.text}</Markdown></span>
                    </motion.button>
                  );
                })}
              </div>
            )}
            {q.type === "code" && <CodeBox value={ans[q.id] || ""} onChange={(v) => set(q.id, v)} placeholder="# Viết code của bạn ở đây" />}
            {q.type === "text" && <textarea value={ans[q.id] || ""} onChange={(e) => set(q.id, e.target.value)} onPaste={blockPaste} onDrop={(e) => e.preventDefault()} rows={3} className="field mt-3" placeholder="Câu trả lời của bạn" />}
          </motion.section>
        );
      })}

      <div className="chunk no-print flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
        <p className="min-w-[240px] flex-1 text-sm text-ink-soft"><b className="text-ink">Bài làm tự lưu trên máy này.</b> Làm xong bấm Lưu bài làm để tải file nộp.</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={reset} className="btn btn-ghost !py-2 text-sm"><RotateCcw size={15} /> Làm lại</button>
          <button onClick={copy} className="btn btn-ghost !py-2 text-sm"><ClipboardCopy size={15} /> Sao chép</button>
          <button onClick={download} className="btn btn-sun !py-2 text-sm"><Download size={15} /> Lưu bài làm</button>
        </div>
      </div>
    </div>
  );
}
