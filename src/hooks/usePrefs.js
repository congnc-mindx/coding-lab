import { useEffect, useState } from "react";

const read = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* riêng tư */ } };

export function useBigText() {
  const [big, setBig] = useState(() => read("lm-big", false));
  useEffect(() => { document.documentElement.classList.toggle("big-text", big); write("lm-big", big); }, [big]);
  return [big, setBig];
}

export function getRecent() { return read("lm-recent", []); }
export function pushRecent(cls, replaceId) {
  const list = getRecent().filter((c) => c.id !== cls.id && c.id !== replaceId);
  list.unshift({ id: cls.id, code: cls.code, group: cls.group, level: cls.level });
  write("lm-recent", list.slice(0, 4));
}
