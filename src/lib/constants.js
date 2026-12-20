export const LEVELS = [
  { id: "basic", label: "Basic", short: "B", color: "var(--color-mint)", hex: "#2F9E6E", soft: "#E6F4EC", desc: "Làm quen, xây nền tảng" },
  { id: "advanced", label: "Advanced", short: "A", color: "var(--color-sky)", hex: "#3A7BD5", soft: "#E7EEF9", desc: "Nâng cao, làm dự án lớn hơn" },
  { id: "intensive", label: "Intensive", short: "I", color: "var(--color-coral)", hex: "#E8590C", soft: "#FDEBDD", desc: "Chuyên sâu, thử thách thật" },
];
export const levelOf = (id) => LEVELS.find((l) => l.id === id) || { id: "", label: "Khác", short: "", color: "var(--color-violet)", hex: "#5E626B", soft: "#EAE6DF" };

export const CHECKPOINTS = [
  { id: "s5", label: "Buổi 5", title: "Checkpoint 1", session: 5, hint: "Kiểm tra lần 1", color: "#2F7DE1" },
  { id: "s9", label: "Buổi 9", title: "Checkpoint 2", session: 9, hint: "Kiểm tra lần 2", color: "#7A4FE0" },
  { id: "s14", label: "Buổi 14", title: "Checkpoint cuối", session: 14, hint: "Kiểm tra cuối khoá", color: "#E0522B" },
  { id: "trial", label: "Học thử", title: "Học thử", session: null, hint: "Đề học thử", color: "#1FA67A" },
];
export const checkpointOf = (id) => CHECKPOINTS.find((c) => c.id === id);
// Học thử là phần riêng, không gắn vào lớp: lớp chỉ có buổi 5, 9, 14.
export const CLASS_CHECKPOINTS = CHECKPOINTS.filter((c) => c.id !== "trial");

export const DIFFICULTIES = [
  { id: "easy", label: "Dễ", color: "#2BD9A6" },
  { id: "medium", label: "Vừa", color: "#FFC83D" },
  { id: "hard", label: "Khó", color: "#FF6B6B" },
];
export const difficultyOf = (id) => DIFFICULTIES.find((d) => d.id === id) || DIFFICULTIES[1];

// Lực học: CHỈ hiển thị trong trang quản trị, không bao giờ lộ ra cho học sinh.
export const STRENGTHS = [
  { id: "weak", label: "Yếu", suggest: "easy", color: "#FF6B6B" },
  { id: "average", label: "Trung bình", suggest: "medium", color: "#FFC83D" },
  { id: "good", label: "Khá", suggest: "hard", color: "#3DB4FF" },
  { id: "great", label: "Giỏi", suggest: "hard", color: "#2BD9A6" },
];
export const strengthOf = (id) => STRENGTHS.find((s) => s.id === id) || STRENGTHS[1];

export const SUBJECT_GROUPS = ["Scratch", "Game Maker", "Python", "JavaScript", "Computer Science", "PRE", "ARM"];
// Tiền tố mã lớp của từng môn; mã khoá = tiền tố + B (Basic) / A (Advanced) / I (Intensive).
export const SUBJECT_PREFIX = { Scratch: "S", "Game Maker": "G", Python: "PT", JavaScript: "JS", "Computer Science": "CS", PRE: "PRE", ARM: "ARM" };
export const LEVEL_SUFFIX = { basic: "B", advanced: "A", intensive: "I" };

export const GROUP_STYLE = {
  Scratch: { mono: "Sc", color: "#D97706" },
  "Game Maker": { mono: "Gm", color: "#7C3AED" },
  Python: { mono: "Py", color: "#2563EB" },
  JavaScript: { mono: "Js", color: "#A16207" },
  "Computer Science": { mono: "Cs", color: "#0F766E" },
  PRE: { mono: "Pr", color: "#059669" },
  ARM: { mono: "Ar", color: "#DC2626" },
};
// Salary Tracker gọi nhóm này là "Game"; trên web hiển thị là Game Maker.
export const normalizeGroup = (g) => (g === "Game" ? "Game Maker" : g);
export const groupStyle = (g) => GROUP_STYLE[g] || { mono: String(g || "?").slice(0, 2), color: "#5E626B" };

// Lựa chọn trong hộp hỏi "Bạn vào CodingLab để làm gì?" (lưu thành sự kiện intent).
export const INTENTS = [
  { id: "class", label: "Vào lớp của mình", color: "#2F7DE1" },
  { id: "trial", label: "Làm bài học thử", color: "#1FA67A" },
  { id: "lib", label: "Tìm tài liệu", color: "#E0A21B" },
  { id: "look", label: "Xem quanh trang", color: "#7A4FE0" },
  { id: "skip", label: "Đóng, không chọn", color: "#9A97A8" },
];

export const EVENT_LABELS = {
  view_class: "Xem lớp",
  open_paper: "Mở đề",
  open_trial: "Mở đề học thử",
  click_slides: "Mở sách bài học",
  click_product: "Xem sản phẩm",
  click_resource: "Lấy tài nguyên",
  search: "Tìm lớp",
};

export const RESOURCE_KINDS = [
  { id: "drive", label: "Thư mục" },
  { id: "doc", label: "Tài liệu" },
  { id: "video", label: "Video" },
  { id: "tool", label: "Công cụ" },
];
