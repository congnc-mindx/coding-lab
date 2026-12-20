import { estimateSession } from "./progress";

// Lớp "đang học": đã khai giảng và chưa qua buổi cuối.
export const todayISO = () => new Date().toLocaleDateString("sv-SE");
export const isStarted = (c) => !!c?.startDate && c.startDate <= todayISO();
export const isFinished = (c) => estimateSession(c).finished;
export const isActive = (c) => isStarted(c) && !isFinished(c);
// Hiện với học sinh: đang học và không bị ẩn.
export const isVisible = (c) => !!c && !c.hidden && isActive(c);
