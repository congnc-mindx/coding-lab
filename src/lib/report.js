// Đánh giá sau khi chấm: nhận xét từng câu, điểm theo nhóm năng lực, mức kết luận và lời tư vấn phụ huynh.
// Làm theo cách chấm của rubric (không cần AI): mọi nhận xét sinh từ kết quả chấm và bộ test.
import { pointsOf } from "./grading";

const LETTERS = "ABCDEFGH";
const fmt = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/\.?0+$/, ""));

// Thang mặc định theo % điểm (đề có thể tự khai báo thang riêng trong trường levels).
export const DEFAULT_LEVELS = [
  { min: 85, name: "Rất tốt", advice: "Nắm chắc kiến thức của bài, sẵn sàng học nội dung tiếp theo." },
  { min: 65, name: "Khá", advice: "Nắm được phần lớn kiến thức, cần luyện thêm các câu còn sai." },
  { min: 40, name: "Cần củng cố", advice: "Cần ôn lại kiến thức nền và làm thêm bài thực hành." },
  { min: 0, name: "Cần học lại nền tảng", advice: "Nên ôn lại từ đầu cùng giáo viên trước khi học tiếp." },
];

export function skillOf(q) {
  if (q.skill) return q.skill;
  if (q.type === "choice") return "Kiến thức nền";
  if (q.type === "code") return "Viết code & logic";
  return q.tests?.length ? "Đọc hiểu code" : "Tư duy giải bài toán";
}

export function cleanError(e) {
  const m = String(e || "").replace(/\s*\(line \d+\)$/, "").match(/(\w+Error)[:\s]*(.*)$/);
  if (!m) return "chương trình báo lỗi";
  const name = { SyntaxError: "lỗi cú pháp", IndentationError: "lỗi thụt lề", NameError: "dùng tên biến/hàm chưa có", TypeError: "sai kiểu dữ liệu", ValueError: "sai giá trị nhập", ZeroDivisionError: "chia cho 0", IndexError: "truy cập ngoài danh sách", EOFError: "nhập thiếu dữ liệu" }[m[1]];
  return name ? `${name} (${m[1]})` : m[1];
}

// Nhận xét ngắn cho một câu.
export function noteFor(q, answer, got, auto) {
  const max = pointsOf(q);
  const blank = answer === undefined || answer === null || String(answer).trim() === "";
  if (q.type === "choice") {
    if (blank) return "Bỏ trống.";
    const right = q.options.findIndex((o) => o.correct);
    return got >= max ? "Đúng." : `Chọn ${LETTERS[answer]}, đáp án đúng là ${LETTERS[right]}.`;
  }
  if (blank) return "Chưa làm câu này.";
  if (got === null || got === undefined) return "Chờ giáo viên chấm phần tự luận.";
  if (got >= max) return q.type === "code" ? "Chạy đúng mọi trường hợp thử." : "Đúng.";
  const det = auto?.details || [];
  if (q.type === "text") return det[0]?.reasons?.[0] ? `Chưa đúng: ${det[0].reasons[0]}.` : "Chưa đúng.";
  const err = det.find((d) => d.error);
  if (err && det.every((d) => !d.ok)) return `Code chưa chạy được: ${cleanError(err.error)}.`;
  const bad = det.filter((d) => !d.ok);
  const first = bad[0];
  const parts = [`Đúng ${det.length - bad.length}/${det.length} trường hợp thử.`];
  if (first) parts.push(`${first.input?.length ? `Với dữ liệu nhập ${first.input.join(", ")}: ` : ""}${first.error ? cleanError(first.error) : first.reasons?.[0] || "kết quả chưa đúng"}.`);
  return parts.join(" ");
}

export function levelFor(pct, levels) {
  const list = [...(levels?.length ? levels : DEFAULT_LEVELS)].sort((a, b) => b.min - a.min);
  return list.find((l) => pct * 100 >= l.min) || list[list.length - 1];
}

