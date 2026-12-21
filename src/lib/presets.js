// Mẫu link theo mã môn (GB, PTB, CSB...): lớp nào để trống link thì dùng link của mẫu.
export const LINK_KEYS = ["slidesUrl", "productUrl", "resourceUrl"];
export const presetKey = (c) => (c?.subjectCode || String(c?.code || "").toUpperCase().match(/^[A-Z]+/)?.[0] || "").toUpperCase();
export function withPreset(cls, presets) {
  const p = presets?.[presetKey(cls)] || {};
  const out = { ...cls };
  LINK_KEYS.forEach((k) => { if (!out[k] && p[k]) out[k] = p[k]; });
  return out;
}

// Môn nào cũng thuyết trình cuối khoá, trừ PTB và CSB (thi điểm, xếp hạng → dẫn tới Coding Showdown).
export const SHOWDOWN_URL = "https://coding-showdown-arena.vercel.app/";
export const NO_PRESENTATION = ["PTB", "CSB"];
// eslint-disable-next-line no-unused-vars
export function hasPresentation(cls, presets) {
  return !NO_PRESENTATION.includes(presetKey(cls));
}
