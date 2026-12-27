import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";

export default function Drawer({ open, onClose, title, children, footer, width = "max-w-2xl" }) {
  useEffect(() => {
    if (!open) return;
    const on = (e) => e.key === "Escape" && !e.defaultPrevented && onClose();
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }}
            className={`absolute inset-y-0 right-0 flex w-full ${width} flex-col border-l border-line bg-paper shadow-2xl`}>
            <div className="flex items-center gap-3 border-b border-line bg-white px-5 py-3.5">
              <h3 className="flex-1 font-display text-xl font-extrabold">{title}</h3>
              <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-cream" aria-label="Đóng"><X /></button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto p-5">{children}</div>
            {footer && <div className="flex flex-wrap items-center gap-2 border-t border-line bg-white px-5 py-3">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
