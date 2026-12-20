// Chuẩn hoá & kiểm tra họ tên học sinh (tiếng Việt có dấu).
import { normalize } from "./text";

export const NAME_HINT = "Ghi đủ họ và tên, có dấu, viết hoa chữ cái đầu. Ví dụ: Nguyễn Văn An. Không viết tắt, không biệt danh, không số hay ký hiệu.";

export function formatName(raw) {
  return String(raw || "").normalize("NFC").replace(/\s+/g, " ").trim()
    .split(" ").filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase("vi") + w.slice(1).toLocaleLowerCase("vi"))
    .join(" ");
}

// Trả về "" nếu hợp lệ, ngược lại là lý do.
export function checkName(raw) {
  const name = formatName(raw);
  if (!name) return "Chưa nhập họ tên.";
  if (!/^[\p{L} ]+$/u.test(name)) return "Tên chỉ gồm chữ cái, không có số hay ký hiệu.";
  const words = name.split(" ");
  if (words.length < 2) return "Ghi đủ cả họ và tên (ít nhất 2 chữ).";
  if (words.length > 5) return "Tên quá dài, chỉ ghi họ và tên thật.";
  if (name.length > 40) return "Tên quá dài.";
  if (words.some((w) => !/[aeiouy]/.test(normalize(w)))) return "Có chữ không đúng chính tả tiếng Việt.";
  if (/(.)\1\1/u.test(normalize(name).replace(/ /g, ""))) return "Tên có ký tự lặp bất thường.";
  if (words.some((w) => w.length > 7)) return "Có chữ quá dài, kiểm tra lại chính tả.";
  return "";
}

export const nameKey = (name) => normalize(formatName(name)).replace(/[^a-z ]/g, "").trim().replace(/\s+/g, "-");
