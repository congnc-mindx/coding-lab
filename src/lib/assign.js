// Tự giao đề theo lực học: mỗi buổi kiểm tra chọn đề cùng môn + khoá + buổi, ưu tiên độ khó hợp lực học.
// Đề tự mở trong đúng ngày buổi kiểm tra (theo lịch Salary Tracker); quản trị vẫn bật "Mở ngay" được.
import { CLASS_CHECKPOINTS, checkpointOf, strengthOf } from "./constants";
import { sessionDatesOf } from "./progress";

export function pickExam(exams, cls, cp) {
  const pool = exams.filter((e) => e.group === cls.group && e.checkpoint === cp && (!e.level || !cls.level || e.level === cls.level));
  if (!pool.length) return null;
  const want = strengthOf(cls.strength).suggest;
  const rank = { [want]: 0, medium: 1, easy: 2, hard: 3 };
  return [...pool].sort((a, b) => (rank[a.difficulty] ?? 4) - (rank[b.difficulty] ?? 4) || a.title.localeCompare(b.title))[0];
}

export function windowOf(cls, cp) {
  const n = checkpointOf(cp)?.session;
  const d = n ? sessionDatesOf(cls)[n - 1] : null;
  if (!d) return { openAt: null, closeAt: null };
  const start = new Date(`${d}T00:00:00`).getTime();
  return { openAt: start, closeAt: start + 86400000 };
}

// Tăng khi đổi cấu trúc bản đề gửi học sinh (vd. thêm mã chấm tự động) để các lớp được ghi lại đề.
export const PAPER_VERSION = 2;

export const isOpenNow = (a, now = Date.now()) => !!a?.examId && (a.open || (a.openAt && now >= a.openAt && now < a.closeAt));

// Danh sách thay đổi cần ghi để lớp khớp với lực học / ngân hàng đề / lịch hiện tại.
export function planAssignments(cls, exams) {
  const out = [];
  CLASS_CHECKPOINTS.forEach((cp) => {
    const cur = cls.assignments?.[cp.id] || {};
    const mode = cur.mode === "manual" || cur.mode === "none" ? cur.mode : "auto";
    const exam = mode === "auto" ? pickExam(exams, cls, cp.id) : mode === "manual" ? exams.find((e) => e.id === cur.examId) || null : null;
    const win = windowOf(cls, cp.id);
    const next = exam ? { examId: exam.id, mode, open: !!cur.open, openAt: win.openAt, closeAt: win.closeAt, ver: exam.updatedAt || 0, pv: PAPER_VERSION } : null;
    const same = next ? cur.examId === next.examId && cur.mode === next.mode && cur.openAt === next.openAt && cur.closeAt === next.closeAt && (cur.ver || 0) === next.ver && cur.pv === next.pv : !cur.examId;
    if (!same) out.push({ cp: cp.id, exam, meta: next, mode });
  });
  return out;
}
