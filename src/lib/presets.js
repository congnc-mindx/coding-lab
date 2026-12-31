// Mẫu link theo mã môn (GB, PTB, CSB...): lớp nào để trống link thì dùng link của mẫu.

export const LINK_KEYS = ["slidesUrl", "productUrl", "resourceUrl"];
// Trang hướng dẫn làm slides trong web, dùng chung cho mọi môn có thuyết trình.
export const GUIDE_PATH = "/huong-dan-slides";
// Mở trang hướng dẫn ngay tại phần slides mẫu của học sinh.
export const SAMPLES_PATH = `${GUIDE_PATH}?muc=mau`;
export const presetKey = (c) => (c?.subjectCode || String(c?.code || "").toUpperCase().match(/^[A-Z]+/)?.[0] || "").toUpperCase();
export function withPreset(cls, presets) {
  const p = presets?.[presetKey(cls)] || {};
  const out = { ...cls };
  LINK_KEYS.forEach((k) => { if (!out[k] && p[k]) out[k] = p[k]; });
  return out;
}

// Môn nào cũng thuyết trình cuối khoá, trừ PTB và CSB (thi điểm, xếp hạng → dẫn tới Coding Showdown).
export const SHOWDOWN_URL = "https://coding-showdown-arena.vercel.app/";
export const NO_PRESENTATION = ["PTB", "CSB"];
// eslint-disable-next-line no-unused-vars
export function hasPresentation(cls, presets) {
  return !NO_PRESENTATION.includes(presetKey(cls));
}

