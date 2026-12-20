export const SECTION_META = {
  classes: { label: "Tìm lớp" },
  journey: { label: "Lộ trình checkpoint" },
  resources: { label: "Tài nguyên theo môn" },
  selfstudy: { label: "Tự học thêm" },
  faq: { label: "Hỏi nhanh – đáp gọn" },
};

// Tăng số này khi đổi nội dung mặc định: bản đã lưu cũ hơn sẽ bị thay bằng nội dung mới.
export const CONTENT_VERSION = 2;

export const DEFAULT_SITE = {
  contentVersion: CONTENT_VERSION,
  brand: "Công Academy",
  heroBadge: "Góc học tập của các lớp thầy Công",
  heroTitle: "Đề, slide và tài liệu của lớp em",
  heroSubtitle: "Thầy để sẵn đề checkpoint, slide bài học và tài nguyên cho từng lớp. Gõ mã lớp để vào nhé.",
  announcement: { enabled: true, text: "Đề checkpoint chỉ mở trong buổi kiểm tra. Các em tự làm, sai thì sửa — thầy chấm cả cách làm.", tone: "sun" },
  sections: [
    { id: "classes", visible: true },
    { id: "journey", visible: true },
    { id: "resources", visible: true },
    { id: "selfstudy", visible: true },
    { id: "faq", visible: true },
  ],
  selfStudy: {
    title: "Tự học thêm",
    subtitle: "Mấy trang tiếng Việt thầy hay gợi ý để các em ôn bài.",
    items: [
      { id: "obcc", title: "Ông bạn Chí Code", tag: "Mẹo ngắn", desc: "Video và bài viết ngắn về Scratch, Python, Web.", url: "https://congnc-mindx.github.io/ong-ban-chi-code/" },
      { id: "scratch", title: "Scratch", tag: "Cộng đồng", desc: "Xem dự án của bạn bè, bấm “Xem bên trong” để học.", url: "https://scratch.mit.edu/explore/projects/all" },
      { id: "codeorg", title: "Code.org", tag: "Giải đố", desc: "Giải đố bằng khối lệnh, có giao diện tiếng Việt.", url: "https://studio.code.org/courses" },
      { id: "codelearn", title: "CodeLearn", tag: "Luyện code", desc: "Bài tập Python, C++ tiếng Việt, chấm tự động.", url: "https://codelearn.io/" },
      { id: "vnoi", title: "VNOI Wiki", tag: "Thuật toán", desc: "Kiến thức thuật toán tiếng Việt, từ dễ đến khó.", url: "https://wiki.vnoi.info/" },
    ],
  },
  faq: [
    { id: "f1", q: "Không thấy lớp của em?", a: "Gõ đúng mã lớp thầy gửi (ví dụ PTB17). Vẫn chưa thấy thì nhắn thầy trong nhóm lớp nhé." },
    { id: "f2", q: "Sao đề đang bị khoá?", a: "Đề chỉ mở trong buổi kiểm tra. Trước đó các em ôn lại slide và làm lại bài cũ nhé." },
    { id: "f3", q: "Làm xong nộp bài ở đâu?", a: "Bấm “Lưu bài làm” để tải file, rồi nộp theo cách thầy dặn trên lớp." },
    { id: "f4", q: "Chữ trong đề nhỏ quá?", a: "Trong trang làm bài có nút A− / A+ để chỉnh cỡ chữ cho dễ đọc." },
  ],
  footerNote: "Trang thầy Công lập để các lớp tiện xem đề, slide và tài liệu học.",
};

export function mergeSite(saved) {
  const fresh = saved && (saved.contentVersion || 1) >= CONTENT_VERSION ? saved : null;
  const s = { ...DEFAULT_SITE, ...(fresh || {}) };
  s.announcement = { ...DEFAULT_SITE.announcement, ...(fresh?.announcement || {}) };
  s.selfStudy = { ...DEFAULT_SITE.selfStudy, ...(fresh?.selfStudy || {}) };
  const known = new Set((s.sections || []).map((x) => x.id));
  s.sections = [...(s.sections || []).filter((x) => SECTION_META[x.id]), ...DEFAULT_SITE.sections.filter((x) => !known.has(x.id))];
  s.contentVersion = CONTENT_VERSION;
  return s;
}
