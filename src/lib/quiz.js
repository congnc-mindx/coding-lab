// Đề dạng câu hỏi viết bằng Markdown:
//   ### Câu 1 (1.0đ)          → câu hỏi, điểm trong ngoặc (không ghi thì mặc định 1 điểm khi chấm)
//   - [ ] phương án sai       → trắc nghiệm; "- [x]" = đáp án đúng (chỉ quản trị thấy)
//   ### Câu 3 (1.0đ) {code}   → ô viết code; {text} → ô trả lời chữ
//   ```test                   → bộ test chấm code tự động (học sinh không thấy), các ca cách nhau bằng dòng ---
//   in: Tường Duy | twdii     → dữ liệu nhập, mỗi giá trị cách nhau bằng |
//   out: Xin chào Tường Duy   → kết quả in ra phải CHỨA chuỗi này (bỏ qua khoảng trắng, hoa/thường)
//   out= ...                  → kết quả in ra phải ĐÚNG BẰNG chuỗi này (bỏ qua khoảng trắng, hoa/thường)
//   check: name == "John"     → biểu thức Python đúng sau khi chạy code
//   has: input(               → code phải có đoạn này;  not: sort → code không được có đoạn này
//   ```
//   ### Câu 5 (2đ) {code} [Nền tảng Python]  → [..] là nhóm năng lực để viết đánh giá
//   ```solution                → đáp án / code mẫu / hướng dẫn giải (học sinh chỉ thấy sau khi nộp)
const HEAD = /^#{2,4}\s+Câu\s+(\d+)\s*(?:\(\s*([\d.,]+)\s*đ?\s*\))?\s*:?\s*(?:\{(code|text)\})?\s*(?:\[([^\]]+)\])?\s*$/gim;
// Hướng dẫn giải có thể chứa khối code bên trong: dùng 4 dấu ` để bọc ngoài (````solution ... ````).
const SOLUTION_BLOCK = /(`{3,})solution\s*\n([\s\S]*?)\n?\1(?!`)/g;
const OPT = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/;
const TEST_BLOCK = /```test\s*\n([\s\S]*?)```/g;

export function parseTests(src) {
  return src.split(/^\s*---\s*$/m).map((chunk) => {
    const t = { input: [], out: [], exact: [], check: [], has: [], not: [] };
    chunk.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*(in|out|check|has|not)\s*(:|=)\s?(.*)$/i);
      if (!m) return;
      const [, k, op, v] = m;
      const key = k.toLowerCase();
      if (key === "in") t.input.push(...v.split("|").map((x) => x.trim()));
      else if (key === "out") (op === "=" ? t.exact : t.out).push(v.trim());
      else t[key].push(v.trim());
    });
    return t;
  }).filter((t) => t.input.length || t.out.length || t.exact.length || t.check.length || t.has.length || t.not.length);
}

export function parseQuiz(md = "") {
  const heads = [...md.matchAll(HEAD)];
  if (!heads.length) return null;
  const intro = md.slice(0, heads[0].index).trim();
  const questions = heads.map((h, i) => {
    let body = md.slice(h.index + h[0].length, heads[i + 1]?.index ?? md.length);
    const tests = [];
    body = body.replace(TEST_BLOCK, (_, src) => { tests.push(...parseTests(src)); return ""; });
    let solution = "";
    body = body.replace(SOLUTION_BLOCK, (_, _f, src) => { solution += src.replace(/\s+$/, ""); return ""; });
    const options = []; const prompt = [];
    body.split(/\r?\n/).forEach((line) => {
      const m = line.match(OPT);
      if (m) options.push({ text: m[2].trim(), correct: m[1].toLowerCase() === "x" });
      else prompt.push(line);
    });
    const type = options.length ? "choice" : h[3] || (/viết (chương trình|câu lệnh|cú pháp)|lệnh/i.test(body) ? "code" : "text");
    return { id: `q${h[1]}`, no: Number(h[1]), points: h[2] ? Number(h[2].replace(",", ".")) : 0, prompt: prompt.join("\n").trim(), options, type, tests, solution, skill: (h[4] || "").trim() };
  })
    // Trắc nghiệm trước, thực hành sau; đánh số lại liên tục (id giữ nguyên để chấm bài cũ không lệch).
    .map((q, i) => ({ q, i })).sort((a, b) => (a.q.type === "choice" ? 0 : 1) - (b.q.type === "choice" ? 0 : 1) || a.i - b.i)
    .map(({ q }, i) => ({ ...q, no: i + 1 }));
  return { intro, questions, total: questions.reduce((s, q) => s + q.points, 0) };
}

// Bỏ đáp án và bộ test trước khi đưa đề cho học sinh.
export const stripAnswers = (md = "") => md.replace(/^(\s*[-*]\s+)\[[xX]\]/gm, "$1[ ]").replace(TEST_BLOCK, "").replace(SOLUTION_BLOCK, "");
