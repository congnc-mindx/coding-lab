export const normalize = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().trim();
export const isUrl = (v) => /^https?:\/\/\S+$/i.test(String(v || "").trim());
// Tên dự án: viết hoa chữ cái đầu tiên, còn lại chữ thường.
export const sentenceCase = (v) => { const s = String(v ?? "").normalize("NFC").replace(/\s+/g, " ").trim().toLocaleLowerCase("vi"); return s.replace(/\p{L}/u, (c) => c.toLocaleUpperCase("vi")); };
// Lấy link Canva từ nội dung vừa dán (kể cả khi kèm chữ hoặc thiếu https://). Không phải Canva thì trả về "".
// Firestore Rules cũng kiểm tra đúng các tên miền này.
export function canvaUrl(v) {
  const m = String(v ?? "").match(/(?:https?:\/\/)?((?:[a-z0-9-]+\.)*canva\.(?:com|link|site)\/[^\s"'<>]+)/i);
  if (!m || (m.index > 0 && !/\s/.test(v[m.index - 1]))) return "";
  const url = `https://${m[1].replace(/^[^/]+/, (h) => h.toLowerCase())}`;
  return url.length <= 500 ? url : "";
}
// Lấy link sản phẩm từ nội dung vừa dán: trang nào cũng được, luôn lưu dạng https.
// Địa chỉ chỉ mở được trên máy của mình (localhost, 127.0.0.1, 192.168...) thì trả về "".
export function webUrl(v) {
  const s = String(v ?? "").trim();
  const raw = s.match(/https?:\/\/[^\s"'<>]+/i)?.[0] || (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(s) ? `https://${s}` : "");
  try {
    const u = new URL(raw.replace(/^http:/i, "https:"));
    if (u.username || u.password || !/\.[a-z][a-z0-9-]*$/i.test(u.hostname) || /\.(local|localhost)$/i.test(u.hostname)) return "";
    return u.href.length <= 500 ? u.href : "";
  } catch { return ""; } // không phải địa chỉ web: nơi gọi báo lỗi cho người dùng
}
