import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Lightbulb, PartyPopper } from "lucide-react";
import Markdown from "./Markdown";
import { readTicks, writeTicks } from "../lib/webcheck";

/**
 * Thực hành theo hướng dẫn (Scratch, Game Maker): học sinh làm trên máy theo thầy cô, xong bước nào bấm vào bước đó.
 * value: "1,0,1" (bước đã xong). Không có onChange thì chỉ xem.
 */
export default function TaskSteps({ steps, value, onChange, color = "#2F7DE1" }) {
  const ticks = readTicks(value, steps.length);
  const [open, setOpen] = useState(null);
  const done = ticks.filter(Boolean).length;
  const all = done === steps.length && steps.length > 0;
  const toggle = (i) => {
    if (!onChange) return;
    const next = [...ticks]; next[i] = !next[i]; onChange(writeTicks(next));
    if (!ticks[i] && next.every(Boolean)) import("canvas-confetti").then((m) => m.default({ particleCount: 90, spread: 70, origin: { y: 0.75 } }));
  };
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <div className="flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <p className="text-sm font-semibold">{onChange ? "Làm theo thầy cô, xong bước nào bấm vào bước đó" : "Các bước thực hành"}</p>
        <div className="ml-auto h-2 w-24 overflow-hidden rounded-full bg-cream sm:w-40">
          <motion.div className="h-full rounded-full" style={{ background: color }} animate={{ width: `${(done / steps.length) * 100}%` }} />
        </div>
        <span className="font-mono text-sm font-semibold">{done}/{steps.length}</span>
      </div>
      <ol className="divide-y divide-line">
        {steps.map((s, i) => {
          const ok = ticks[i]; const next = !ok && ticks.slice(0, i).every(Boolean);
          return (
            <li key={i} className={`transition ${ok ? "bg-mint/5" : next && onChange ? "bg-white" : "bg-white"}`}>
              <div className="flex items-start gap-3 px-4 py-3">
                <button type="button" onClick={() => toggle(i)} disabled={!onChange} aria-pressed={ok} aria-label={`Bước ${i + 1}`}
                  className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 font-mono text-sm font-bold transition ${ok ? "border-mint bg-mint text-[#fff]" : next && onChange ? "border-current" : "border-line text-ink-soft"} ${onChange ? "hover:scale-105" : "cursor-default"}`}
                  style={!ok && next && onChange ? { color } : undefined}>
                  <AnimatePresence mode="wait" initial={false}>
                    {ok ? <motion.span key="ok" initial={{ scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }}><Check size={17} strokeWidth={3} /></motion.span>
                      : <motion.span key="n" initial={{ scale: 0.6 }} animate={{ scale: 1 }}>{i + 1}</motion.span>}
                  </AnimatePresence>
                </button>
                <div className={`min-w-0 flex-1 pt-1 text-[15px] leading-7 [&_p]:!m-0 ${onChange ? "cursor-pointer" : ""} ${ok ? "text-ink-soft" : ""}`} onClick={() => toggle(i)}><Markdown>{s.label}</Markdown></div>
                {s.hint && (
                  <button type="button" onClick={() => setOpen(open === i ? null : i)} className="mt-1 flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-ink-soft hover:bg-paper hover:text-ink">
                    <Lightbulb size={13} /><span className="max-sm:hidden">Gợi ý</span><ChevronDown size={12} className={`transition ${open === i ? "rotate-180" : ""}`} />
                  </button>
                )}
              </div>
              <AnimatePresence>
                {open === i && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="mx-4 mb-3 ml-[3.75rem] rounded-md bg-paper px-3 py-2 text-sm [&_p]:!m-0"><Markdown>{s.hint}</Markdown></div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
      <AnimatePresence>
        {all && onChange && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex items-center gap-2 border-t border-mint/30 bg-mint/10 px-4 py-2.5 text-sm font-semibold text-[#167a5c]">
            <PartyPopper size={16} /> Xong hết rồi! Chạy thử sản phẩm cho thầy cô xem nhé.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
