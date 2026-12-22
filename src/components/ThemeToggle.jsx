import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";

const isDark = () => document.documentElement.classList.contains("dark");

// Nút chuyển sáng / tối, lưu lựa chọn trên máy.
export default function ThemeToggle({ className = "", label = false }) {
  const [dark, setDark] = useState(isDark);
  useEffect(() => {
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const on = (e) => { if (!localStorage.getItem("lm-theme")) { document.documentElement.classList.toggle("dark", e.matches); setDark(e.matches); } };
    mq.addEventListener("change", on); return () => mq.removeEventListener("change", on);
  }, []);
  const flip = () => {
    const next = !dark; const root = document.documentElement;
    root.classList.add("theme-anim"); root.classList.toggle("dark", next);
    try { localStorage.setItem("lm-theme", next ? "dark" : "light"); } catch { /* ẩn danh */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", next ? "#0E1014" : "#FFF8EE");
    setDark(next); setTimeout(() => root.classList.remove("theme-anim"), 400);
  };
  return (
    <button type="button" onClick={flip} aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} title={dark ? "Giao diện sáng" : "Giao diện tối"}
      className={`inline-flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-2 text-ink-soft transition hover:border-ink hover:text-ink ${className}`}>
      <span className="relative grid h-4 w-4 place-items-center overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={dark ? "m" : "s"} initial={{ y: 14, rotate: -90, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} exit={{ y: -14, rotate: 90, opacity: 0 }} transition={{ duration: 0.25 }} className="absolute">
            {dark ? <Moon size={16} /> : <Sun size={16} />}
          </motion.span>
        </AnimatePresence>
      </span>
      {label && <span className="text-sm font-semibold">{dark ? "Giao diện tối" : "Giao diện sáng"}</span>}
    </button>
  );
}
