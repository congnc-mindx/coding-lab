import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { api } from "../../lib/store";
import { ancestorsOf, compareRosters, maxOrder, rosterError } from "../../lib/inherit";
import { normalize } from "../../lib/text";
import { statusOf } from "../../lib/visibility";
import { toast } from "../../components/Toaster";
import { Checkbox, Modal, SearchInput, Select } from "../../components/ui";

const STATUS = { active: "đang học", upcoming: "sắp khai giảng", finished: "đã xong" };
const NOTE = { have: "Đã có", same: "Trùng tên, kiểm tra lại", skipped: "Đã bỏ khỏi lớp này trước đó" };

// Chọn lớp nguồn khi lớp chưa có liên kết khoá trước: gợi ý lớp cùng cơ sở, cùng môn, đã xong.
function SourcePicker({ target, classes, value, onChange }) {
  const [campus, setCampus] = useState(() => (classes.some((c) => c.id !== target.id && c.campus === target.campus) ? target.campus || "" : "*"));
  const campuses = [...new Set(classes.map((c) => c.campus || ""))].sort((a, b) => a.localeCompare(b));
  const near = (c) => c.group === target.group && statusOf(c) === "finished";
  const rank = (c) => (c.group === target.group ? 0 : 2) + (statusOf(c) === "finished" ? 0 : 1);
  const options = classes.filter((c) => c.id !== target.id && (campus === "*" || (c.campus || "") === campus))
    .sort((a, b) => rank(a) - rank(b) || String(b.startDate || "").localeCompare(String(a.startDate || "")) || a.code.localeCompare(b.code))
    .map((c) => ({ value: c.id, label: c.code, hint: STATUS[statusOf(c)], group: near(c) ? `${target.group}, đã xong` : "Lớp khác" }));
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div><span className="label">Cơ sở</span><Select label="Cơ sở" value={campus} onChange={(v) => { setCampus(v); onChange(""); }} options={[{ value: "*", label: "Tất cả cơ sở" }, ...campuses.map((c) => ({ value: c, label: c || "Chưa ghi cơ sở" }))]} /></div>
      <div><span className="label">Lớp nguồn</span><Select label="Lớp nguồn" searchable value={value} onChange={onChange} placeholder="Chọn lớp" options={options} /></div>
    </div>
  );
}

/**
 * Xem trước rồi chép học sinh từ lớp cũ sang lớp mới.
 * - Mở từ trang sửa lớp: có thể đổi lớp nguồn.
 * - review: mở sau khi đồng bộ, lần lượt từng lớp; bỏ chọn hết nghĩa là không thêm ai.
 */
