import { estimateSession, sessionDatesOf } from "./progress";
import { todayISO } from "./schedule";

export { todayISO };
// Đã khai giảng: tới ngày buổi 1 (hoặc ngày khai giảng nếu chưa có lịch).
export const isStarted = (c) => { const first = sessionDatesOf(c)[0] || c?.startDate; return !!first && first <= todayISO(); };
// Đã xong: qua ngày buổi cuối (buổi 14).
export const isFinished = (c) => estimateSession(c).finished;
// Tiến độ của lớp (khác với ẩn / hiện do quản trị đặt).
export const statusOf = (c) => (isFinished(c) ? "finished" : isStarted(c) ? "active" : "upcoming");
export const isActive = (c) => isStarted(c) && !isFinished(c);
export const isVisible = (c) => !!c && !c.hidden && isActive(c);
