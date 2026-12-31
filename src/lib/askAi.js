// Hỏi AI khi bộ câu soạn sẵn không có câu trả lời. Khoá API nằm ở hàm api/chat.js trên Vercel, không nằm trong web.
const URL_ = (import.meta.env.VITE_CHAT_URL || "").trim();
export const HAS_AI = /^https?:\/\//.test(URL_);

// Bỏ thông tin cá nhân trước khi gửi đi hoặc lưu lại: email, link, số điện thoại, tên tự giới thiệu.
export function scrub(q) {
  return String(q || "")
    .replace(/\S+@\S+\.\S+/g, "[email]").replace(/https?:\/\/\S+/gi, "[link]").replace(/\+?\d(?:[\s.-]?\d){7,}/g, "[số]")
    .replace(/((?:tên|tôi|mình|em|con|cháu|tớ)\s+(?:(?:em|mình|con|cháu|tớ|tôi)\s+)?(?:là|tên(?:\s+là)?)\s+)((?:\p{Lu}[\p{L}]*\s*){1,5})/giu, (all, a, name) => (/^\p{Lu}/u.test(name) ? `${a}[tên] ` : all))
    .replace(/\s+/g, " ").trim().slice(0, 200);
}

/** Trả về câu trả lời, hoặc null nếu chưa bật AI, lỗi mạng, hết lượt. */
export async function askAi(question, admin = false) {
  if (!HAS_AI) return null;
  const stop = new AbortController(); const t = setTimeout(() => stop.abort(), 20000);
  try {
    const r = await fetch(URL_, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: scrub(question), ...(admin && { scope: "admin" }) }), signal: stop.signal });
    return r.ok ? (await r.json()).answer?.trim() || null : null;
  } catch { return null; } finally { clearTimeout(t); }
}
