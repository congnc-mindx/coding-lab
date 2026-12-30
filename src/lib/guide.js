// Trợ giúp dùng web: tìm câu trả lời soạn sẵn theo câu hỏi của học sinh. Chạy hoàn toàn trên máy,
// không gọi dịch vụ AI nên không cần khoá API, không tốn phí và không trả lời bịa.
import { DEFAULT_SITE } from "./defaults";
import { CLASS_CHECKPOINTS } from "./constants";
import { dateOfSession, estimateSession } from "./progress";
import { normalize } from "./text";

// keys: cụm từ không dấu. faq: câu tương ứng trong mục Hỏi đáp; quản trị sửa câu đó thì trợ giúp dùng bản đã sửa.
// need "class": câu trả lời lấy từ lịch của lớp.
export const TOPICS = [
  { id: "enter", faq: "f1", q: "Vào lớp của mình thế nào?", keys: ["vao lop", "ma lop", "tim lop", "khong thay lop", "quen ma", "lop cua minh", "lop cua em", "vao lop hoc", "khong vao duoc lop"],
    a: "Gõ mã lớp (ví dụ PTB17) vào ô Vào lớp ở trang chủ. Có thể gõ luôn mã lớp ở đây, mình mở giúp.\nMã lớp nằm trong nhóm lớp. Vào một lần rồi thì trang chủ nhớ lớp của bạn.", go: [{ label: "Tới ô mã lớp", act: "code" }] },
  { id: "exam", faq: "f2", q: "Làm bài kiểm tra thế nào?", keys: ["lam bai kiem tra", "vao phong thi", "phong cho", "vao phong", "lam kiem tra", "cach lam bai", "vao thi", "bat dau lam bai", "lam checkpoint", "thi the nao", "lam bai"],
    a: "1. Vào trang lớp, bấm thẻ buổi kiểm tra đang mở.\n2. Chọn tên của mình rồi bấm Vào phòng chờ.\n3. Khi giáo viên bấm Bắt đầu, đề tự hiện, không cần tải lại trang.\n4. Làm xong bấm Nộp bài." },
  { id: "when", need: "class", q: "Khi nào có bài kiểm tra?", keys: ["khi nao kiem tra", "bao gio kiem tra", "ngay kiem tra", "lich kiem tra", "khi nao thi", "bao gio thi", "khi nao co bai kiem tra", "ngay nao kiem tra", "hom nao kiem tra", "checkpoint khi nao"] },
  { id: "next", need: "class", q: "Buổi học tới là ngày nào?", keys: ["buoi hoc toi", "buoi toi", "lich hoc", "hoc buoi may", "khi nao hoc", "bao gio hoc", "hom nao hoc", "mai co hoc", "may gio hoc", "buoi tiep theo", "lich cac buoi"] },
  { id: "locked", q: "Vì sao đề bị khoá?", keys: ["de bi khoa", "dang khoa", "khong mo duoc de", "khong vao duoc de", "khong thay de", "chua mo de", "o khoa", "khong vao duoc phong", "khong lam bai duoc", "khong lam duoc bai", "de khong hien"],
    a: "Đề chỉ mở trong giờ học của buổi kiểm tra.\nĐúng giờ mà vẫn thấy ổ khoá: kiểm tra mạng, tải lại trang lớp. Đã ở phòng chờ thì chờ giáo viên bấm Bắt đầu." },
  { id: "name", q: "Tên bị sai hoặc không có trong danh sách?", keys: ["sai ten", "doi ten", "khong co ten", "khong thay ten", "ten cua minh", "ten cua em", "chon nham ten", "ghi ten", "nhap ten", "trung ten"],
    a: "Chọn nhầm tên: bấm Đổi tên trước khi làm bài.\nChưa có trong danh sách: bấm Ghi tên mới, ghi đủ họ và tên có dấu.\nTên trong danh sách bị viết sai: báo giáo viên sửa, đừng ghi thêm tên thứ hai." },
  { id: "leave", faq: "f8", q: "Lỡ thoát khỏi bài đang làm?", keys: ["lo thoat", "thoat ra", "roi trang", "bi thoat", "mat bai", "tai lai trang", "toan man hinh", "tat may", "het pin", "mat mang", "chuyen tab", "bam nham"],
    a: "Bấm Tiếp tục làm bài để quay lại. Bài làm được lưu trên máy đang dùng, nên hãy mở lại đúng máy và trình duyệt đó.\nMỗi lần rời trang đều được ghi lại, và đồng hồ vẫn chạy." },
  { id: "submit", q: "Nộp bài thế nào?", keys: ["nop bai", "nop the nao", "nop o dau", "gui bai", "nop lai", "sua bai da nop", "lam lai bai", "nop nham"],
    a: "Bấm Nộp bài ở cuối đề rồi xác nhận. Nộp xong không sửa được nữa.\nNộp nhầm bài kiểm tra của lớp: báo giáo viên để được mở cho làm lại. Bài học thử thì làm lại thoải mái." },
  { id: "score", faq: "f3", q: "Xem điểm ở đâu?", keys: ["xem diem", "diem o dau", "co diem", "bao nhieu diem", "diem cua minh", "diem cua em", "khi nao co diem", "ket qua", "cho cham", "bang diem", "xep hang"],
    a: "Điểm hiện ngay sau khi bấm Nộp bài. Câu tự luận chờ giáo viên chấm thêm.\nMuốn xem lại: mở lại bài đó trên đúng máy đã làm." },
  { id: "answer", faq: "f6", q: "Xem đáp án ở đâu?", keys: ["dap an", "huong dan giai", "xem loi giai", "xem cau sai", "sai cau nao"],
    a: "Trong trang kết quả, bấm Xem đáp án & hướng dẫn giải. Bài kiểm tra của lớp chỉ hiện đáp án khi buổi kiểm tra kết thúc." },
  { id: "complain", faq: "f7", q: "Bài bị chấm sai thì làm gì?", keys: ["cham sai", "khieu nai", "cham nham", "sai diem", "dung ma bi sai", "khong dong y"],
    a: "Mở trang đáp án, bấm Khiếu nại câu này và ghi lý do. Giáo viên xem lại, đúng thì điểm được cập nhật." },
  { id: "python", faq: "f9", q: "Chạy code Python trên web thế nào?", keys: ["chay code", "chay python", "terminal", "input", "code khong chay", "bao loi", "ctrl enter", "code bi loi"],
    a: "Bấm Chạy hoặc Ctrl + Enter. Gặp input() thì gõ vào cửa sổ terminal rồi Enter. Dòng bị lỗi được tô đỏ." },
  { id: "trial", faq: "f5", q: "Chưa có lớp, muốn làm thử?", keys: ["hoc thu", "lam thu", "chua co lop", "test dau vao", "thu suc", "bai thu", "khong co ma lop"],
    a: "Vào Học thử, chọn môn và mức Dễ, Vừa hoặc Khó. Không cần mã lớp, làm xong có điểm ngay.", go: [{ label: "Mở Học thử", to: "/hoc-thu" }] },
  { id: "docs", faq: "f10", q: "Tìm sách bài học, tài liệu ở đâu?", keys: ["sach", "tai lieu", "tai nguyen", "slide bai hoc", "bai giang", "hinh anh", "file mau", "xem lai bai", "on bai", "san pham tham khao"],
    a: "Tài liệu của lớp nằm ở mục Bài học & tài nguyên trong trang lớp.\nTài liệu chung theo môn thì vào Tài nguyên, chọn môn và khoá.", go: [{ label: "Mở Tài nguyên", to: "/tai-lieu" }] },
  { id: "install", q: "Cần cài phần mềm gì?", keys: ["cai phan mem", "cai dat", "phan mem", "tai scratch", "tai game maker", "cai python", "vs code", "vexcode", "tai ve o dau", "mo file", "sb3"],
    a: "Vào Tài nguyên, chọn môn của mình. Phần mềm cần cài và link tải nằm ở đầu trang.", go: [{ label: "Mở Tài nguyên", to: "/tai-lieu" }] },
  { id: "slides", q: "Gửi link slides thuyết trình thế nào?", keys: ["dan link", "link slides", "gui slides", "nop slides", "link canva", "canva", "gui link"],
    a: "1. Trong Canva, bấm Chia sẻ rồi chép link xem.\n2. Vào trang lớp, tới phần Buổi 14, bấm Dán link ở dòng tên mình.\nNút Dán link chỉ hiện khi giáo viên mở nhận link." },
  { id: "present", q: "Chuẩn bị thuyết trình buổi 14?", keys: ["thuyet trinh", "buoi 14", "lam slides", "san pham cuoi khoa", "cuoi khoa", "du an cuoi khoa", "yeu cau san pham"],
    a: "Yêu cầu sản phẩm và thứ tự thuyết trình nằm ở phần Buổi 14 của trang lớp, mở sau bài buổi 9.\nCách làm slides có trang hướng dẫn riêng.", go: [{ label: "Hướng dẫn làm slides", to: "/huong-dan-slides" }] },
  { id: "upgrade", q: "Lên khoá mới thì vào lớp nào?", keys: ["len khoa", "len lop", "lop moi", "khoa moi", "lop cu", "doi ma lop"],
    a: "Mở link lớp cũ hoặc gõ mã lớp cũ, web tự chuyển sang lớp mới khi lớp đã lên khoá." },
  { id: "theme", q: "Đổi giao diện sáng, tối?", keys: ["giao dien toi", "che do toi", "dark mode", "nen toi", "giao dien sang", "chu nho", "chu to", "phong to chu"],
    a: "Bấm nút mặt trời / mặt trăng trên thanh đầu trang (điện thoại thì mở Menu). Khi làm bài, chữ to nhỏ chỉnh bằng nút − và + cạnh chữ Aa." },
  { id: "network", q: "Web không tải được?", keys: ["khong tai duoc", "khong ket noi", "loi mang", "trang trang", "bi lag", "web loi", "treo", "load mai", "quay mai"],
    a: "Kiểm tra mạng rồi tải lại trang. Vẫn lỗi thì thử Chrome hoặc Edge bản mới, hoặc báo giáo viên kèm ảnh chụp màn hình." },
  { id: "contact", q: "Cần gặp giáo viên?", keys: ["lien he", "gap giao vien", "hoi thay", "hoi co", "nhan thay", "email", "so dien thoai", "bao loi web"],
    a: "Nhắn vào nhóm lớp là nhanh nhất. Email có ở cuối trang, mục Liên hệ." },
  { id: "homework", q: "", keys: ["giai ho", "lam ho", "giai bai", "lam bai ho", "viet code ho", "giai giup", "lam giup", "cho dap an", "viet ho", "code giup"],
    a: "Mình chỉ hướng dẫn cách dùng web, không giải bài hộ. Bí bài thì xem lại sách bài học 2 buổi gần nhất hoặc hỏi giáo viên.", go: [{ label: "Tự học thêm", act: "selfstudy" }] },
  { id: "hello", q: "", keys: ["xin chao", "chao", "hello", "hi", "alo"], a: "Chào bạn. Bạn cần tìm gì trên CodingLab? Chọn một câu bên dưới hoặc gõ câu hỏi." },
  { id: "thanks", q: "", keys: ["cam on", "thank", "thanks", "ok", "da hieu", "hieu roi"], a: "Không có gì. Chúc bạn học tốt." },
];

