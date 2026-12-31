// Trộn danh sách học sinh vừa cập nhật từ máy chủ vào bảng đang sửa.
// rows: bảng đang hiện, saved: bản máy chủ lần trước, fresh: bản máy chủ mới.
// Ô nào giáo viên đang sửa thì giữ nguyên, ô chưa sửa thì lấy bản mới. Dòng giáo viên đã xoá thì không thêm lại.
export function mergeRows(rows, saved, fresh) {
  const old = new Map(saved.map((r) => [r.id, r])); const now = new Map(fresh.map((r) => [r.id, r])); const here = new Set(rows.map((r) => r.id));
  const touched = (r) => { const o = old.get(r.id); return !o || Object.keys(o).some((k) => r[k] !== o[k]); };
  const kept = rows.filter((r) => r._new || now.has(r.id) || touched(r)).map((r) => {
    const o = old.get(r.id); const f = now.get(r.id);
    return o && f && !r._new ? Object.fromEntries(Object.keys(f).map((k) => [k, r[k] === o[k] ? f[k] : r[k]])) : r;
  });
  const added = fresh.filter((f) => !here.has(f.id) && !old.has(f.id));
  const all = [...kept, ...added];
  // Chưa đổi thứ tự dòng thì theo thứ tự của máy chủ.
  if (rows.map((r) => r.id).join() !== saved.map((r) => r.id).join()) return all;
  const pos = new Map(fresh.map((f, i) => [f.id, i]));
  return all.sort((a, b) => (pos.get(a.id) ?? 1e6) - (pos.get(b.id) ?? 1e6));
}
