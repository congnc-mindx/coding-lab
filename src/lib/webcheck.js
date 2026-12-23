// Kiểm tra bài làm HTML, CSS mà không cần mở trang: đọc cấu trúc bằng DOMParser, đọc CSS bằng một bộ tách luật đơn giản.
// Dùng chung cho ô tích bước ngay khi học sinh gõ và cho chấm điểm.

const norm = (s) => String(s || "").replace(/\s+/g, " ").replace(/\s*([>+~,])\s*/g, "$1").trim().toLowerCase();

// Các luật CSS trong thẻ <style>: [{ selectors: ["h1", ".card"], props: { color: "red" } }]
export function cssRules(doc) {
  const css = [...doc.querySelectorAll("style")].map((s) => s.textContent).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [];
  // Bỏ qua phần trong @media: lấy luật bên trong như luật thường.
  const flat = css.replace(/@media[^{]*\{/g, "");
  for (const m of flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const props = {};
    m[2].split(";").forEach((d) => {
      const i = d.indexOf(":"); if (i < 0) return;
      const k = d.slice(0, i).trim().toLowerCase(); const v = d.slice(i + 1).trim();
      if (k && v) props[k] = v;
    });
    rules.push({ selectors: m[1].split(",").map(norm).filter(Boolean), props });
  }
  return rules;
}

const propMatch = (props, want) => {
  const w = want.toLowerCase();
  return Object.keys(props).some((k) => (w.endsWith("*") ? k.startsWith(w.slice(0, -1)) : k === w) && props[k]);
};

function hasProp(doc, rules, sel, want) {
  const s = norm(sel);
  if (rules.some((r) => r.selectors.includes(s) && propMatch(r.props, want))) return true;
  // Viết CSS ngay trong thẻ (style="...") cũng được tính.
  try {
    return [...doc.querySelectorAll(sel.replace(/:(hover|focus|active)\b/g, ""))].some((el) => {
      const props = {};
      String(el.getAttribute("style") || "").split(";").forEach((d) => { const i = d.indexOf(":"); if (i > 0) props[d.slice(0, i).trim().toLowerCase()] = d.slice(i + 1).trim(); });
      return propMatch(props, want);
    });
  } catch { return false; }
}

const safeAll = (doc, sel) => { try { return [...doc.querySelectorAll(sel)]; } catch { return []; } };
const loose = (s) => String(s ?? "").replace(/\s+/g, "").toLowerCase();

export function parseHtml(code) {
  return new DOMParser().parseFromString(String(code || ""), "text/html");
}

// Kết quả một bước (một ca test): { ok, reasons }
export function checkWeb(code, t, doc = parseHtml(code), rules = cssRules(doc)) {
  const reasons = [];
  t.el.forEach((sel) => { if (!safeAll(doc, sel).length) reasons.push(`chưa có ${sel}`); });
  t.text.forEach((sel) => { if (!safeAll(doc, sel).some((e) => e.textContent.trim())) reasons.push(`${sel} chưa có chữ`); });
  t.prop.forEach((p) => {
    const [sel, want] = p.split("|").map((x) => x.trim());
    if (!hasProp(doc, rules, sel, want)) reasons.push(`CSS của ${sel} chưa có ${want.replace("*", "")}`);
  });
  t.has.forEach((h) => { if (!loose(code).includes(loose(h))) reasons.push(`thiếu “${h}”`); });
  t.not.forEach((h) => { if (loose(code).includes(loose(h))) reasons.push(`không được dùng “${h}”`); });
  return { ok: !reasons.length, reasons };
}

// Ghép code của học sinh vào phần code có sẵn (bị khoá) của đề.
export const withBase = (code, base) => (base ? base.replace("{{code}}", () => String(code || "")) : String(code || ""));

export function checkAll(code, tests, base) {
  const doc = parseHtml(withBase(code, base)); const rules = cssRules(doc);
  return tests.map((t) => checkWeb(code, t, doc, rules));
}

// Trang hiển thị trong khung xem trước: thêm nền chữ dễ nhìn để bài làm đầu tiên đã trông gọn gàng.
export function previewDoc(code) {
  const base = typeof window !== "undefined" ? window.location.href.split("#")[0].replace(/[^/]*$/, "") : "";
  const head = `<base href="${base}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html{font-family:"Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.5;color:#1d1f24}body{margin:0;padding:20px}img{max-width:100%}*{box-sizing:border-box}</style>`;
  const src = String(code || "");
  return /<head[^>]*>/i.test(src) ? src.replace(/<head[^>]*>/i, (m) => m + head) : head + src;
}

// Đáp án dạng bước tự đánh dấu (câu {task}): lưu thành chuỗi "1,0,1" → [true,false,true]
export const readTicks = (v, n) => { const a = String(v || "").split(",").map((x) => x === "1"); return Array.from({ length: n }, (_, i) => !!a[i]); };
export const writeTicks = (arr) => (arr.some(Boolean) ? arr.map((x) => (x ? "1" : "0")).join(",") : "");
