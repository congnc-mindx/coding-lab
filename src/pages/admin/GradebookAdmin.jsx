import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, RotateCcw } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import Spinner from "../../components/Spinner";
import { PASS, buildGradebook, score1 } from "../../lib/gradebook";
import { rosterError } from "../../lib/inherit";
import { api } from "../../lib/store";
import { useAdmin } from "./AdminApp";
import ClassSelect, { sortClasses } from "./ClassSelect";

const tone = (v) => (v < PASS ? "font-semibold text-coral" : v >= 8 ? "font-semibold text-mint" : "");

function Status({ r }) {
  if (r.avg === null && !r.missing.length) return <span className="text-ink-soft">Chưa có bài</span>;
  return (
    <span className="flex flex-wrap gap-x-3">
      {r.avg !== null && <span className={r.avg < PASS ? "font-semibold text-coral" : "text-mint"}>{r.avg < PASS ? "Cần hỗ trợ" : "Đạt"}</span>}
      {r.missing.length > 0 && <span className="text-coral">Thiếu {r.missing.map((c) => c.label.toLowerCase()).join(", ")}</span>}
    </span>
  );
}

function Book({ cls }) {
  const nav = useNavigate();
  const { data, loading, error, reload } = useAsync(() => api.listStudents(cls.id).catch((e) => { throw new Error(rosterError(e)); }), [cls.id]);
  if (loading) return <div className="chunk mt-4 p-8"><Spinner /></div>;
  if (error) return <div className="chunk mt-4 p-8 text-center"><p className="text-sm">{error}</p><button type="button" onClick={reload} className="btn btn-ghost mt-3">Thử lại</button></div>;
  const { cols, rows, stats } = buildGradebook(cls, data || []);
  if (!rows.length) return (
    <div className="chunk mt-4 p-8 text-center"><p className="text-sm text-ink-soft">Lớp {cls.code} chưa có danh sách học sinh.</p>
      <button type="button" onClick={() => nav(`/admin/lop?edit=${encodeURIComponent(cls.id)}`)} className="btn btn-ghost mt-3">Thêm học sinh</button></div>
  );
  const low = rows.filter((r) => r.avg !== null && r.avg < PASS).length;
  const missing = rows.filter((r) => r.missing.length).length;
  const csv = () => {
    const table = [["STT", "Học sinh", ...cols.map((c) => c.label), "Trung bình", "Còn thiếu"], ...rows.map((r, i) => [i + 1, r.name, ...cols.map((c) => score1(r.scores[c.id])), score1(r.avg), r.missing.map((c) => c.label).join(", ")])];
    const text = "\uFEFF" + table.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.href = url; a.download = `so-diem-${cls.code}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section className="chunk mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3 text-sm">
        <b className="font-mono text-base">{cls.code}</b><span>{rows.length} học sinh</span>
        <span className={low ? "text-coral" : "text-ink-soft"}>{low} cần hỗ trợ</span>
        <span className={missing ? "text-coral" : "text-ink-soft"}>{missing} thiếu bài</span>
        <span className="ml-auto flex gap-2"><button type="button" onClick={reload} className="btn btn-ghost !px-3 !py-1.5" title="Tải lại" aria-label="Tải lại"><RotateCcw size={15} /></button><button type="button" onClick={csv} className="btn btn-ghost !px-3 !py-1.5 !text-sm"><Download size={15} /> Xuất CSV</button></span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="border-b border-line bg-paper text-xs text-ink-soft"><tr><th className="w-14 px-4 py-2.5">STT</th><th className="px-4 py-2.5">Học sinh</th>{cols.map((c) => <th key={c.id} className="px-4 py-2.5 text-right" style={{ color: c.color }}>{c.label}</th>)}<th className="px-4 py-2.5 text-right">Trung bình</th><th className="px-4 py-2.5">Tình trạng</th></tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id} className="border-t border-line first:border-0">
                <td className="px-4 py-2.5 font-mono text-ink-soft">{i + 1}</td><td className="px-4 py-2.5 font-semibold">{r.name}</td>
                {cols.map((c) => <td key={c.id} className={`px-4 py-2.5 text-right font-mono ${tone(r.scores[c.id])}`}>{score1(r.scores[c.id]) || <span className="text-ink-soft/50">—</span>}</td>)}
                <td className={`px-4 py-2.5 text-right font-mono font-bold ${tone(r.avg ?? 7)}`}>{score1(r.avg) || "—"}</td><td className="px-4 py-2.5"><Status r={r} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-line bg-paper text-xs"><tr><td /><td className="px-4 py-2.5 font-semibold">Trung bình lớp</td>{stats.map((s) => <td key={s.id} className="px-4 py-2.5 text-right font-mono"><b>{score1(s.avg) || "—"}</b><span className="block text-ink-soft">{s.done}/{rows.length} bài</span></td>)}<td /><td /></tr></tfoot>
        </table>
      </div>
    </section>
  );
}

export default function GradebookAdmin() {
  const { classes } = useAdmin();
  const [id, setId] = useState(() => sortClasses(classes)[0]?.id || "");
  const cls = classes.find((c) => c.id === id);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 max-sm:basis-full"><h1 className="font-display text-3xl font-extrabold">Sổ điểm</h1><p className="text-sm text-ink-soft">Điểm thang 10 của cả lớp qua các buổi kiểm tra. Trung bình chỉ tính bài đã có điểm; dưới {PASS} là cần hỗ trợ.</p></div>
        {cls && <div className="w-60"><ClassSelect classes={classes} value={id} onChange={setId} /></div>}
      </div>
      {cls ? <Book key={id} cls={cls} /> : <p className="chunk mt-4 p-8 text-center text-sm text-ink-soft">Chưa có lớp nào. Bấm Đồng bộ để lấy lớp.</p>}
    </div>
  );
}
