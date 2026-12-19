export const LEVELS = [
  { id: "basic", label: "Basic", short: "B", color: "var(--color-mint)", hex: "#2BD9A6", soft: "#D6FBEF", desc: "Làm quen, xây nền tảng" },
  { id: "advanced", label: "Advanced", short: "A", color: "var(--color-sky)", hex: "#3DB4FF", soft: "#D9F0FF", desc: "Nâng cao, làm dự án lớn hơn" },
  { id: "intensive", label: "Intensive", short: "I", color: "var(--color-coral)", hex: "#FF6B6B", soft: "#FFE0E0", desc: "Chuyên sâu, thử thách thật" },
];
export const levelOf = (id) => LEVELS.find((l) => l.id === id) || { id: "", label: "Khác", short: "", color: "var(--color-violet)", hex: "#6C4CF1", soft: "#ECE7FF" };

export const CHECKPOINTS = [
  { id: "s5", label: "Buổi 5", session: 5, hint: "Checkpoint giữa chặng đầu" },
  { id: "s9", label: "Buổi 9", session: 9, hint: "Checkpoint giữa khoá" },
  { id: "s14", label: "Buổi 14", session: 14, hint: "Checkpoint cuối khoá" },
  { id: "trial", label: "Buổi Trial", session: null, hint: "Buổi học thử" },
];
export const checkpointOf = (id) => CHECKPOINTS.find((c) => c.id === id);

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

export const SUBJECT_GROUPS = ["Scratch", "Game", "Python", "JavaScript", "Computer Science", "PRE", "ARM"];

export const GROUP_STYLE = {
  Scratch: { emoji: "🐱", color: "#FFB020" },
  Game: { emoji: "🎮", color: "#6C4CF1" },
  Python: { emoji: "🐍", color: "#3DB4FF" },
  JavaScript: { emoji: "⚡", color: "#FFC83D" },
  "Computer Science": { emoji: "🧠", color: "#FF6B9A" },
  PRE: { emoji: "🤖", color: "#2BD9A6" },
  ARM: { emoji: "🦾", color: "#FF6B6B" },
};
export const groupStyle = (g) => GROUP_STYLE[g] || { emoji: "💡", color: "#6C4CF1" };

export const EVENT_LABELS = {
  view_class: "Xem lớp",
  open_paper: "Mở đề",
  click_slides: "Mở slide",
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
