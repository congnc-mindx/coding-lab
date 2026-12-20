// Chế độ xem thử: tài khoản quản trị xem trang học sinh như thật,
// thấy cả lớp ẩn / chưa khai giảng và mở được đề đang khoá. Học sinh không bị ảnh hưởng.
const KEY = "lm-preview";
const TTL = 6 * 3600 * 1000;
export function isPreview() {
  try { const t = Number(localStorage.getItem(KEY)); return t > 0 && Date.now() - t < TTL; } catch { return false; }
}
export function startPreview() { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* riêng tư */ } }
export function stopPreview() { try { localStorage.removeItem(KEY); } catch { /* riêng tư */ } }
