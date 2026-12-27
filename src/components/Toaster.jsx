import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

let push = () => {};
export const toast = {
  ok: (text) => push({ text, tone: "ok" }),
  err: (text) => push({ text, tone: "err" }),
  info: (text) => push({ text, tone: "info" }),
};

const tones = { ok: ["bg-mint", CheckCircle2], err: ["bg-coral text-white", AlertTriangle], info: ["bg-sun", Info] };

export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    push = (t) => {
      const id = Math.random();
      setItems((x) => [...x, { ...t, id }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.tone === "err" ? 7000 : 3200);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[160] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col items-center gap-2">
      <AnimatePresence>
        {items.map((t) => {
          const [cls, Icon] = tones[t.tone];
          return (
            <motion.div key={t.id} layout initial={{ y: 30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 10, opacity: 0, scale: 0.95 }}
              className={`chunk-sm pointer-events-auto flex items-center gap-2 px-4 py-2.5 text-sm font-semibold ${cls}`}>
              <Icon size={18} className="shrink-0" /> {t.text}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
