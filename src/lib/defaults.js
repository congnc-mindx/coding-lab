export const SECTION_META = {
  journey: { label: "Lộ trình checkpoint" },
  slides: { label: "Slides thuyết trình" },
  resources: { label: "Tài nguyên môn học" },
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
  announcement: { enabled: true, text: "Đề checkpoint chỉ mở trong buổi kiểm tra.", tone: "sun" },
  // Thứ tự mục trang chủ: phần học sinh trong lớp hay dùng nằm trên, học thử tắt sẵn vì đã có trên thanh menu (bật lại ở Giao diện trang, thẻ Bố cục).
  layoutVersion: 3,
  sections: [
    { id: "resources", visible: true },
    { id: "slides", visible: true },
    { id: "journey", visible: true },
    { id: "selfstudy", visible: true },
    { id: "trial", visible: false },
    { id: "faq", visible: true },
  ],
  // Thư mục Drive chứa slides mẫu của học sinh. Để trống thì các nút Slides mẫu tự ẩn.
  slides: { samplesUrl: "https://drive.google.com/drive/folders/1RryL2G2Oxp3MN6UMpCzbNo0QVVgS5uoA?usp=sharing" },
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
  faqVersion: 2,
  faq: [
    { id: "f1", q: "Không thấy lớp của mình?", a: "Gõ đúng mã lớp đã được gửi trong nhóm (ví dụ PTB17) vào ô Vào lớp. Vẫn chưa thấy thì nhắn vào nhóm lớp." },
    { id: "f2", q: "Khi nào làm được bài kiểm tra?", a: "Vào buổi 5, 9 và 14. Phòng làm bài mở đúng giờ vào học: chọn tên, vào phòng chờ, giáo viên bấm Bắt đầu thì đề hiện ngay, không cần tải lại trang." },
    { id: "f3", q: "Nộp bài xong khi nào có điểm?", a: "Có ngay sau khi bấm Nộp bài: máy tự chấm trắc nghiệm và chạy thử code. Câu tự luận hoặc sản phẩm thì giáo viên chấm sau." },
    { id: "f6", q: "Xem đáp án ở đâu?", a: "Trong trang kết quả, bấm Xem đáp án & hướng dẫn giải. Với bài kiểm tra của lớp, đáp án hiện khi buổi kiểm tra kết thúc." },
    { id: "f7", q: "Thấy bài bị chấm sai?", a: "Trong trang đáp án, bấm Khiếu nại câu này và ghi lý do. Giáo viên xem lại và cập nhật điểm nếu đúng." },
    { id: "f8", q: "Lỡ thoát khỏi trang làm bài?", a: "Bấm Tiếp tục làm bài để quay lại, bài làm vẫn còn nguyên. Mỗi lần rời trang đều được ghi lại." },
    { id: "f9", q: "Chạy code Python ngay trên web được không?", a: "Được. Bấm Chạy (hoặc Ctrl + Enter), gặp input() thì gõ ngay trong cửa sổ terminal rồi Enter. Code lỗi thì dòng sai được tô đỏ." },
    { id: "f5", q: "Chưa có lớp, muốn làm thử?", a: "Vào Học thử, chọn môn và khoá rồi làm bài, không cần mã lớp. Làm xong có điểm và phiếu đánh giá tải về PDF." },
    { id: "f10", q: "Tìm sách bài học và tài liệu ở đâu?", a: "Vào mục Tài liệu, chọn môn và khoá để xem sách bài học, sản phẩm tham khảo và tài nguyên tự học." },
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
  if (s.announcement.text === "Đề checkpoint chỉ mở trong buổi kiểm tra. Tự làm bài, sai thì sửa — cách làm cũng được tính điểm.") s.announcement.text = DEFAULT_SITE.announcement.text;
  s.selfStudy = { ...DEFAULT_SITE.selfStudy, ...(fresh?.selfStudy || {}) };
  s.slides = { ...DEFAULT_SITE.slides, ...(fresh?.slides || {}) };
  s.maker = { ...DEFAULT_SITE.maker, ...(fresh?.maker || {}) };
  const known = new Set((s.sections || []).map((x) => x.id));
  // Mục mới được chèn vào đúng vị trí mặc định, giữ nguyên thứ tự đã sắp.
  const list = (s.sections || []).filter((x) => SECTION_META[x.id]);
  DEFAULT_SITE.sections.forEach((x, i) => { if (known.has(x.id)) return; const prev = DEFAULT_SITE.sections[i - 1]; const at = prev ? list.findIndex((y) => y.id === prev.id) + 1 : 0; list.splice(at, 0, { ...x }); });
  s.sections = list;
  if ((s.layoutVersion || 1) < DEFAULT_SITE.layoutVersion) {
    const order = DEFAULT_SITE.sections.map((x) => x.id);
    s.sections = [...list].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    s.layoutVersion = DEFAULT_SITE.layoutVersion;
  }
  // Đổi tên thương hiệu cũ.
  if (s.brand === "Công Academy") s.brand = DEFAULT_SITE.brand;
  if (s.heroBadge === "Góc học tập · lớp thầy Công") s.heroBadge = DEFAULT_SITE.heroBadge;
  // Thay chữ "slide" ở các câu mặc định cũ bằng "sách bài học".
  const OLD = { heroTitle: "Đề, slide và tài liệu của từng lớp", heroSubtitle: "Đề checkpoint, slide bài học và tài nguyên của từng lớp. Gõ mã lớp để vào xem.", footerNote: "Nơi các lớp xem đề checkpoint, slide và tài liệu học." };
  if (s.footerNote === "Nơi các lớp xem đề checkpoint, sách bài học và tài liệu học.") s.footerNote = DEFAULT_SITE.footerNote;
  Object.entries(OLD).forEach(([k, v]) => { if (s[k] === v) s[k] = DEFAULT_SITE[k]; });
  if (Array.isArray(s.faq)) s.faq = s.faq.map((f) => (f.id === "f2" && /ôn lại slide|trước giờ học 1 tiếng/.test(f.a) ? DEFAULT_SITE.faq.find((x) => x.id === "f2") : f));
  // Cập nhật câu hỏi cũ về cách nộp bài (nay nộp trực tuyến).
  if (Array.isArray(s.faq)) {
    s.faq = s.faq.map((f) => (f.id === "f3" && /Lưu bài làm/.test(f.a) ? DEFAULT_SITE.faq.find((x) => x.id === "f3") : f));
    if (!s.faq.some((f) => f.id === "f5")) s.faq = [...s.faq, DEFAULT_SITE.faq.find((x) => x.id === "f5")];
  }
  // Bộ câu hỏi mới theo các tính năng hiện có (phòng chờ, chấm ngay, đáp án, khiếu nại, chạy code).
  if ((s.faqVersion || 1) < DEFAULT_SITE.faqVersion) { s.faq = DEFAULT_SITE.faq.map((f) => ({ ...f })); s.faqVersion = DEFAULT_SITE.faqVersion; }
  s.contentVersion = CONTENT_VERSION;
  return s;
}
