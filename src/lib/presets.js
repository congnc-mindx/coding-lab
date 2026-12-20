// Mẫu link theo mã môn (GB, PTB, CSB...): lớp nào để trống link thì dùng link của mẫu.
export const LINK_KEYS = ["slidesUrl", "productUrl", "resourceUrl"];
export const presetKey = (c) => (c?.subjectCode || String(c?.code || "").toUpperCase().match(/^[A-Z]+/)?.[0] || "").toUpperCase();
export function withPreset(cls, presets) {
  const p = presets?.[presetKey(cls)] || {};
  const out = { ...cls };
  LINK_KEYS.forEach((k) => { if (!out[k] && p[k]) out[k] = p[k]; });
  return out;
}

// Môn không thuyết trình cuối khoá (mặc định Python, Computer Science) → dẫn tới Coding Showdown.
export const SHOWDOWN_URL = "https://coding-showdown-arena.vercel.app/";
export function hasPresentation(cls, presets) {
  const key = presetKey(cls);
  const v = presets?.[key]?.presentation;
  if (typeof v === "boolean") return v;
  return !(key.startsWith("PT") || key.startsWith("CS"));
}
