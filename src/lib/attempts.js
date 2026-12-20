// Các ca làm bài học thử trên máy này (để giáo viên lấy điểm viết phiếu đánh giá trải nghiệm).
const KEY = "lm-trial-attempts";
export function listAttempts() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
export function saveAttempt(a) {
  try { localStorage.setItem(KEY, JSON.stringify([{ ...a, at: Date.now() }, ...listAttempts()].slice(0, 20))); } catch { /* đầy */ }
}
