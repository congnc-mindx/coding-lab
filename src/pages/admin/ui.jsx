import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";

export function Drawer({ open, onClose, title, children, footer, width = "max-w-2xl" }) {
  useEffect(() => {
    if (!open) return;
    const on = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }}
            className={`absolute inset-y-0 right-0 flex w-full ${width} flex-col border-l-2 border-ink bg-paper`}>
            <div className="flex items-center gap-3 border-b-2 border-ink bg-white px-5 py-3.5">
              <h3 className="flex-1 font-display text-2xl font-extrabold">{title}</h3>
              <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-cream" aria-label="Đóng"><X /></button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto p-5" data-lenis-prevent>{children}</div>
            {footer && <div className="flex flex-wrap items-center gap-2 border-t-2 border-ink bg-white px-5 py-3">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Toggle({ checked, onChange, label, small }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex items-center gap-2 text-sm font-semibold">
      <span className={`relative rounded-full border-2 border-ink transition-colors ${small ? "h-5 w-9" : "h-6 w-11"} ${checked ? "bg-mint" : "bg-cream"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className={`absolute top-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-white ${small ? "h-3.5 w-3.5" : "h-4 w-4"} ${checked ? "right-0.5" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

export function Seg({ value, onChange, options, size = "md" }) {
  return (
    <div className="inline-flex flex-wrap rounded-xl border-2 border-ink/15 bg-white p-0.5">
      {options.map((o) => (
        <button type="button" key={o.id} onClick={() => onChange(o.id)}
          className={`rounded-lg font-semibold transition ${size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1.5 text-sm"} ${value === o.id ? "bg-ink text-white" : "text-ink-soft hover:bg-cream"}`}
          style={value === o.id && o.color ? { background: o.color, color: "#1E1B3A" } : undefined}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, color = "bg-violet-soft", delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="chunk p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
        {Icon && <span className={`grid h-8 w-8 place-items-center rounded-lg border-2 border-ink ${color}`}><Icon size={16} /></span>}{label}
      </div>
      <div className="mt-2 font-display text-4xl font-extrabold leading-none">{value}</div>
      {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
    </motion.div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
    </label>
  );
}

export function confirmBox(text) { return window.confirm(text); }
