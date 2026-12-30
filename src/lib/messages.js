// Mẫu tin nhắn gửi nhóm lớp: các ô trong ngoặc vuông được điền từ dữ liệu lớp.
import { lessonMinutes } from "./assign";
import { CLASS_CHECKPOINTS } from "./constants";
import { buildGradebook } from "./gradebook";
import { dateOfSession, estimateSession } from "./progress";
import { hhmm } from "./timetable";

export const DEFAULT_MESSAGES = [
  { id: "remind", title: "Nhắc buổi kiểm tra", body: "Lớp [Mã lớp] có bài kiểm tra [Buổi kiểm tra] vào [Ngày kiểm tra], lúc [Giờ học].\n\nChuẩn bị: xem lại sách bài học 2 buổi gần nhất, mang theo laptop và sạc.\nVào phòng làm bài tại: [Link lớp]" },
  { id: "makeup", title: "Nhắc làm bù", body: "Lớp [Mã lớp] còn các bạn chưa có điểm bài kiểm tra:\n[Chưa có điểm]\n\nCác bạn liên hệ để sắp xếp buổi làm bù." },
  { id: "final", title: "Chuẩn bị thuyết trình buổi 14", body: "Lớp [Mã lớp] thuyết trình sản phẩm cuối khoá vào [Ngày buổi 14], lúc [Giờ học].\n\nYêu cầu sản phẩm, hướng dẫn làm slides và thứ tự thuyết trình: [Link lớp]\nGửi tên dự án, link slides và link sản phẩm trước buổi 14." },
  { id: "weekly", title: "Nhắc lịch học", body: "Lớp [Mã lớp] ([Môn]) học buổi [Buổi tới] vào [Ngày buổi tới], lúc [Giờ học], cơ sở [Cơ sở].\nTài liệu của lớp: [Link lớp]" },
];

export const FIELDS = ["Mã lớp", "Môn", "Cơ sở", "Giờ học", "Link lớp", "Buổi tới", "Ngày buổi tới", "Buổi kiểm tra", "Ngày kiểm tra", "Ngày buổi 14", "Chưa có điểm"];

const long = (d) => (d ? d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" }) : "");

export function valuesFor(cls, students) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const { total } = estimateSession(cls);
  let next = 0;
  for (let n = 1; n <= total && !next; n++) if (dateOfSession(cls, n) >= today) next = n;
  const cp = CLASS_CHECKPOINTS.find((c) => cls.assignments?.[c.id]?.examId && dateOfSession(cls, c.session) >= today);
  const t = /^(\d{1,2}):(\d{2})/.exec(cls.startTime || ""); const start = t ? +t[1] * 60 + +t[2] : null;
  const book = students ? buildGradebook(cls, students) : null;
  const missing = book?.rows.filter((r) => r.missing.length).map((r) => `- ${r.name}: ${r.missing.map((c) => c.label.toLowerCase()).join(", ")}`).join("\n");
  return {
    "Mã lớp": cls.code, "Môn": cls.group, "Cơ sở": cls.campus,
    "Giờ học": start === null ? "" : `${hhmm(start)} – ${hhmm(start + lessonMinutes(cls))}`,
    "Link lớp": `${window.location.origin}${window.location.pathname}#/lop/${cls.id}`,
    "Buổi tới": next ? String(next) : "", "Ngày buổi tới": next ? long(dateOfSession(cls, next)) : "",
    "Buổi kiểm tra": cp ? cp.label.toLowerCase() : "", "Ngày kiểm tra": cp ? long(dateOfSession(cls, cp.session)) : "",
    "Ngày buổi 14": long(dateOfSession(cls, 14)),
    "Chưa có điểm": missing || "",
  };
}

// Ô chưa có dữ liệu thì giữ nguyên trong ngoặc để thấy ngay chỗ cần điền tay.
export function fillMessage(body, values) {
  const empty = new Set();
  const text = String(body || "").replace(/\[([^[\]\n]+)\]/g, (all, k) => {
    if (!FIELDS.includes(k)) return all;
    if (!values[k]) { empty.add(k); return all; }
    return values[k];
  });
  return { text, empty: [...empty] };
}
