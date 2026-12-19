// Ước tính buổi học hiện tại theo lịch tuần (1 buổi/tuần).
// Lịch chính xác (nghỉ, dạy bù) nằm ở salary-tracker; ở đây chỉ để gợi ý.
export function estimateSession(cls, now = new Date()) {
  if (!cls?.startDate) return { session: 0, total: cls?.totalSessions || 14, finished: false, started: false };
  const total = Number(cls.totalSessions) || 14;
  const start = new Date(`${cls.startDate}T00:00:00`);
  const days = Math.floor((now - start) / 86400000);
  if (days < 0) return { session: 0, total, finished: false, started: false, startsIn: -days };
  const raw = Math.floor(days / 7) + 1;
  return { session: Math.min(raw, total), total, finished: raw > total, started: true };
}

export function dateOfSession(cls, n) {
  if (!cls?.startDate || !n) return null;
  const d = new Date(`${cls.startDate}T00:00:00`);
  d.setDate(d.getDate() + (n - 1) * 7);
  return d;
}

export const fmtDate = (d) => (d ? d.toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" }) : "");