const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const topicById = (id) => byId[id];

// Câu trả lời: bản quản trị đã sửa trong Hỏi đáp được ưu tiên hơn bản soạn sẵn.
export function answerText(t, faq = []) {
  if (!t.faq) return t.a;
  const cur = faq.find((f) => f.id === t.faq); const base = DEFAULT_SITE.faq.find((f) => f.id === t.faq);
  return cur?.a?.trim() && cur.a !== base?.a ? cur.a : t.a;
}

const STOP = new Set("la co khong duoc the nao o dau khi gi cua minh em ban toi cho va thi lam sao vi bi mot nhung cac voi trong den vao ra a ah oi nhe".split(" "));
const words = (s) => normalize(s).replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
// Chữ hay viết tắt.
const SHORT = { ko: "khong", k: "khong", hok: "khong", kh: "khong", dc: "duoc", dk: "duoc", bt: "bai tap", kt: "kiem tra", ktra: "kiem tra", gv: "giao vien", bh: "bao gio", ntn: "the nao", cp: "checkpoint", j: "gi", mk: "minh", tl: "tai lieu", pm: "phan mem" };
const clean = (s) => words(s).map((w) => SHORT[w] || w).join(" ");

// Tìm chủ đề hợp nhất. hit: đủ chắc để trả lời; near: các câu gần giống để gợi ý.
export function findTopic(text, faq = []) {
  const t = ` ${clean(text)} `;
  const mine = new Set(TOPICS.map((x) => x.faq).filter(Boolean));
  const tokens = new Set(t.split(" ").filter((w) => w && !STOP.has(w)));
  const overlap = (q) => { const w = [...new Set(clean(q).split(" "))].filter((x) => x && !STOP.has(x)); const n = w.filter((x) => tokens.has(x)).length; return w.length && tokens.size ? n / Math.max(w.length, tokens.size) : 0; };
  const pool = [
    ...TOPICS.map((x) => ({ topic: x, score: x.keys.reduce((s, k) => (t.includes(` ${k} `) ? s + k.split(" ").length ** 2 : s), 0) + overlap(x.q) * 4 })),
    // Câu quản trị tự thêm trong Hỏi đáp.
    ...faq.filter((f) => !mine.has(f.id) && f.q && f.a).map((f) => ({ topic: { id: `faq-${f.id}`, q: f.q, a: f.a }, score: overlap(f.q) * 9 })),
  ].sort((a, b) => b.score - a.score);
  // Lời chào kèm câu hỏi thì trả lời câu hỏi.
  const real = pool.filter((x) => !["hello", "thanks"].includes(x.topic.id));
  const best = real[0]?.score >= 2 ? real[0] : pool[0];
  return { hit: best && best.score >= (["hello", "thanks"].includes(best.topic.id) ? 1 : 2) ? best.topic : null, near: real.filter((x) => x.score > 0.5 && x.topic.q).slice(0, 3).map((x) => x.topic) };
}