// Yêu cầu đầu ra tối thiểu cho bài thuyết trình buổi 14 (mỗi dòng một yêu cầu).
// Quản trị sửa được ở Mẫu theo mã lớp; để trống thì dùng nội dung mặc định này.
const COMMON = [
  "Slides tối thiểu 8 trang, làm ở nhà. Bắt buộc có: chào mừng, bố cục, giới thiệu bản thân, chạy thử dự án, cảm ơn",
  "Các trang còn lại tự chọn: quá trình làm sản phẩm, các tính năng, ưu và nhược điểm, khó khăn, định hướng, Q&A",
  "Thuyết trình 3–5 phút, chạy thử sản phẩm trực tiếp trước lớp",
];
export const DEFAULT_OUTCOMES = {
  SB: ["Trò chơi hoặc câu chuyện Scratch hoàn chỉnh, chủ đề tự chọn", "Ít nhất 3 nhân vật và 1 phông nền phù hợp chủ đề", "Dùng sự kiện, vòng lặp và câu lệnh điều kiện", "Có biến (điểm hoặc thời gian) hiện trên sân khấu", "Có bản sao (clone) hoặc phát tin – nhận tin"],
  SA: ["Trò chơi Scratch có màn hình bắt đầu (menu) và màn hình kết thúc", "Nút bấm có hiệu ứng hover", "Dùng danh sách để lưu dữ liệu (điểm, bảng xếp hạng, vật phẩm...)", "Có ít nhất 1 thẻ lệnh My Blocks có tham số", "Điểm số hoặc thời gian hiển thị rõ ràng"],
  SI: ["Sản phẩm dùng Micro:bit giải quyết một vấn đề cụ thể, nói rõ ai dùng và dùng để làm gì", "Dùng ít nhất 2 cảm biến hoặc thiết bị (ánh sáng, âm thanh, từ trường, siêu âm, lửa, mưa, servo, LED...)", "Chương trình MakeCode có biến và câu lệnh điều kiện, chạy đúng khi thử nhiều lần", "Có mô hình lắp ráp chắc chắn, dây nối gọn gàng", "Làm theo nhóm: mỗi bạn trình bày được phần mình đã làm"],
  GB: ["Game Game Maker có room menu, room chơi và room kết thúc", "Nhân vật điều khiển được bằng bàn phím", "Có va chạm và tính điểm", "Dùng alarm để sinh vật thể hoặc kẻ địch", "Có âm thanh hoặc nhạc nền"],
  GA: ["Game Game Maker có trọng lực, nhảy và đứng được trên mặt đất", "Có kẻ địch hoặc chướng ngại vật, có cách thắng và thua", "Dùng biến toàn cục (điểm, mạng) hiện trên màn hình", "Dùng kế thừa (object cha – con) cho các đối tượng giống nhau", "Màn chơi vẽ bằng tileset, có camera đi theo nhân vật"],
  GI: ["Game viết bằng code GML", "Di chuyển và va chạm cả phương ngang và phương dọc", "Nhân vật hoặc kẻ địch dùng máy trạng thái (state)", "Hoạt ảnh đổi theo trạng thái (đứng, chạy, nhảy...)", "Có ít nhất 1 hàm (script) tự viết"],
  PTA: ["Ứng dụng PyQt có giao diện xếp bằng layout", "Ít nhất 2 màn hình hoặc 2 chức năng chính", "Dùng lớp tự tạo (lập trình hướng đối tượng)", "Xử lý sự kiện nút bấm, ô nhập; báo lỗi khi nhập sai", "Trang trí giao diện bằng QSS"],
  PTI: ["Ứng dụng quản lý viết bằng PyQt, dữ liệu là danh sách đối tượng", "Có đủ thêm, sửa, xoá và tìm kiếm", "Dữ liệu lưu và đọc lại từ file JSON", "Có tài liệu yêu cầu và bản thiết kế giao diện (mô hình thác nước)", "Chạy ổn định, không lỗi khi nhập sai"],
  JSB: ["Website ít nhất 3 trang, dùng HTML và CSS", "Có menu chuyển trang, hình ảnh và biểu mẫu (form)", "Bố cục dùng Flexbox hoặc Bootstrap", "Hiển thị tốt trên máy tính và điện thoại (responsive)", "Đưa lên mạng (GitHub Pages hoặc tương tự)"],
  JSA: ["Web app có tương tác bằng JavaScript (thay đổi DOM theo thao tác)", "Lưu dữ liệu bằng localStorage", "Gọi ít nhất 1 API bằng fetch, có xử lý lỗi", "Bố cục responsive", "Đưa lên mạng (GitHub Pages hoặc tương tự)"],
  JSI: ["Web app có đăng nhập bằng Firebase Authentication", "Đọc, thêm, sửa, xoá dữ liệu trên Firestore", "Kiểm tra dữ liệu nhập ở phía trình duyệt", "Giao diện responsive", "Đưa lên mạng (Firebase Hosting hoặc GitHub Pages)"],
  CSA: ["Câu chuyện dữ liệu với bộ dữ liệu có nguồn rõ ràng", "Có bước làm sạch dữ liệu (giá trị thiếu, sai kiểu)", "Ít nhất 3 biểu đồ phù hợp, có tiêu đề và chú thích", "Mô hình hồi quy dự đoán, có đánh giá (R² hoặc MSE)", "Kết luận trả lời được câu hỏi ban đầu"],
  CSI: ["Mô hình AI (ảnh hoặc văn bản) với bộ dữ liệu có nguồn rõ ràng", "Có tiền xử lý dữ liệu và chia tập train, test", "Độ chính xác trên tập test từ 75% trở lên", "Chạy thử dự đoán với dữ liệu mới", "Nêu hạn chế của mô hình và lưu ý khi dùng AI"],
};
export const defaultOutcomes = (code) => [...(DEFAULT_OUTCOMES[code] || ["Sản phẩm hoàn chỉnh, chạy được, đúng chủ đề đã chọn", "Dùng được các kiến thức chính của khoá học"]), ...COMMON].join("\n");
export const outcomesOf = (cls, presets) => (presets?.[presetKey(cls)]?.outcomes || "").trim() || defaultOutcomes(presetKey(cls));

// Tiêu chí lưu thành một đoạn chữ, chia hai phần bằng dòng tiêu đề này. Đoạn lưu từ trước chưa có dòng tiêu đề
// thì dòng nào mở đầu bằng "Slides", "Các trang còn lại" hoặc "Thuyết trình" được xếp vào phần slides.
const SLIDES_HEAD = "Slides và thuyết trình:";
const bare = (x) => x.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim();
export function splitOutcomes(text = "") {
  const lines = text.split("\n");
  const at = lines.findIndex((x) => x.trim() === SLIDES_HEAD);
  if (at >= 0) return { product: lines.slice(0, at).join("\n"), slides: lines.slice(at + 1).join("\n") };
  const isSlides = (x) => /^(slides?|các trang còn lại|thuyết trình)(?=[\s:]|$)/i.test(bare(x));
  return { product: lines.filter((x) => !isSlides(x)).join("\n"), slides: lines.filter(isSlides).join("\n") };
}
export const joinOutcomes = ({ product, slides }) => (product.trim() || slides.trim() ? `${product}\n${SLIDES_HEAD}\n${slides}` : "");
export const outcomeLines = (text) => text.split("\n").map(bare).filter(Boolean);
