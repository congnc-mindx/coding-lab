// Trợ giúp dùng web: tìm câu trả lời soạn sẵn theo câu hỏi của học sinh, chạy hoàn toàn trên máy.
// Câu nào không tìm thấy mới chuyển cho AI, nếu đã cấu hình (xem askAi.js).
import adminTopics from "./guide-admin-topics.json";
import topics from "./guide-topics.json";
import { DEFAULT_SITE } from "./defaults";
import { CLASS_CHECKPOINTS } from "./constants";
import { dateOfSession, estimateSession } from "./progress";
import { normalize } from "./text";

// Nội dung ở guide-topics.json, dùng chung với hàm trả lời bằng AI (api/chat.js).
// keys: cụm từ không dấu. faq: câu tương ứng trong mục Hỏi đáp; quản trị sửa câu đó thì trợ giúp dùng bản đã sửa.
// need "class": câu trả lời lấy từ lịch của lớp.
export const TOPICS = topics;
// Hướng dẫn cho trang quản trị.
export const ADMIN_TOPICS = adminTopics;

const byId = Object.fromEntries([...TOPICS, ...ADMIN_TOPICS].map((t) => [t.id, t]));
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
const SMALL = /^(a-)?(hello|thanks)$/;
export function findTopic(text, faq = [], list = TOPICS) {
  const t = ` ${clean(text)} `;
  const mine = new Set(list.map((x) => x.faq).filter(Boolean));
  const tokens = new Set(t.split(" ").filter((w) => w && !STOP.has(w)));
  const overlap = (q) => { const w = [...new Set(clean(q).split(" "))].filter((x) => x && !STOP.has(x)); const n = w.filter((x) => tokens.has(x)).length; return w.length && tokens.size ? n / Math.max(w.length, tokens.size) : 0; };
  const pool = [
    ...list.map((x) => ({ topic: x, score: x.keys.reduce((s, k) => (t.includes(` ${k} `) ? s + k.split(" ").length ** 2 : s), 0) + overlap(x.q) * 4 })),
    // Câu quản trị tự thêm trong Hỏi đáp.
    ...faq.filter((f) => !mine.has(f.id) && f.q && f.a).map((f) => ({ topic: { id: `faq-${f.id}`, q: f.q, a: f.a }, score: overlap(f.q) * 9 })),
  ].sort((a, b) => b.score - a.score);
  // Lời chào kèm câu hỏi thì trả lời câu hỏi.
  const real = pool.filter((x) => !SMALL.test(x.topic.id));
  const best = real[0]?.score >= 2 ? real[0] : pool[0];
  return { hit: best && best.score >= (SMALL.test(best.topic.id) ? 1 : 2) ? best.topic : null, near: real.filter((x) => x.score > 0.5 && x.topic.q).slice(0, 3).map((x) => x.topic) };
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

const ADMIN_HINTS = {
  "": ["a-sync", "a-room", "a-students", "a-final", "a-grade"],
  "phong-thi": ["a-room", "a-close", "a-redo", "a-date"],
  lop: ["a-students", "a-assign", "a-final", "a-project", "a-inherit", "a-hide"],
  "bai-nop": ["a-grade", "a-redo", "a-book", "a-complain"],
  "so-diem": ["a-book", "a-grade"],
  "khieu-nai": ["a-complain", "a-grade"],
  "gop-y": ["a-feedback", "a-complain"],
  "tin-nhan": ["a-message", "a-date"],
  de: ["a-exam", "a-assign"],
  mau: ["a-links", "a-final"],
  "giao-dien": ["a-site", "a-samples", "a-preview"],
};
// Câu gợi ý theo trang đang xem.
export function suggestionsFor(path) {
  if (/^\/admin/.test(path)) return ADMIN_HINTS[path.split("/")[2] || ""] || ADMIN_HINTS[""];
  if (/^\/lop\//.test(path)) return ["exam", "when", "next", "slides", "samples", "score"];
  if (/^\/hoc-thu/.test(path)) return ["trial", "submit", "answer", "complain"];
  if (/^\/tai-lieu/.test(path)) return ["docs", "install", "enter"];
  if (/^\/huong-dan-slides/.test(path)) return ["samples", "slides", "present"];
  return ["enter", "exam", "when", "docs", "present", "samples"];
}

// Trang đang làm bài: không hiện trợ giúp, để không che đề và không thành chỗ hỏi bài.
export const hiddenOn = (path) => /^\/lop\/[^/]+\/de\//.test(path) || /^\/thu-de\//.test(path) || (/^\/hoc-thu\/[^/]+/.test(path) && path !== "/hoc-thu/danh-gia");