export default function InheritModal({ target, sourceId = "", classes, drafts = [], review, kicker, onDone, onClose }) {
  const [source, setSource] = useState(sourceId || (classes.some((c) => c.id === target.previousId) ? target.previousId : ""));
  const [change, setChange] = useState(!source);
  const [data, setData] = useState(null); // { rows, startOrder }
  const [err, setErr] = useState("");
  const [picked, setPicked] = useState(() => new Set());
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const src = classes.find((c) => c.id === source);
  // Nguồn đúng là lớp trước theo Salary Tracker thì mới ghi nhớ các em không chọn.
  const official = useMemo(() => ancestorsOf(target, new Map(classes.map((c) => [c.id, c]))).some((c) => c.id === source), [target, classes, source]);

  const load = useCallback(async (isOn = () => true) => {
    setData(null); setErr(""); setQ("");
    if (!source) return;
    try {
      const [from, to] = await Promise.all([api.listStudents(source), api.listStudents(target.id)]);
      if (!isOn()) return;
      const rows = compareRosters(from, to, { skip: target.rosterSkip, drafts });
      setPicked(new Set(rows.filter((r) => r.status === "missing").map((r) => r.id)));
      setData({ rows, startOrder: maxOrder(to) });
    } catch (e) { if (isOn()) setErr(rosterError(e)); }
  }, [source, target.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let on = true; load(() => on); return () => { on = false; }; }, [load]);

  const rows = data?.rows || [];
  const free = rows.filter((r) => r.status !== "have");
  const shown = rows.filter((r) => !q || normalize(r.name).includes(normalize(q)));
  const toggle = (id) => setPicked((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const decideNone = review && official && free.length > 0 && !picked.size;

  const save = async () => {
    setSaving(true);
    try {
      const r = await api.inheritStudents({
        targetId: target.id, sourceId: source, official, startOrder: data.startOrder,
        students: free.filter((x) => picked.has(x.id)).map((x) => x.student), skip: free.filter((x) => !picked.has(x.id)).map((x) => x.id),
      });
      const n = r.added.length;
      toast.ok(n ? `Đã kế thừa ${n} học sinh từ ${src.code} sang ${target.code}${r.existed.length ? `, ${r.existed.length} em đã có sẵn` : ""}` : `Không thêm học sinh nào vào ${target.code}`);
      onDone(r);
    } catch (e) { toast.err(rosterError(e)); setSaving(false); }
  };

  return (
    <Modal open panel width="max-w-xl" dismissable={!saving} onClose={onClose} title="Kế thừa học sinh" kicker={kicker}
      actions={<>
        <button type="button" onClick={onClose} disabled={saving} className="btn btn-ghost flex-1 sm:flex-none">{review ? "Để sau" : "Huỷ"}</button>
        <button type="button" onClick={save} disabled={saving || !data || (!picked.size && !decideNone)} className="btn btn-primary flex-1 sm:ml-auto sm:flex-none">
          {saving ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : decideNone ? "Không thêm ai" : `Kế thừa ${picked.size} học sinh`}
        </button>
      </>}>
      <div className="flex items-center gap-3 text-ink">
        <div className="min-w-0"><p className="text-xs text-ink-soft">Lớp nguồn</p><p className="truncate font-mono text-lg font-semibold">{src?.code || "Chưa chọn"}</p></div>
        <ArrowRight size={18} className="shrink-0 text-ink-soft" />
        <div className="min-w-0"><p className="text-xs text-ink-soft">Lớp nhận</p><p className="truncate font-mono text-lg font-semibold">{target.code}</p></div>
        {!review && !change && <button type="button" onClick={() => setChange(true)} disabled={saving} className="ml-auto shrink-0 text-sm font-semibold text-accent hover:underline">Đổi lớp nguồn</button>}
      </div>
      {change && <div className="mt-4"><SourcePicker target={target} classes={classes} value={source} onChange={setSource} /></div>}

      {!source ? <p className="mt-6 text-center">Lớp này chưa có liên kết với khoá trước. Chọn lớp nguồn để xem danh sách học sinh.</p>
        : err ? (
          <div className="mt-6 text-center">
            <p className="font-semibold text-coral">{err}</p>
            <button type="button" onClick={() => load()} className="btn btn-ghost mt-3 !py-1.5 !text-sm">Thử lại</button>
          </div>
        ) : !data ? <p className="mt-6 flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin" /> Đang tải danh sách...</p>
        : !rows.length ? <p className="mt-6 text-center">Lớp {src.code} chưa có học sinh nào.</p> : (<>
          <dl className="mt-4 grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
            {[["Lớp nguồn", rows.length], ["Đã có", rows.length - free.length], ["Có thể thêm", free.length]].map(([k, v]) => (
              <div key={k}><dd className="font-mono text-xl font-semibold text-ink">{v}</dd><dt className="text-xs">{k}</dt></div>
            ))}
          </dl>
          {!free.length ? <p className="mt-4 font-semibold text-ink">{target.code} đã có đủ học sinh của {src.code}.</p> : (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" onClick={() => setPicked(new Set(free.map((r) => r.id)))} disabled={picked.size === free.length} className="font-semibold text-accent hover:underline disabled:text-ink-soft disabled:no-underline disabled:opacity-60">Chọn tất cả</button>
              <button type="button" onClick={() => setPicked(new Set())} disabled={!picked.size} className="font-semibold text-accent hover:underline disabled:text-ink-soft disabled:no-underline disabled:opacity-60">Bỏ chọn tất cả</button>
              {rows.length > 8 && <SearchInput size="sm" className="w-full sm:ml-auto sm:w-48" placeholder="Tìm tên" value={q} onChange={setQ} />}
            </div>
          )}
          <ul className="mt-2 divide-y divide-line">
            {shown.map((r) => (
              <li key={r.id} className="flex min-h-11 items-center gap-3 py-1">
                {r.status === "have"
                  ? <span className="min-w-0 flex-1 truncate pl-[30px]">{r.name}</span>
                  : <div className="min-w-0 flex-1 text-ink [&>button]:w-full [&>button]:gap-3 [&>button]:py-2 [&>button]:text-left"><Checkbox checked={picked.has(r.id)} onChange={() => !saving && toggle(r.id)} label={r.name} /></div>}
                {NOTE[r.status] && <span className={`shrink-0 text-xs ${r.status === "same" ? "font-semibold text-accent" : ""}`}>{NOTE[r.status]}</span>}
              </li>
            ))}
            {!shown.length && <li className="py-4 text-center">Không thấy tên phù hợp.</li>}
          </ul>
          {free.length > 0 && <p className="mt-3 text-xs">Chỉ chép tên và thứ tự. Điểm, bài nộp và link sản phẩm ở lại {src.code}.{official ? " Học sinh bỏ chọn sẽ không được đề xuất lại khi đồng bộ." : ""}</p>}
        </>)}
    </Modal>
  );
}
