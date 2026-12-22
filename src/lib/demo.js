import trialPython from "../../exams/python-trial.json";
import csb from "../../exams/csb-checkpoints.json";
import trialCs from "../../exams/cs-trial.json";
import ptb from "../../exams/ptb-checkpoints.json";
import gb from "../../exams/gb-checkpoints.json";
import more from "../../exams/more-checkpoints.json";
import ptjs from "../../exams/pt-js-checkpoints.json";

const iso = (offsetWeeks) => {
  const d = new Date();
  d.setDate(d.getDate() - offsetWeeks * 7 - 1);
  return d.toISOString().slice(0, 10);
};

export const DEMO_COURSES = [
  { id: "c1", code: "PTB17", subject: "PTB", campus: "Minh Khai", startDate: iso(4), startTime: "18:00", weekday: 2, totalSessions: 14 },
  { id: "c2", code: "SB24", subject: "SB", campus: "Long Biên", startDate: iso(8), startTime: "09:00", weekday: 6, totalSessions: 14 },
  { id: "c3", code: "GA08", subject: "GA", campus: "Ocean Park", startDate: iso(12), startTime: "14:00", weekday: 0, totalSessions: 14 },
  { id: "c4", code: "JSI03", subject: "JSI", campus: "Nguyễn Văn Cừ", startDate: iso(1), startTime: "19:30", weekday: 4, totalSessions: 14 },
  { id: "c5", code: "CSB11", subject: "CSB", campus: "Minh Khai", startDate: iso(16), startTime: "17:30", weekday: 3, totalSessions: 14 },
  { id: "c7", code: "ARM02", subject: "ARM", campus: "Ocean Park", startDate: iso(11), startTime: "15:00", weekday: 0, totalSessions: 14 },
  // Lớp lên khoá: JSB02 đã xong, lên JSA02 (Salary Tracker ghi previousCourseId).
  { id: "c8", code: "JSB02", subject: "JSB", campus: "Minh Khai", startDate: iso(18), startTime: "19:30", weekday: 5, totalSessions: 14 },
  { id: "c9", code: "JSA02", subject: "JSA", campus: "Minh Khai", startDate: iso(2), startTime: "19:30", weekday: 5, totalSessions: 14, previousCourseId: "c8" },
  { id: "c6", code: "PREB05", subject: "PREB", campus: "Long Biên", startDate: iso(-1), startTime: "08:00", weekday: 6, totalSessions: 14 },
];

export const DEMO_EXAMS = [
  ...trialPython,
  ...trialCs,
  ...ptb,
  ...gb,
  ...more,
  ...ptjs,
  ...csb,
  {
    id: "e1", title: "Máy tính tiền trà sữa", group: "Python", level: "basic", checkpoint: "s5", difficulty: "easy", durationMin: 45, attachmentUrl: "",
    content: "## Đề bài\nViết chương trình hỏi **tên** và **số ly trà sữa** muốn mua, mỗi ly 25.000đ.\n\n1. In lời chào kèm tên.\n2. In tổng tiền phải trả.\n3. Nếu mua từ 3 ly trở lên, giảm 10%.\n\n> Gợi ý: dùng `input()`, `int()` và `if`.\n\n## Nộp bài\nLưu file tên `ten-cua-ban.py` và nộp theo hướng dẫn trên lớp.",
  },
  {
    id: "e2", title: "Trò chơi đoán số", group: "Python", level: "basic", checkpoint: "s5", difficulty: "hard", durationMin: 60, attachmentUrl: "",
    content: "## Đề bài\nMáy nghĩ một số từ 1 đến 100. Người chơi đoán đến khi đúng.\n\n- Mỗi lần đoán, in **To quá** / **Nhỏ quá**.\n- Đếm số lần đoán.\n- Giới hạn 7 lượt, hết lượt thì thua.\n\n| Mức | Yêu cầu |\n|---|---|\n| Cơ bản | Đoán đúng là thắng |\n| Thêm điểm | Hỏi chơi lại |",
  },
  {
    id: "e4", title: "Test đầu vào Scratch", group: "Scratch", level: "basic", checkpoint: "trial", difficulty: "easy", durationMin: 30, attachmentUrl: "",
    content: "### Câu 1 (1đ)\nKhối lệnh nào dùng để bắt đầu chương trình khi bấm lá cờ xanh?\n- [x] Khi bấm vào lá cờ xanh\n- [ ] Khi bấm phím cách\n- [ ] Lặp lại mãi mãi\n\n### Câu 2 (1đ)\nKhối “di chuyển 10 bước” nằm ở nhóm lệnh nào?\n- [ ] Hiển thị\n- [x] Chuyển động\n- [ ] Âm thanh",
  },
  {
    id: "e3", title: "Bé mèo đi tìm cá", group: "Scratch", level: "basic", checkpoint: "s9", difficulty: "medium", durationMin: 45, attachmentUrl: "",
    content: "## Đề bài\nLàm trò chơi điều khiển mèo bằng phím mũi tên để ăn cá.\n\n1. Cá xuất hiện ở vị trí ngẫu nhiên.\n2. Ăn được cá thì **+1 điểm**.\n3. Có đồng hồ đếm ngược 30 giây.",
  },
];
