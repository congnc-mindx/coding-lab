export const normalize = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
export const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || "").trim());
// Lấy link Canva từ nội dung vừa dán (kể cả khi kèm chữ hoặc thiếu https://). Không phải Canva thì trả về "".
// Firestore Rules cũng kiểm tra đúng các tên miền này.
export function canvaUrl(v) {
  const m = String(v ?? "").match(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)*canva\.(?:com|link|site)\/[^\s"'<>]+)/i);
  if (!m || (m.index > 0 && !/\s/.test(v[m.index - 1]))) return "";
  const url = `https://${m[1].replace(/^[^/]+/, (h) => h.toLowerCase())}`;
  return url.length <= 500 ? url : "";
}
