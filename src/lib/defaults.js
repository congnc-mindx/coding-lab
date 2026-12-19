export const SECTION_META = {
  classes: { label: "Tìm lớp & danh sách lớp" },
  journey: { label: "Lộ trình checkpoint" },
  resources: { label: "Tài nguyên theo môn" },
  selfstudy: { label: "Góc tự học thêm" },
  faq: { label: "Hỏi nhanh – đáp gọn" },
};

export const DEFAULT_SITE = {
  brand: "Lớp Mình",
  heroBadge: "Góc học tập của các lớp lập trình",
  heroTitle: "Đề kiểm tra, slide và tài nguyên của lớp bạn — gom về một chỗ",
  heroSubtitle: "Gõ mã lớp (ví dụ PTB17) để xem đề checkpoint, xem lại slide bài học, sản phẩm cuối khoá và tải tài nguyên môn học.",
  announcement: { enabled: true, text: "Đề checkpoint chỉ mở vào đúng buổi kiểm tra. Làm bài trung thực nhé, sai thì sửa — vậy mới giỏi lên được!", tone: "sun" },
  sections: [
    { id: "classes", visible: true },
    { id: "journey", visible: true },
    { id: "resources", visible: true },
    { id: "selfstudy", visible: true },
    { id: "faq", visible: true },
  ],
  selfStudy: {
    title: "Góc tự học thêm",
    subtitle: "Mấy trang các anh chị khoá trước hay mở để ôn bài, tìm ý tưởng làm dự án.",
    items: [
      { id: "obcc", title: "Ông bạn Chí Code", tag: "Video 1 phút", desc: "Mẹo ngắn về Scratch, Python, Web, Excel — xem xong làm theo được liền.", url: "https://www.youtube.com/@ongbanchicode" },
      { id: "scratch", title: "Scratch Explore", tag: "Cộng đồng", desc: "Xem dự án của bạn bè khắp thế giới rồi bấm “Xem bên trong” để học lỏm.", url: "https://scratch.mit.edu/explore/projects/all" },
      { id: "codeorg", title: "Code.org", tag: "Trò chơi", desc: "Giải đố bằng khối lệnh, hợp với các bạn cấp 1 mới làm quen.", url: "https://code.org/" },
      { id: "pytut", title: "Python Tutorial", tag: "Tài liệu", desc: "Tài liệu gốc của Python, đọc dần từng mục khi muốn hiểu sâu.", url: "https://docs.python.org/3/tutorial/" },
      { id: "fcc", title: "freeCodeCamp", tag: "Luyện tập", desc: "Bài tập HTML, CSS, JavaScript miễn phí, có chấm tự động.", url: "https://www.freecodecamp.org/learn" },
    ],
  },
  faq: [
    { id: "f1", q: "Mình không thấy lớp của mình?", a: "Hãy gõ đúng mã lớp thầy cô đã gửi (ví dụ PTB17, SB24). Nếu vẫn chưa thấy, có thể lớp chưa được mở trên trang — hỏi thầy cô nhé." },
    { id: "f2", q: "Vì sao đề đang bị khoá?", a: "Đề checkpoint chỉ mở vào đúng buổi kiểm tra. Trước buổi đó, bạn ôn lại slide và tài nguyên là chắc ăn nhất." },
    { id: "f3", q: "Làm bài xong nộp ở đâu?", a: "Làm theo hướng dẫn nộp bài trong đề hoặc theo cách thầy cô dặn trên lớp." },
    { id: "f4", q: "Chữ nhỏ quá, khó đọc?", a: "Bấm nút “Aa” trên thanh menu để phóng to chữ cho cả trang." },
  ],
  footerNote: "Trang dành cho học sinh các lớp lập trình & robotics. Chúc các bạn học vui, code chạy ngay lần đầu!",
};

export function mergeSite(saved) {
  const s = { ...DEFAULT_SITE, ...(saved || {}) };
  s.announcement = { ...DEFAULT_SITE.announcement, ...(saved?.announcement || {}) };
  s.selfStudy = { ...DEFAULT_SITE.selfStudy, ...(saved?.selfStudy || {}) };
  const known = new Set((s.sections || []).map((x) => x.id));
  s.sections = [...(s.sections || []).filter((x) => SECTION_META[x.id]), ...DEFAULT_SITE.sections.filter((x) => !known.has(x.id))];
  return s;
}
