import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { Check, ClipboardCopy, Download, RotateCcw } from "lucide-react";
import Markdown from "./Markdown";
import { toast } from "./Toaster";

const LETTERS = "ABCDEFGH";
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
    <div className="mt-3 overflow-hidden rounded-xl border-2 border-ink bg-ink">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-coral" /><span className="h-2.5 w-2.5 rounded-full bg-sun" /><span className="h-2.5 w-2.5 rounded-full bg-mint" />
        <span className="ml-2 font-mono text-[11px] text-white/50">bai_lam.py · Tab = 4 dấu cách</span>
      </div>
      <div className="flex">
        <div aria-hidden className="select-none py-3 pl-3 pr-2 text-right font-mono text-sm leading-6 text-white/25">
          {Array.from({ length: lines }, (_, i) => <div key={i}>{i + 1}</div>)}
        </div>
        <textarea ref={ref} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} spellCheck={false} rows={lines}
          placeholder={placeholder} className="flex-1 resize-none bg-transparent py-3 pr-3 font-mono text-sm leading-6 text-white caret-sun outline-none placeholder:text-white/30" />
      </div>
    </div>
  );
}

export default function QuizSheet({ quiz, storeKey, title, classCode }) {
  const [ans, setAns] = useState(() => load(storeKey));
  const [name, setName] = useState(() => load(storeKey).__name || "");
  const celebrated = useRef(false);
  useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify({ ...ans, __name: name })); } catch { /* đầy */ } }, [ans, name, storeKey]);

  const done = quiz.questions.filter((q) => String(ans[q.id] ?? "").trim() !== "").length;
  const all = done === quiz.questions.length;
  useEffect(() => {
    if (all && !celebrated.current) { celebrated.current = true; confetti({ particleCount: 70, spread: 80, origin: { y: 0.85 } }); toast.ok("Bạn đã làm hết các câu! Nhớ lưu bài làm nhé"); }
  }, [all]);
  const set = (id, v) => setAns((a) => ({ ...a, [id]: v }));

  const text = useMemo(() => {
    const head = [`BÀI LÀM: ${title}`, `Lớp: ${classCode}`, `Họ tên: ${name || "(chưa ghi)"}`, `Thời gian nộp: ${new Date().toLocaleString("vi-VN")}`, ""];
    const body = quiz.questions.map((q) => {
      const v = ans[q.id];
      const pts = q.points ? ` (${q.points}đ)` : "";
      if (q.type === "choice") return `Câu ${q.no}${pts}: ${v === undefined ? "(bỏ trống)" : `${LETTERS[v]}. ${q.options[v]?.text}`}`;
      return `Câu ${q.no}${pts}:\n${v?.trim() ? v : "(bỏ trống)"}`;
    });
    return [...head, ...body].join("\n\n");
  }, [ans, name, quiz, title, classCode]);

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
      <div className="chunk flex flex-wrap items-center gap-3 p-4">
        <label className="flex min-w-[220px] flex-1 items-center gap-2">
          <span className="whitespace-nowrap font-display text-lg font-bold">Họ tên:</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Gõ tên của bạn" className="field !py-2 font-semibold" />
        </label>
        <div className="text-sm font-semibold text-ink-soft">{quiz.questions.length} câu{quiz.total > 0 ? ` · ${quiz.total} điểm` : ""}</div>
      </div>

      <div className="no-print sticky top-[8.5rem] z-20">
        <div className="chunk-sm flex items-center gap-3 px-3 py-2">
          <span className="text-sm font-bold">Đã làm {done}/{quiz.questions.length}</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full border-2 border-ink bg-cream">
            <motion.div className="h-full bg-mint" animate={{ width: `${(done / quiz.questions.length) * 100}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
          </div>
          <div className="hidden gap-1 sm:flex">
            {quiz.questions.map((q) => (
              <a key={q.id} href={`#${q.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(q.id)?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                className={`grid h-6 w-6 place-items-center rounded-md border-2 text-[11px] font-bold ${String(ans[q.id] ?? "").trim() ? "border-ink bg-mint" : "border-ink/20"}`}>{q.no}</a>
            ))}
          </div>
        </div>
      </div>

      {quiz.intro && <div className="chunk bg-cream p-4 text-[0.95em]"><Markdown>{quiz.intro}</Markdown></div>}

      {quiz.questions.map((q, i) => {
        const answered = String(ans[q.id] ?? "").trim() !== "";
        return (
          <motion.section id={q.id} key={q.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: Math.min(i, 3) * 0.04 }}
            className={`chunk scroll-mt-48 p-5 sm:p-6 ${answered ? "ring-4 ring-mint/30" : ""}`}>
            <div className="mb-2 flex items-center gap-2">
              <span className={`grid h-9 min-w-9 place-items-center rounded-xl border-2 border-ink px-2 font-display text-lg font-extrabold ${answered ? "bg-mint" : "bg-sun"}`}>{answered ? <Check size={18} /> : q.no}</span>
              <span className="font-display text-xl font-bold">{q.type === "code" && /THỰC HÀNH/.test(q.prompt) ? "Thực hành" : `Câu ${q.no}`}</span>
              {q.points > 0 && <span className="rounded-full bg-violet-soft px-2 py-0.5 text-xs font-bold text-violet">{q.points} điểm</span>}
              <span className="ml-auto text-xs font-semibold text-ink-soft">{q.type === "choice" ? "Trắc nghiệm" : q.type === "code" ? "Viết code" : "Tự luận"}</span>
            </div>
            <Markdown>{q.prompt}</Markdown>
            {q.type === "choice" && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, idx) => {
                  const on = ans[q.id] === idx;
                  return (
                    <motion.button key={idx} type="button" whileTap={{ scale: 0.97 }} onClick={() => set(q.id, idx)} aria-pressed={on}
                      className={`flex items-center gap-3 rounded-xl border-2 px-3 py-3 text-left transition ${on ? "border-ink bg-violet text-white shadow-chunk-sm" : "border-ink/15 bg-white hover:border-ink"}`}>
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 font-display text-lg font-extrabold ${on ? "border-white bg-white/20" : "border-ink bg-cream"}`}>{LETTERS[idx]}</span>
                      <span className="prose-exam [&_code]:!bg-transparent [&_code]:!text-inherit [&_p]:!m-0 font-semibold"><Markdown>{o.text}</Markdown></span>
                    </motion.button>
                  );
                })}
              </div>
            )}
            {q.type === "code" && <CodeBox value={ans[q.id] || ""} onChange={(v) => set(q.id, v)} placeholder="# Viết code của bạn ở đây" />}
            {q.type === "text" && <textarea value={ans[q.id] || ""} onChange={(e) => set(q.id, e.target.value)} rows={3} className="field mt-3" placeholder="Câu trả lời của bạn" />}
          </motion.section>
        );
      })}

      <div className="chunk no-print flex flex-wrap items-center gap-2 bg-cream p-4">
        <div className="mr-auto text-sm"><b>Bài làm tự lưu trên máy này.</b> Làm xong tải file để nộp theo hướng dẫn của thầy cô.</div>
        <button onClick={reset} className="btn btn-ghost !py-2"><RotateCcw size={16} /> Làm lại</button>
        <button onClick={copy} className="btn btn-ghost !py-2"><ClipboardCopy size={16} /> Sao chép</button>
        <button onClick={download} className="btn btn-primary !py-2"><Download size={16} /> Lưu bài làm</button>
      </div>
    </div>
  );
}
