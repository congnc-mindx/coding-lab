// Kế thừa danh sách học sinh khi lớp lên khoá (vd PTB44 → PTA44).
// Phần tính toán dùng chung cho Firestore và chế độ demo; đọc / ghi dữ liệu nằm ở store.js.
import { nameKey } from "./names";
import { sessionDatesOf } from "./progress";
import { isFinished } from "./visibility";

// Mã học sinh lấy từ tên; tên đã có người dùng thì thêm số (an, an-2, an-3) để không ghi đè lên nhau.
export function uniqueId(key, taken) {
  if (!taken.has(key)) return key;
  let n = 2;
  while (taken.has(`${key}-${n}`)) n++;
  return `${key}-${n}`;
}

/**
 * So danh sách lớp cũ với lớp mới. Chỉ coi là cùng một học sinh khi trùng mã, không gộp vì trùng tên.
 * status: "have" (đã có) · "missing" (chưa có) · "same" (trùng tên với học sinh khác mã) · "skipped" (từng bỏ khỏi lớp mới).
 * drafts: tên đang nhập dở ở form, chưa lưu.
 */
export function compareRosters(source, target, { skip = [], drafts = [] } = {}) {
  const src = source.filter((s) => s.name);
  const have = new Map(target.filter((s) => s.name).map((s) => [s.id, s]));
  const srcIds = new Set(src.map((s) => s.id));
  const names = new Set([...[...have.values()].filter((s) => !srcIds.has(s.id)).map((s) => s.name), ...drafts].map(nameKey));
  const left = new Set(skip);
  return src.map((s) => {
    const status = have.has(s.id) ? "have" : left.has(s.id) ? "skipped" : names.has(nameKey(s.name)) ? "same" : "missing";
    return { id: s.id, name: have.get(s.id)?.name || s.name, status, student: s };
  });
}

// Chỉ mang thông tin nhận diện. Điểm, bài nộp, dự án, link cá nhân ở lại lớp cũ.
export const identityOf = (s, order) => ({ name: s.name, nameKey: s.nameKey || s.id, order });
export const maxOrder = (list) => list.reduce((m, s) => Math.max(m, Number(s.order) || 0), 0);

// Các lớp trước của một lớp, gần nhất đứng trước. Theo previousId do Salary Tracker ghi, dừng khi gặp vòng lặp.
export function ancestorsOf(cls, byId) {
  const out = []; const seen = new Set([cls.id]);
  for (let id = cls.previousId; id && byId.has(id) && !seen.has(id); id = byId.get(id).previousId) { seen.add(id); out.push(byId.get(id)); }
  return out;
}

const endOf = (cls) => { const last = sessionDatesOf(cls).at(-1); return last ? new Date(`${last}T23:59:59`).getTime() : Infinity; };

/**
 * Chạy sau khi đồng bộ lớp: lớp mới còn trống và chưa từng kế thừa thì chép luôn,
 * các trường hợp khác trả về trong `review` để quản trị xem trước.
 * io.list(classId) đọc danh sách (lỗi phải throw), io.inherit(...) ghi vào lớp mới.
 */
export async function syncRosters(classes, io) {
  const byId = new Map(classes.map((c) => [c.id, c]));
  const cache = new Map();
  const roster = async (id) => { if (!cache.has(id)) cache.set(id, await io.list(id)); return cache.get(id); };
  const result = { copied: [], review: [], errors: [] };
  const jobs = classes.filter((c) => c.previousId && !isFinished(c)).map((c) => ({ target: c, chain: ancestorsOf(c, byId) })).filter((j) => j.chain.length)
    .sort((a, b) => a.chain.length - b.chain.length); // lớp trước trong chuỗi xử lý trước

  for (const { target, chain } of jobs) {
    const direct = chain[0];
    const marks = target.inheritedFrom || {};
    // Đã đối chiếu sau khi lớp cũ kết thúc: danh sách cũ không đổi nữa, khỏi đọc lại.
    if (chain.some((c) => marks[c.id] >= endOf(direct))) continue;
    let from = direct;
    try {
      let source = [];
      for (const c of chain) { source = (await roster(c.id)).filter((s) => s.name); if (source.length) { from = c; break; } }
      if (!source.length) continue;
      const current = await roster(target.id);
      const rows = compareRosters(source, current, { skip: target.rosterSkip });
      const open = rows.filter((r) => r.status === "missing" || r.status === "same");
      const fresh = !current.some((s) => s.name) && !Object.keys(marks).length && !target.rosterSkip?.length && from === direct;
      if (fresh) {
        const r = await io.inherit({ targetId: target.id, sourceId: from.id, students: open.map((x) => x.student), official: true, startOrder: 0 });
        cache.set(target.id, [...current, ...r.added, ...r.existed]);
        result.copied.push({ from: from.id, to: target.id, count: r.added.length });
      } else if (open.length) result.review.push({ from: from.id, to: target.id, count: open.length });
      else if (!marks[from.id] || isFinished(direct)) await io.inherit({ targetId: target.id, sourceId: from.id, students: [], official: true });
    } catch (e) {
      result.errors.push({ from: from.id, to: target.id, message: rosterError(e) });
      if (isBlocked(e)) break; // mất mạng / bị từ chối quyền: các lớp sau cũng sẽ lỗi như vậy
    }
  }
  return result;
}

const OFFLINE = ["unavailable", "deadline-exceeded", "roster/timeout"];
const isBlocked = (e) => e?.code === "permission-denied" || OFFLINE.includes(e?.code);
export function rosterError(e) {
  if (e?.code === "permission-denied") return "Firestore từ chối quyền. Đăng nhập lại bằng tài khoản quản trị rồi thử lại.";
  if (e?.code === "roster/timeout") return "Firebase phản hồi quá lâu nên chưa rõ đã lưu hay chưa. Tải lại danh sách rồi thử lại, học sinh đã có sẽ không bị thêm lần nữa.";
  if (OFFLINE.includes(e?.code)) return "Không kết nối được Firebase. Kiểm tra mạng rồi thử lại.";
  if (e?.code === "class/missing") return "Lớp này không còn trên web. Tải lại trang quản trị.";
  return e?.message || "Có lỗi khi xử lý danh sách học sinh.";
}
