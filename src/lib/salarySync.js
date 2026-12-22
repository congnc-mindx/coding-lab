// Chuyển dữ liệu lớp của salary-tracker (users/{uid}/courses) sang lớp công khai.
// Chỉ lấy thông tin lớp; tuyệt đối không mang dữ liệu lương, nhận xét học sinh.
const DEFAULT_CATALOG = [
  ["Scratch", ["SB", "SA", "SI"]],
  ["Game Maker", ["GB", "GA", "GI"]],
  ["Python", ["PTB", "PTA", "PTI"]],
  ["JavaScript", ["JSB", "JSA", "JSI"]],
  ["Computer Science", ["CSB", "CSA", "CSI"]],
  ["PRE", ["PREB", "PREA", "PREI"]],
  ["ARM", ["ARM"]],
].map(([name, codes]) => ({ name, category: /^(PRE|ARM)/.test(codes[0]) ? "robotics" : "coding", subjects: codes.map((code) => ({ id: code, code })) }));

const LEVEL_BY_SUFFIX = { B: "basic", A: "advanced", I: "intensive" };

export function cleanCode(code) {
  return String(code || "").trim().toUpperCase().split("-").filter((x) => !["C4K", "ROB"].includes(x)).join("-");
}

function flat(catalog) {
  return (catalog?.length ? catalog : DEFAULT_CATALOG).flatMap((g) =>
    (g.subjects || []).map((s) => ({ ...s, group: g.name, category: g.category })),
  );
}

import { buildSessionDates } from "./schedule";

export function mapCourse(course, catalog, holidays = []) {
  const subjects = flat(catalog);
  const code = cleanCode(course.code);
  let subject = subjects.find((s) => s.id === course.subject) || subjects.find((s) => s.code === String(course.subject || "").toUpperCase());
  if (!subject) {
    const hits = subjects.filter((s) => [s.code, ...(s.aliases || [])].some((t) => new RegExp(`(?:^|[\\s_-])${t}(?=\\d)`).test(code) || code.startsWith(t)));
    subject = hits.sort((a, b) => b.code.length - a.code.length)[0];
  }
  const subjectCode = subject?.code || "";
  const level = LEVEL_BY_SUFFIX[subjectCode.slice(-1)] || "";
  return {
    sourceId: course.id,
    // Lớp lên khoá (vd JSB → JSA): Salary Tracker tạo lớp mới, ghi previousCourseId = lớp cũ.
    previousId: course.previousCourseId ? encodeURIComponent(course.previousCourseId) : "",
    code,
    group: subject?.group === "Game" ? "Game Maker" : subject?.group || "Khác",
    subjectCode,
    level,
    // Nhóm môn bên Salary Tracker: "coding" hoặc "robotics" (PRE, ARM...)
    category: subject?.category || (/^(PRE|ARM)/.test(subjectCode || code) ? "robotics" : "coding"),
    campus: course.campus || "",
    weekday: course.weekday ?? null,
    startTime: course.startTime || "",
    // Giờ kết thúc / thời lượng buổi (nếu Salary Tracker có), dùng để mở phòng chờ làm bài đúng giờ học.
    endTime: course.endTime || "",
    durationMin: Number(course.durationMin || course.duration || course.sessionMinutes) || 0,
    startDate: course.startDate || "",
    totalSessions: Number(course.totalSessions) || 14,
    sessionDates: buildSessionDates({ ...course, sourceId: course.id }, holidays),
  };
}

export const ADMIN_DEFAULTS = {
  strength: "average",
  hidden: false,
  slidesUrl: "",
  productUrl: "",
  resourceUrl: "",
  noteForStudents: "",
  assignments: {},
};
