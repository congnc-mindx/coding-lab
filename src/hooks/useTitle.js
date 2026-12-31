import { useEffect } from "react";

// Tiêu đề tab. Trang nào cần tiêu đề riêng thì gọi useTitle; rời trang đó thì trả về tiêu đề chung.
let base = document.title;

export function setBaseTitle(next) {
  if (document.title === base) document.title = next; // đang ở trang có tiêu đề riêng thì không ghi đè
  base = next;
}

export default function useTitle(title) {
  useEffect(() => {
    if (!title) return;
    document.title = title;
    return () => { document.title = base; };
  }, [title]);
}
