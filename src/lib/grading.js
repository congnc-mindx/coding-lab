// Chấm điểm: trắc nghiệm so đáp án; code chạy bộ test (không khắt khe cách trình bày).
import { checkAll, readTicks } from "./webcheck";
export const pointsOf = (q) => q.points || 1;

// Bỏ khoảng trắng, xuống dòng, phân biệt hoa thường → so sánh nhẹ nhàng.
export const loose = (s) => String(s ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, "");
const looseCode = (s) => String(s ?? "").replace(/\s+/g, "").toLowerCase();

export function gradeChoice(q, answer) {
  if (answer === undefined || answer === null || answer === "") return 0;
  return q.options[answer]?.correct ? pointsOf(q) : 0;
}

// runPython(code, stdinLines, checks) → { out, error, checks: [bool] }
export async function runTests(q, code, runPython) {
  // Thực hành theo hướng dẫn: mỗi bước học sinh đánh dấu xong được 1 phần điểm.
  if (q.type === "task") {
    const ticks = readTicks(code, q.steps?.length || 0);
    const details = ticks.map((ok, i) => ({ ok, reasons: ok ? [] : [`chưa xong bước ${i + 1}`], out: "", error: null, input: [] }));
    return { passed: ticks.filter(Boolean).length, total: ticks.length, details };
  }
  // Trang web: mỗi bước là một ca kiểm tra cấu trúc HTML và CSS.
  if (q.type === "web") {
    if (!q.tests?.length) return { passed: 0, total: 0, details: [] };
    const res = String(code || "").trim() ? checkAll(code, q.tests, q.base) : q.tests.map(() => ({ ok: false, reasons: ["chưa làm"] }));
    const details = res.map((r) => ({ ...r, out: "", error: null, input: [] }));
    return { passed: details.filter((d) => d.ok).length, total: details.length, details };
  }
  if (!q.tests?.length || !String(code || "").trim()) return { passed: 0, total: q.tests?.length || 0, details: [] };
  // Câu tự luận có đáp án (đoán kết quả): so câu trả lời với đáp án, bỏ qua khoảng trắng và hoa/thường.
  if (q.type === "text") {
    const details = q.tests.map((t) => {
      const reasons = [];
      t.exact.forEach((o) => { if (loose(code) !== loose(o)) reasons.push(`đáp án là “${o}”`); });
      t.out.forEach((o) => { if (!loose(code).includes(loose(o))) reasons.push(`thiếu “${o}”`); });
      return { ok: !reasons.length, reasons, out: "", error: null, input: [] };
    });
    return { passed: details.filter((d) => d.ok).length, total: details.length, details };
  }
  const details = [];
  for (const t of q.tests) {
    const reasons = [];
    t.has.forEach((h) => { if (!looseCode(code).includes(looseCode(h))) reasons.push(`thiếu “${h}”`); });
    t.not.forEach((h) => { if (looseCode(code).includes(looseCode(h))) reasons.push(`không được dùng “${h}”`); });
    const needRun = t.out.length || t.exact.length || t.check.length || t.input.length;
    let out = ""; let error = null;
    if (needRun) {
      const r = await runPython(code, t.input, t.check);
      out = r.out; error = r.error;
      t.out.forEach((o) => { if (!loose(out).includes(loose(o))) reasons.push(`kết quả thiếu “${o}”`); });
      t.exact.forEach((o) => { if (loose(out) !== loose(o)) reasons.push("kết quả chưa đúng"); });
      (r.checks || []).forEach((ok, i) => { if (!ok) reasons.push(`sai: ${t.check[i]}`); });
      if (error && (t.out.length || t.exact.length || t.check.length)) reasons.push("chương trình báo lỗi");
    }
    details.push({ ok: !reasons.length, reasons, out, error, input: t.input });
  }
  return { passed: details.filter((d) => d.ok).length, total: details.length, details };
}

// Tổng điểm một bài nộp. manual: điểm chấm tay; auto: kết quả test code đã lưu.
export function scoreSubmission(quiz, sub) {
  const grade = sub.grade || {};
  let total = 0; let max = 0; let pending = 0;
  const per = {};
  quiz.questions.forEach((q) => {
    const p = pointsOf(q); max += p;
    let s = null;
    if (grade.manual?.[q.id] !== undefined && grade.manual[q.id] !== "") s = Number(grade.manual[q.id]);
    else if (q.type === "choice") s = gradeChoice(q, sub.answers?.[q.id]);
    else if (grade.auto?.[q.id]?.total) s = Math.round((p * grade.auto[q.id].passed / grade.auto[q.id].total) * 100) / 100;
    else if (!String(sub.answers?.[q.id] ?? "").trim()) s = 0;
    if (s === null) pending++; else total += s;
    per[q.id] = s;
  });
  return { total: Math.round(total * 100) / 100, max, pending, per };
}
