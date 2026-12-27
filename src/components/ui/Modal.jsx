import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";

/**
 * Hộp thoại giữa màn hình dùng chung (xác nhận, nhập liệu, cảnh báo).
 * panel: hộp cao cố định, đầu và chân đứng yên, chỉ phần giữa cuộn (dùng cho danh sách dài).
 */
export default function Modal({ open, onClose, title, kicker, children, actions, dismissable = true, width = "max-w-sm", panel = false }) {
  useEffect(() => {
    if (!open || !dismissable) return;
    // Bắt phím trước ngăn kéo phía dưới để Esc chỉ đóng hộp thoại; đang mở dropdown thì để dropdown tự đóng.
    const on = (e) => { if (e.key !== "Escape" || document.querySelector('[role="listbox"]')) return; e.stopPropagation(); onClose?.(); };
    window.addEventListener("keydown", on, true);
    return () => window.removeEventListener("keydown", on, true);
  }, [open, dismissable, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 z-[150] grid place-items-center ${panel ? "p-3 sm:p-5" : "px-5"}`}>
          <motion.div className="absolute inset-0 bg-ink/60 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => dismissable && onClose?.()} />
          <motion.div role="dialog" aria-modal="true" initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }} className={`relative w-full ${width} rounded-xl bg-white shadow-2xl ${panel ? "flex h-[min(680px,calc(100dvh-1.5rem))] flex-col overflow-hidden" : "p-6"}`}>
            {panel ? (<>
              <div className="shrink-0 border-b border-line px-5 py-4">
                {kicker && <p className="mb-1 font-mono text-xs font-semibold text-ink-soft">{kicker}</p>}
                <h3 className="font-display text-xl font-extrabold">{title}</h3>
              </div>
              <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4" data-lenis-prevent>{children}</div>
              {actions && <div className="flex shrink-0 gap-2 border-t border-line px-5 py-3">{actions}</div>}
            </>) : (<>
            {kicker && <p className="font-mono text-xs font-semibold uppercase tracking-wide text-coral">{kicker}</p>}
            {title && <h3 className="font-display text-xl font-extrabold">{title}</h3>}
            <div className="mt-2 text-sm text-ink-soft">{children}</div>
            {actions && <div className="mt-5 flex gap-2">{actions}</div>}
            </>)}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---- Hộp thoại gọi bằng hàm: await confirmDialog({...}) / await promptDialog({...}) ---- */
let show = null;
export function confirmDialog({ title, text, ok = "Đồng ý", cancel = "Huỷ", danger }) {
  return new Promise((resolve) => show ? show({ kind: "confirm", title, text, ok, cancel, danger, resolve }) : resolve(window.confirm(text)));
}
export function promptDialog({ title, text, placeholder, ok = "Lưu", cancel = "Huỷ", value = "" }) {
  return new Promise((resolve) => show ? show({ kind: "prompt", title, text, placeholder, ok, cancel, value, resolve }) : resolve(window.prompt(text, value)));
}

export function DialogHost() {
  const [d, setD] = useState(null);
  const [val, setVal] = useState("");
  useEffect(() => { show = (x) => { setVal(x.value || ""); setD(x); }; return () => { show = null; }; }, []);
  const done = (r) => { d?.resolve(r); setD(null); };
  return (
    <Modal open={!!d} onClose={() => done(d?.kind === "prompt" ? null : false)} title={d?.title}
      actions={<>
        <button onClick={() => done(d.kind === "prompt" ? null : false)} className="btn btn-ghost flex-1">{d?.cancel}</button>
        <button onClick={() => done(d.kind === "prompt" ? val.trim() || null : true)} disabled={d?.kind === "prompt" && !val.trim()} className={`btn flex-1 ${d?.danger ? "btn-danger" : "btn-primary"}`}>{d?.ok}</button>
      </>}>
      {d?.text && <p>{d.text}</p>}
      {d?.kind === "prompt" && <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => e.key === "Enter" && val.trim() && done(val.trim())} placeholder={d.placeholder} className="field mt-3" />}
    </Modal>
  );
}
