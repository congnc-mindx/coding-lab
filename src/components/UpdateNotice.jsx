import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { hiddenOn } from "../lib/guide";

// Phát hiện web vừa có bản mới (tên file chính trong index.html đã đổi) để không phải tự tải lại trang.
const FILE = /assets\/index-[\w-]+\.js/;
const mine = [...document.scripts].map((s) => s.src.match(FILE)?.[0]).find(Boolean); // chạy thử trên máy thì không có
const EVERY = 5 * 60000;
const busy = () => !!document.querySelector('[role="dialog"]') || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || "");

/**
 * Trang học sinh: tự lấy bản mới khi chuyển trang hoặc quay lại tab. Trang quản trị: chỉ hiện nút, để không mất nội dung đang sửa.
 * Đang làm bài thì không hiện, không tải lại.
 */
export default function UpdateNotice() {
  const { pathname } = useLocation();
  const [stale, setStale] = useState(false);
  const path = useRef(pathname); const known = useRef(false); const checked = useRef(0);
  const exam = hiddenOn(pathname);
  const auto = !exam && !/^\/admin/.test(pathname) && pathname !== "/hoc-thu/danh-gia";

  useEffect(() => {
    if (!mine) return;
    const check = async () => {
      if (known.current || document.hidden || Date.now() - checked.current < 30000) return;
      checked.current = Date.now();
      try {
        const r = await fetch(`${window.location.pathname}?v=${Date.now()}`, { cache: "no-store" });
        const now = r.ok && (await r.text()).match(FILE)?.[0];
        if (now && now !== mine) { known.current = true; setStale(true); }
      } catch { return; } // mất mạng: lần sau kiểm tra lại
    };
    const gone = () => { known.current = true; setStale(true); }; // file của bản cũ không còn trên máy chủ
    const t = setInterval(check, EVERY);
    document.addEventListener("visibilitychange", check); window.addEventListener("focus", check); window.addEventListener("vite:preloadError", gone);
    check();
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); window.removeEventListener("vite:preloadError", gone); };
  }, []);
  useEffect(() => {
    const moved = path.current !== pathname; path.current = pathname;
    if (stale && auto && (moved || !busy())) window.location.reload();
  }, [stale, auto, pathname]);

  if (!stale || exam) return null;
  return (
    <div role="status" className="no-print fixed bottom-5 left-4 z-[60] flex items-center gap-3 rounded-lg border border-line bg-white py-2 pl-3.5 pr-2 text-sm shadow-chunk-lg">
      <span className="font-semibold">Web có bản mới</span>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-primary !px-3 !py-1.5 !text-sm"><RefreshCw size={14} /> Tải bản mới</button>
    </div>
  );
}
