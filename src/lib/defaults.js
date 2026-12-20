export const SECTION_META = {
  classes: { label: "Tìm lớp" },
  journey: { label: "Lộ trình checkpoint" },
  resources: { label: "Tài nguyên theo môn" },
  selfstudy: { label: "Tự học thêm" },
  faq: { label: "Hỏi nhanh – đáp gọn" },
  trial: { label: "Học thử" },
};

// Tăng số này khi đổi nội dung mặc định: bản đã lưu cũ hơn sẽ bị thay bằng nội dung mới.
export const CONTENT_VERSION = 5;

export const DEFAULT_SITE = {
  contentVersion: CONTENT_VERSION,
  brand: "CodingLab",
  heroBadge: "Góc học tập lập trình",
  heroTitle: "Đề kiểm tra và tài liệu của từng lớp",
  heroSubtitle: "Đề checkpoint, sách bài học và tài nguyên của từng lớp. Gõ mã lớp để vào xem.",
  announcement: { enabled: true, text: "Đề checkpoint chỉ mở trong buổi kiểm tra. Tự làm bài, sai thì sửa — cách làm cũng được tính điểm.", tone: "sun" },
  sections: [
    { id: "classes", visible: true },
    { id: "trial", visible: true },
    { id: "journey", visible: true },
    { id: "resources", visible: true },
    { id: "selfstudy", visible: true },
    { id: "faq", visible: true },
  ],
  selfStudy: {
    title: "Tự học thêm",
    subtitle: "Các trang tiếng Việt để ôn bài và luyện thêm.",
    items: [
      { id: "obcc", title: "Ông bạn Chí Code", tag: "Mẹo ngắn", desc: "Mẹo ngắn về Scratch, Python, Web.", url: "https://congnc-mindx.github.io/ong-ban-chi-code/" },
      { id: "scratch", title: "Scratch", tag: "Cộng đồng", desc: "Xem và học từ dự án của bạn bè.", url: "https://scratch.mit.edu/explore/projects/all" },
      { id: "codeorg", title: "Code.org", tag: "Giải đố", desc: "Giải đố bằng khối lệnh, có tiếng Việt.", url: "https://studio.code.org/courses" },
      { id: "codelearn", title: "CodeLearn", tag: "Luyện code", desc: "Bài tập Python, C++ chấm tự động.", url: "https://codelearn.io/" },
      { id: "vnoi", title: "VNOI Wiki", tag: "Thuật toán", desc: "Thuật toán tiếng Việt, từ dễ đến khó.", url: "https://wiki.vnoi.info/" },
      { id: "vnoj", title: "VNOJ", tag: "Chấm bài", desc: "Kho bài tập, nộp code là có điểm.", url: "https://oj.vnoi.info/" },
    ],
  },
  faq: [
    { id: "f1", q: "Không thấy lớp của mình?", a: "Gõ đúng mã lớp đã được gửi trong nhóm (ví dụ PTB17). Vẫn chưa thấy thì nhắn vào nhóm lớp." },
    { id: "f2", q: "Sao đề đang bị khoá?", a: "Đề chỉ mở trong buổi kiểm tra. Trước đó hãy xem lại sách bài học và làm lại bài cũ." },
    { id: "f3", q: "Làm xong nộp bài ở đâu?", a: "Bấm “Nộp bài” ngay trong trang làm bài, bài được gửi thẳng lên hệ thống." },
    { id: "f5", q: "Chưa có lớp, muốn làm thử?", a: "Vào mục Học thử, chọn môn và khoá rồi làm bài, không cần mã lớp." },
    { id: "f4", q: "Chữ trong đề nhỏ quá?", a: "Trong trang làm bài có nút A− / A+ để chỉnh cỡ chữ cho dễ đọc." },
  ],
  footerNote: "Đề kiểm tra và tài liệu học của các lớp.",
  maker: {
    name: "Chí Công",
    role: "Người làm ra CodingLab",
    bio: "Dạy lập trình cho học sinh từ tiểu học đến THPT. CodingLab gom đề kiểm tra, sách bài học và tài nguyên của các lớp về một chỗ.",
    tags: ["Scratch", "Game Maker", "Python", "Web", "Robot"],
    links: [
      { label: "Ông bạn Chí Code", url: "https://congnc-mindx.github.io/ong-ban-chi-code/" },
      { label: "ngchicong.dev@gmail.com", url: "mailto:ngchicong.dev@gmail.com" },
    ],
  },
};

export function mergeSite(saved) {
  const fresh = saved && (saved.contentVersion || 1) >= CONTENT_VERSION ? saved : null;
  const s = { ...DEFAULT_SITE, ...(fresh || {}) };
  s.announcement = { ...DEFAULT_SITE.announcement, ...(fresh?.announcement || {}) };
  s.selfStudy = { ...DEFAULT_SITE.selfStudy, ...(fresh?.selfStudy || {}) };
  s.maker = { ...DEFAULT_SITE.maker, ...(fresh?.maker || {}) };
  const known = new Set((s.sections || []).map((x) => x.id));
  // Mục mới được chèn vào đúng vị trí mặc định, giữ nguyên thứ tự đã sắp.
  const list = (s.sections || []).filter((x) => SECTION_META[x.id]);
  DEFAULT_SITE.sections.forEach((x, i) => { if (known.has(x.id)) return; const prev = DEFAULT_SITE.sections[i - 1]; const at = prev ? list.findIndex((y) => y.id === prev.id) + 1 : 0; list.splice(at, 0, { ...x }); });
  s.sections = list;
  // Đổi tên thương hiệu cũ.
  if (s.brand === "Công Academy") s.brand = DEFAULT_SITE.brand;
  if (s.heroBadge === "Góc học tập · lớp thầy Công") s.heroBadge = DEFAULT_SITE.heroBadge;
  // Thay chữ "slide" ở các câu mặc định cũ bằng "sách bài học".
  const OLD = { heroTitle: "Đề, slide và tài liệu của từng lớp", heroSubtitle: "Đề checkpoint, slide bài học và tài nguyên của từng lớp. Gõ mã lớp để vào xem.", footerNote: "Nơi các lớp xem đề checkpoint, slide và tài liệu học." };
  if (s.footerNote === "Nơi các lớp xem đề checkpoint, sách bài học và tài liệu học.") s.footerNote = DEFAULT_SITE.footerNote;
  Object.entries(OLD).forEach(([k, v]) => { if (s[k] === v) s[k] = DEFAULT_SITE[k]; });
  if (Array.isArray(s.faq)) s.faq = s.faq.map((f) => (f.id === "f2" && /ôn lại slide/.test(f.a) ? DEFAULT_SITE.faq.find((x) => x.id === "f2") : f));
  // Cập nhật câu hỏi cũ về cách nộp bài (nay nộp trực tuyến).
  if (Array.isArray(s.faq)) {
    s.faq = s.faq.map((f) => (f.id === "f3" && /Lưu bài làm/.test(f.a) ? DEFAULT_SITE.faq.find((x) => x.id === "f3") : f));
    if (!s.faq.some((f) => f.id === "f5")) s.faq = [...s.faq, DEFAULT_SITE.faq.find((x) => x.id === "f5")];
  }
  s.contentVersion = CONTENT_VERSION;
  return s;
}