// Mã lớp trong câu, ví dụ "lớp em là ptb17".
// "sb2", "sb3" là đuôi file Scratch.
export const codeIn = (text) => String(text).replace(/\.?\bsb[23]\b/gi, " ").toUpperCase().match(/(?:^|[^A-Z0-9])((?:(?:S|G|PT|JS|CS|PRE)[BAI]|PRE|ARM)-?\d{1,3}[A-Z]?)(?![A-Z0-9])/)?.[1] || "";

const long = (d) => d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" });
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

// Trả lời theo lịch của lớp.
export function classAnswer(kind, cls) {
  const { total } = estimateSession(cls); const now = today();
  const at = cls.startTime ? `, lúc ${cls.startTime}` : "";
  if (kind === "when") {
    const list = CLASS_CHECKPOINTS.map((c) => ({ c, d: dateOfSession(cls, c.session) })).filter((x) => x.d && x.d >= now && cls.assignments?.[x.c.id]?.mode !== "none");
    if (!list.length) return `Lớp ${cls.code} không còn buổi kiểm tra nào sắp tới, hoặc chưa có lịch.`;
    return `Lớp ${cls.code}:\n${list.map((x) => `${x.c.label} (${x.c.title.toLowerCase()}): ${long(x.d)}${at}`).join("\n")}`;
  }
  for (let n = 1; n <= total; n++) { const d = dateOfSession(cls, n); if (d && d >= now) return `Lớp ${cls.code} học buổi ${n}/${total} vào ${d.getTime() === now.getTime() ? "hôm nay" : long(d)}${at}${cls.campus ? `, cơ sở ${cls.campus}` : ""}.`; }
  return `Lớp ${cls.code} đã học xong hoặc chưa có lịch.`;
}

// Câu gợi ý theo trang đang xem.
export function suggestionsFor(path) {
  if (/^\/lop\//.test(path)) return ["exam", "when", "next", "slides", "score"];
  if (/^\/hoc-thu/.test(path)) return ["trial", "submit", "answer", "complain"];
  if (/^\/tai-lieu/.test(path)) return ["docs", "install", "enter"];
  if (/^\/huong-dan-slides/.test(path)) return ["slides", "present"];
  return ["enter", "exam", "when", "docs", "trial"];
}

// Trang đang làm bài: không hiện trợ giúp, để không che đề và không thành chỗ hỏi bài.
export const hiddenOn = (path) => /^\/lop\/[^/]+\/de\//.test(path) || /^\/thu-de\//.test(path) || (/^\/hoc-thu\/[^/]+/.test(path) && path !== "/hoc-thu/danh-gia");
