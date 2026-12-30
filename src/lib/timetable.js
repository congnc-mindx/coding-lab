// Lịch dạy của mọi lớp theo ngày, và các cặp buổi trùng giờ.
import { lessonMinutes } from "./assign";
import { CLASS_CHECKPOINTS } from "./constants";
import { sessionDatesOf } from "./progress";

const mins = (t) => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
export const hhmm = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
export const checkpointAt = (n) => CLASS_CHECKPOINTS.find((c) => c.session === n);

// Các buổi học trong khoảng [from, to] (yyyy-mm-dd), xếp theo ngày giờ.
export function lessonsBetween(classes, from, to) {
  const out = [];
  classes.forEach((cls) => {
    const dates = sessionDatesOf(cls);
    dates.forEach((date, i) => {
      if (date < from || date > to) return;
      const start = mins(cls.startTime);
      out.push({ key: `${cls.id}-${i}`, cls, date, n: i + 1, total: dates.length, start, end: start === null ? null : start + lessonMinutes(cls), cp: checkpointAt(i + 1) });
    });
  });
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.start ?? 9999) - (b.start ?? 9999) || a.cls.code.localeCompare(b.cls.code));
}

// Hai buổi cùng ngày có giờ chồng lên nhau. Nối tiếp nhau (18:00 hết, 18:00 bắt đầu) không tính là trùng.
export function conflictsOf(lessons) {
  const out = [];
  lessons.forEach((a, i) => lessons.slice(i + 1).forEach((b) => {
    if (a.date === b.date && a.start !== null && b.start !== null && a.start < b.end && b.start < a.end) out.push([a, b]);
  }));
  return out;
}
