import { useEffect, useRef, useState } from "react";

// Chống gian lận khi làm đề: đếm số lần rời trang (chuyển tab, mở ứng dụng khác, thoát toàn màn hình).
// Trình duyệt không cho web chặn mở tab khác, nên mỗi lần rời trang sẽ bị ghi lại và gửi kèm bài làm.
export default function useExamGuard(key, active, onLeave) {
  const [count, setCount] = useState(() => Number(sessionStorage.getItem(key)) || 0);
  const [away, setAway] = useState(false);
  const last = useRef(0);
  const cb = useRef(onLeave);
  cb.current = onLeave;

  useEffect(() => { if (!active) setAway(false); }, [active]);

  useEffect(() => {
    if (!active) return;
    const leave = () => {
      const t = Date.now();
      if (t - last.current < 1500) return; // blur + visibilitychange cùng lúc chỉ tính 1 lần
      last.current = t;
      setCount((c) => { const n = c + 1; sessionStorage.setItem(key, String(n)); cb.current?.(n); return n; });
      setAway(true);
    };
    const onVis = () => document.hidden && leave();
    // Bấm vào khung xem trang web của bài làm (iframe) cũng làm cửa sổ mất focus: không tính là rời trang.
    const onBlur = () => setTimeout(() => { if (!document.hidden && document.activeElement?.tagName === "IFRAME") return; leave(); }, 0);
    const onFs = () => !document.fullscreenElement && leave();
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [active, key]);

  const back = () => { setAway(false); document.documentElement.requestFullscreen?.().catch(() => {}); };
  const close = () => setAway(false);
  return { count, away, back, close };
}
