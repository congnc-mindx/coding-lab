import { useEffect } from "react";
import Lenis from "lenis";

let lenis = null;

// Cuộn mượt (Lenis). Vùng tự cuộn bên trong (khung code, terminal, hộp thoại) vẫn cuộn bình thường.
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis = new Lenis({
      autoRaf: true, lerp: 0.12, wheelMultiplier: 1,
      prevent: (node) => {
        if (!(node instanceof HTMLElement)) return false;
        if (node.dataset.lenisPrevent !== undefined || node.tagName === "TEXTAREA") return true;
        const st = getComputedStyle(node);
        return (/(auto|scroll)/.test(st.overflowY) && node.scrollHeight > node.clientHeight + 1) || (/(auto|scroll)/.test(st.overflowX) && node.scrollWidth > node.clientWidth + 1);
      },
    });
    return () => { lenis?.destroy(); lenis = null; };
  }, []);
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -72 });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: "smooth" });
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0);
  else window.scrollTo({ top: 0 });
}
