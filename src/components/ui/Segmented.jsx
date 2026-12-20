import { useId } from "react";
import { motion } from "motion/react";

/** Nút chọn dạng tab (dùng chung trang học sinh & quản trị). options: [{ id, label, color? }] */
// Chữ tối trên nền màu sáng (vàng, xanh lá...), chữ trắng trên nền tối.
const light = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return false; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 160; };

export default function Segmented({ value, onChange, options, size = "md", className = "" }) {
  const uid = useId();
  const pad = size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1.5 text-sm";
  return (
    <div className={`inline-flex flex-wrap rounded-lg border border-line bg-white p-0.5 ${className}`} role="tablist">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button type="button" role="tab" aria-selected={on} key={String(o.id)} disabled={o.disabled} title={o.title} onClick={() => onChange(o.id)}
            className={`relative rounded-md font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 ${pad} ${on ? (light(o.color) ? "text-ink" : "text-white") : "text-ink-soft hover:text-ink"}`}>
            {on && <motion.span layoutId={`seg-${uid}`} className="absolute inset-0 rounded-md" style={{ background: o.color || "var(--color-ink)" }} transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