// quiz: đề đầy đủ (có đáp án); sc: kết quả scoreSubmission + auto (chi tiết test).
export function buildReport(quiz, answers, sc, levels, meta = {}) {
  const per = quiz.questions.map((q) => {
    const got = sc.per?.[q.id];
    return { q, got, max: pointsOf(q), skill: skillOf(q), note: noteFor(q, answers?.[q.id], got, sc.auto?.[q.id]) };
  });
  const groups = [];
  per.forEach((r) => {
    let g = groups.find((x) => x.name === r.skill);
    if (!g) groups.push((g = { name: r.skill, got: 0, max: 0, pending: 0 }));
    g.max += r.max;
    if (r.got === null || r.got === undefined) g.pending += r.max; else g.got += r.got;
  });
  groups.forEach((g) => { const m = g.max - g.pending; g.pct = m > 0 ? g.got / m : null; });
  const graded = per.reduce((t, r) => t + (r.got === null || r.got === undefined ? 0 : r.max), 0);
  const total = per.reduce((t, r) => t + (r.got || 0), 0);
  const pct = graded ? total / graded : 0;
  const level = levelFor(pct, levels);
  const rated = groups.filter((g) => g.pct !== null);
  const strong = [...rated].sort((a, b) => b.pct - a.pct).filter((g) => g.pct >= 0.7);
  const weak = [...rated].sort((a, b) => a.pct - b.pct).filter((g) => g.pct < 0.6);
  const name = meta.name || "Học sinh";
  const lines = [`${name} đạt ${fmt(total)}/${fmt(sc.max ?? quiz.questions.reduce((t, q) => t + pointsOf(q), 0))} điểm${meta.title ? ` bài ${meta.title}` : ""}.`];
  if (strong.length) lines.push(`Điểm mạnh: ${strong.slice(0, 2).map((g) => g.name.toLowerCase()).join(", ")}.`);
  if (weak.length) lines.push(`Cần cải thiện: ${weak.slice(0, 2).map((g) => g.name.toLowerCase()).join(", ")}.`);
  lines.push(`Kết luận: ${level.name}. ${level.advice}`);
  const pending = per.filter((r) => r.got === null || r.got === undefined).length;
  if (pending) lines.push(`(${pending} câu tự luận đang chờ giáo viên chấm.)`);
  return { per, groups, level, total, pct, parentNote: lines.join(" "), tips: tipsFor({ per, strong, weak, pct, pending }) };
}

// Gợi ý luyện tập theo tên nhóm năng lực.
function practiceFor(name) {
  const n = name.toLowerCase();
  if (/code|logic|lập trình/.test(n)) return "Viết lại code các câu sai, chạy thử với nhiều dữ liệu khác nhau trước khi nộp.";
  if (/đọc hiểu|dò/.test(n)) return "Dò code bằng tay: ghi giá trị từng biến sau mỗi dòng rồi mới đoán kết quả.";
  if (/tư duy|giải quyết|vấn đề/.test(n)) return "Chia bài toán thành từng bước nhỏ, viết các bước ra giấy rồi mới làm.";
  if (/sử dụng|công cụ|máy tính/.test(n)) return "Mở lại phần mềm, tự làm lại từng thao tác trong sách bài học.";
  if (/sản phẩm|game|dự án/.test(n)) return "Làm lại sản phẩm theo từng yêu cầu, kiểm tra từng chức năng sau khi làm xong.";
  return "Đọc lại sách bài học phần này và ghi chú những chỗ hay nhầm.";
}

// Lời khuyên cho học sinh sau bài làm: làm tốt gì, cần luyện gì, nên làm gì tiếp.
function tipsFor({ per, strong, weak, pct, pending }) {
  const wrong = per.filter((r) => r.got !== null && r.got !== undefined && r.got < r.max);
  const codeErr = per.find((r) => /chưa chạy được|lỗi/.test(r.note) && r.q.type === "code");
  const good = strong[0];
  const bad = weak[0];
  const tips = [];
  tips.push({
    kind: "good", title: "Bạn làm tốt",
    text: good ? `Phần ${good.name.toLowerCase()} đạt ${fmt(good.got)}/${fmt(good.max - good.pending)} điểm. Giữ cách làm này nhé.`
      : pct > 0 ? `Bạn đã làm đúng ${per.filter((r) => r.got >= r.max && r.max > 0).length} câu. Mỗi câu đúng là một phần kiến thức đã nắm được.`
      : "Bạn đã hoàn thành bài kiểm tra. Xem đáp án để biết mình còn thiếu gì nhé.",
  });
  tips.push({
    kind: "fix", title: wrong.length ? "Cần luyện thêm" : "Không có câu sai",
    text: !wrong.length ? (pending ? "Phần tự luận đang chờ giáo viên chấm." : "Bạn làm đúng tất cả các câu đã chấm.")
      : `${bad ? `${bad.name}: ${practiceFor(bad.name)} ` : ""}Xem lại câu ${wrong.slice(0, 6).map((r) => r.q.no).join(", ")}${wrong.length > 6 ? "…" : ""}.`,
  });
  tips.push({
    kind: "next", title: "Bước tiếp theo",
    text: codeErr ? `${codeErr.note.replace(/^Code chưa chạy được: /, "Code câu " + codeErr.q.no + " gặp ")} Mở phần đáp án để xem dòng bị lỗi.`
      : pct >= 0.85 ? "Thử sức với bài khó hơn trong mục Tự học thêm."
      : pct >= 0.5 ? "Làm lại các câu sai mà không nhìn đáp án, rồi so sánh với hướng dẫn giải."
      : "Ôn lại sách bài học các buổi trước, phần nào chưa hiểu thì hỏi giáo viên ngay buổi sau.",
  });
  return tips;
}
