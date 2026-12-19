// Đề dạng câu hỏi viết bằng Markdown:
//   ### Câu 1 (1.0đ)          → câu hỏi, điểm trong ngoặc
//   - [ ] phương án sai       → trắc nghiệm; "- [x]" = đáp án đúng (chỉ admin thấy)
//   ### Câu 3 (1.0đ) {code}   → ô viết code; {text} → ô trả lời chữ
const HEAD = /^#{2,4}\s+Câu\s+(\d+)\s*(?:\(\s*([\d.,]+)\s*đ?\s*\))?\s*:?\s*(?:\{(code|text)\})?\s*$/gim;
const OPT = /^\s*[-*]\s+\[( |x|X)\]\s+(.*)$/;

export function parseQuiz(md = "") {
  const heads = [...md.matchAll(HEAD)];
  if (!heads.length) return null;
  const intro = md.slice(0, heads[0].index).trim();
  const questions = heads.map((h, i) => {
    const body = md.slice(h.index + h[0].length, heads[i + 1]?.index ?? md.length);
    const options = []; const prompt = [];
    body.split(/\r?\n/).forEach((line) => {
      const m = line.match(OPT);
      if (m) options.push({ text: m[2].trim(), correct: m[1].toLowerCase() === "x" });
      else prompt.push(line);
    });
    const type = options.length ? "choice" : h[3] || (/viết (chương trình|câu lệnh|cú pháp)|lệnh/i.test(body) ? "code" : "text");
    return { id: `q${h[1]}`, no: Number(h[1]), points: h[2] ? Number(h[2].replace(",", ".")) : 0, prompt: prompt.join("\n").trim(), options, type };
  });
  return { intro, questions, total: questions.reduce((s, q) => s + q.points, 0) };
}

// Bỏ dấu đáp án trước khi đưa đề cho học sinh.
export const stripAnswers = (md = "") => md.replace(/^(\s*[-*]\s+)\[[xX]\]/gm, "$1[ ]");
