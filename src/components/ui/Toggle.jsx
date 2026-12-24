import { motion } from "motion/react";

export default function Toggle({ checked, onChange, label, small, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-sm font-semibold disabled:cursor-default disabled:opacity-60">
      <span className={`relative shrink-0 rounded-full transition-colors ${small ? "h-5 w-9" : "h-6 w-11"} ${checked ? "bg-ink" : "bg-line"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-white shadow ${small ? "h-3.5 w-3.5" : "h-[18px] w-[18px]"} ${checked ? "right-[3px]" : "left-[3px]"}`} />
      </span>
      {label}
    </button>
  );
}
