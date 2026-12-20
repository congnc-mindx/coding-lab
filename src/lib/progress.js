import { buildSessionDates, todayISO } from "./schedule";

// Ngày các buổi: ưu tiên lịch đã đồng bộ từ Salary Tracker (có tính ngày nghỉ).
export const sessionDatesOf = (cls) => (cls?.sessionDates?.length ? cls.sessionDates : buildSessionDates(cls));

export function estimateSession(cls) {
  const dates = sessionDatesOf(cls);
  const total = dates.length || Number(cls?.totalSessions) || 14;
  if (!dates.length) return { session: 0, total, finished: false, started: false };
  const today = todayISO();
  const done = dates.filter((d) => d <= today).length; // số buổi đã tới
  return { session: done, total, started: done > 0, finished: today > dates[dates.length - 1] };
}

export function dateOfSession(cls, n) {
  const d = sessionDatesOf(cls)[n - 1];
  return d ? new Date(`${d}T00:00:00`) : null;
}

export const fmtDate = (d) => (d ? d.toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" }) : "");
