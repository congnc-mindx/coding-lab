import { motion } from "motion/react";

export default function Spinner({ label = "Đang tải..." }) {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-ink-soft">
      <div className="flex gap-1.5">
        {["bg-violet", "bg-sun", "bg-mint"].map((c, i) => (
          <motion.span key={c} className={`h-3.5 w-3.5 rounded-full border-2 border-ink ${c}`}
            animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }} />
        ))}
      </div>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
