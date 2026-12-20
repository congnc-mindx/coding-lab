// Lịch buổi học tính giống Salary Tracker: buổi 1 là ngày đúng thứ đầu tiên từ ngày khai giảng,
// mỗi tuần 1 buổi, gặp ngày nghỉ thì lùi buổi sang tuần sau.
const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

function postponed(date, courseId, holidays) {
  const hit = holidays.filter((h) => date >= h.startDate && date <= h.endDate && ((h.kind ? h.kind === "personal" : h.applyTo === "all") || h.applyTo === courseId));
  if (!hit.length) return false;
  if (hit.some((h) => !(h.kind ? h.kind === "personal" : h.applyTo === "all"))) return true; // lớp nghỉ
  const key = `${courseId}:${date}`;
  const h = hit.find((x) => x.decisions?.[key] !== "covered") || hit[0];
  return (h.decisions?.[key] || "postpone") === "postpone";
}

export function buildSessionDates(course, holidays = []) {
  if (!course?.startDate || course.weekday == null || course.weekday === "") return [];
  const total = Number(course.totalSessions) || 14;
  let cur = parse(course.startDate);
  cur = addDays(cur, (Number(course.weekday) - cur.getDay() + 7) % 7);
  const out = [];
  for (let guard = 0; out.length < total && guard < total + 200; guard++) {
    const iso = toISO(cur);
    if (!postponed(iso, course.sourceId || course.id, holidays)) out.push(iso);
    cur = addDays(cur, 7);
  }
  return out;
}

export const todayISO = () => toISO(new Date());
