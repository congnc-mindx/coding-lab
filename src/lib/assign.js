// Tự giao đề theo lực học: mỗi buổi kiểm tra chọn đề cùng môn + khoá + buổi, ưu tiên độ khó hợp lực học.
// Đề tự mở trong đúng ngày buổi kiểm tra (theo lịch Salary Tracker); quản trị vẫn bật "Mở ngay" được.
import { CLASS_CHECKPOINTS, checkpointOf, strengthOf } from "./constants";
import { sessionDatesOf } from "./progress";

// Đề Scratch Intensive theo giáo trình cũ (trước Micro:bit): không tự giao nữa, vẫn giữ để xem và chấm bài đã nộp.
export const RETIRED_EXAMS = new Set(["si-checkpoint-1", "si-checkpoint-2", "si-checkpoint-1-easy", "si-checkpoint-2-easy"]);

export function pickExam(exams, cls, cp) {
  const pool = exams.filter((e) => !RETIRED_EXAMS.has(e.id) && e.group === cls.group && e.checkpoint === cp && (!e.level || !cls.level || e.level === cls.level));
  if (!pool.length) return null;
  const want = strengthOf(cls.strength).suggest;
  const rank = { [want]: 0, medium: 1, easy: 2, hard: 3 };
  return [...pool].sort((a, b) => (rank[a.difficulty] ?? 4) - (rank[b.difficulty] ?? 4) || a.title.localeCompare(b.title))[0];
}

// Thời lượng 1 buổi học (phút): lấy từ Salary Tracker, không có thì mặc định 120 phút.
export function lessonMinutes(cls) {
  if (cls.durationMin) return cls.durationMin;
  const m = /^(\d{1,2}):(\d{2})/.exec(cls.endTime || ""); const s = /^(\d{1,2}):(\d{2})/.exec(cls.startTime || "");
  if (m && s) { const d = (+m[1] * 60 + +m[2]) - (+s[1] * 60 + +s[2]); if (d > 0) return d; }
  return 120;
}
export const LOBBY_AFTER = 60; // phòng chờ đóng sau khi hết giờ học (phút)

// Khung giờ buổi kiểm tra theo lịch Salary Tracker: phòng chờ mở đúng giờ vào học, đóng sau giờ tan học.
// Lớp chưa có giờ học thì mở cả ngày.
export function windowOf(cls, cp) {
  const n = checkpointOf(cp)?.session;
  const d = n ? sessionDatesOf(cls)[n - 1] : null;
  if (!d) return { openAt: null, closeAt: null };
  const t = /^(\d{1,2}):(\d{2})/.exec(cls.startTime || "");
  if (!t) { const start = new Date(`${d}T00:00:00`).getTime(); return { openAt: start, closeAt: start + 86400000 }; }
  const start = new Date(`${d}T${t[1].padStart(2, "0")}:${t[2]}:00`).getTime();
  return { openAt: start, closeAt: start + (lessonMinutes(cls) + LOBBY_AFTER) * 60000, startAt: start };
}

// Giờ mở đề buổi 14 của một nhóm (môn robot): tính theo lịch hiện tại, không có lịch thì dùng giờ đã lưu.
export function teamAssignment(cls, t) {
  const w = windowOf(cls, "s14");
  return { examId: t.examId, openAt: w.openAt || t.openAt, closeAt: w.closeAt || t.closeAt, info: { title: t.examTitle } };
}

// Tăng khi đổi cấu trúc bản đề gửi học sinh (vd. thêm mã chấm tự động) để các lớp được ghi lại đề.
export const PAPER_VERSION = 4;

export const isOpenNow = (a, now = Date.now()) => !!a?.examId && (a.open || (a.openAt && now >= a.openAt && now < a.closeAt));

// Phòng làm bài đã được quản trị bấm Bắt đầu và còn hạn.
export const roomLive = (room, now = Date.now()) => !!room?.startedAt && (!room.until || now < room.until);

// Danh sách thay đổi cần ghi để lớp khớp với lực học / ngân hàng đề / lịch hiện tại.
export function planAssignments(cls, exams) {
  const out = [];
  CLASS_CHECKPOINTS.forEach((cp) => {
    const cur = cls.assignments?.[cp.id] || {};
    const mode = cur.mode === "manual" || cur.mode === "none" ? cur.mode : "auto";
    const win = windowOf(cls, cp.id);
    // Lớp đã tới giờ kiểm tra bằng đề cũ thì giữ nguyên đề đó, để kết quả và bài đã nộp không bị lệch.
    const keep = mode === "auto" && RETIRED_EXAMS.has(cur.examId) && win.openAt && win.openAt <= Date.now() ? exams.find((e) => e.id === cur.examId) : null;
    const exam = keep || (mode === "auto" ? pickExam(exams, cls, cp.id) : mode === "manual" ? exams.find((e) => e.id === cur.examId) || null : null);
    const next = exam ? { examId: exam.id, mode, open: !!cur.open, openAt: win.openAt, closeAt: win.closeAt, ver: exam.updatedAt || 0, pv: PAPER_VERSION } : null;
    const same = next ? cur.examId === next.examId && cur.mode === next.mode && cur.openAt === next.openAt && cur.closeAt === next.closeAt && (cur.ver || 0) === next.ver && cur.pv === next.pv : !cur.examId;
    if (!same) out.push({ cp: cp.id, exam, meta: next, mode });
  });
  return out;
}
