import { Check, Minus } from "lucide-react";

/** Ô tích dùng chung. indeterminate: hiện dấu gạch (chọn một phần). */
export default function Checkbox({ checked, indeterminate, onChange, label, tone = "light", ariaLabel }) {
  const on = checked || indeterminate;
  const box = tone === "dark"
    ? (on ? "border-white bg-white text-ink" : "border-white/40")
    : (on ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/50");
  return (
    <button type="button" role="checkbox" aria-checked={indeterminate ? "mixed" : !!checked} aria-label={ariaLabel} onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 text-sm font-medium">
      <span className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border transition ${box}`}>
        {indeterminate ? <Minus size={12} strokeWidth={3} /> : checked ? <Check size={12} strokeWidth={3} /> : null}
      </span>
      {label}
    </button>
  );
}
