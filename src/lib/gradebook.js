// Sổ điểm một lớp: điểm thang 10 của từng buổi kiểm tra, trung bình và tình trạng.
import { CLASS_CHECKPOINTS } from "./constants";
import { dateOfSession } from "./progress";

export const PASS = 5;
export const score1 = (v) => (typeof v === "number" ? String(Math.round(v * 10) / 10) : "");

export function buildGradebook(cls, students) {
  const now = Date.now();
  // Buổi có giao đề, hoặc đã có điểm, mới thành cột.
  const cols = CLASS_CHECKPOINTS.filter((c) => cls.assignments?.[c.id]?.examId || students.some((s) => typeof s.scores?.[c.id] === "number"))
    .map((c) => {
      const close = cls.assignments?.[c.id]?.closeAt; const day = dateOfSession(cls, c.session);
      return { ...c, past: close ? close < now : !!day && day.getTime() + 86400000 < now };
    });
  const rows = students.filter((s) => s.name).map((s) => {
    const got = cols.map((c) => s.scores?.[c.id]).filter((v) => typeof v === "number");
    const avg = got.length ? got.reduce((t, v) => t + v, 0) / got.length : null;
    return { id: s.id, name: s.name, scores: s.scores || {}, avg, missing: cols.filter((c) => c.past && typeof s.scores?.[c.id] !== "number") };
  });
  const stats = cols.map((c) => {
    const v = rows.map((r) => r.scores[c.id]).filter((x) => typeof x === "number");
    return { id: c.id, done: v.length, avg: v.length ? v.reduce((t, x) => t + x, 0) / v.length : null };
  });
  return { cols, rows, stats };
}
