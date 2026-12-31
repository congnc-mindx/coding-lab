import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { listAttempts } from "../../lib/attempts";
import { levelOf } from "../../lib/constants";
import { Select } from "../../components/ui";
import { toast } from "../../components/Toaster";

// Phiếu đánh giá trải nghiệm coding: 20 tiêu chí × 0.25 điểm = 5 điểm.
const SECTIONS = [
  { t: "I. Tư duy máy tính, tư duy thuật toán", by: "score", items: ["Hiểu được các sản phẩm số được tạo ra bởi việc lập trình", "Trình bày được ý nghĩa, chức năng của các kiến thức vừa học", "Áp dụng được các kiến thức đã học vào sản phẩm", "Vận dụng được các kiến thức vừa học phát triển các chức năng cho sản phẩm"] },
  { t: "II. Tư duy sáng tạo", by: "create", items: ["Nghiêm túc làm theo sự hướng dẫn của giáo viên", "Có đề xuất ý tưởng mới để phát triển trò chơi", "Chủ động sáng tạo các tính năng mới trên dự án có sẵn", "Có ý tưởng xây dựng các dự án khác dựa trên kiến thức đã học"] },
  { t: "III. Kỹ năng giao tiếp, hợp tác", by: "talk", items: ["Có tương tác, trao đổi với giáo viên trong quá trình học", "Mạnh dạn trao đổi với giáo viên về những vấn đề đang gặp phải", "Chủ động đề xuất ý tưởng bản thân để xây dựng sản phẩm, giải quyết vấn đề", "Tự tin thuyết trình về các tính năng của sản phẩm đã thực hiện"] },
  { t: "IV. Kỹ năng giải quyết vấn đề", by: "score", items: ["Ý thức được các vấn đề phát sinh trong quá trình lập trình", "Chủ động tìm kiếm vấn đề đang gặp phải", "Đề xuất được giải pháp để giải quyết vấn đề gặp phải", "Thực hiện xử lý vấn đề đang gặp phải"] },
  { t: "V. Kỹ năng sử dụng máy tính", by: "pc", items: ["Thao tác tốt với chuột và bàn phím", "Gọi tên và trình bày được chức năng của ứng dụng lập trình", "Sử dụng tốt ứng dụng lập trình (Scratch, GameMaker, VSC)", "Thực hiện sử dụng Internet để phát triển ý tưởng, hoàn thiện dự án"] },
];
const LEVELS_TEXT = [
  { min: 4, name: "Mức xuất sắc", range: "4 – 5 điểm", d: "Học viên thể hiện sự tự chủ tuyệt đối trong quá trình học tập và ứng dụng công nghệ. Không chỉ nắm vững kiến thức, học viên còn có khả năng sáng tạo, phát triển sản phẩm độc đáo và mới mẻ. Học viên thể hiện tư duy logic và khả năng giao tiếp tự tin, biết cách hợp tác và thảo luận ý tưởng." },
  { min: 3.5, name: "Mức tiềm năng", range: "3,5 – 4 điểm", d: "Học viên có năng lực thẩm mỹ, sáng tạo tốt và khả năng ứng dụng công nghệ linh hoạt. Học viên nắm bắt kiến thức nhanh, khá tự tin trong giao tiếp và tương tác với giáo viên. Học viên thể hiện tiềm năng rõ rệt trong việc phát triển các kỹ năng công nghệ và sáng tạo." },
  { min: 2.5, name: "Mức trung bình", range: "2,5 – 3,5 điểm", d: "Học viên bắt đầu có ý thức khám phá và sử dụng công nghệ trong học tập và phát triển sản phẩm. Có thể thực hiện các nhiệm vụ cơ bản, tuy nhiên khả năng sáng tạo và giải quyết vấn đề còn hạn chế. Học viên cần được khuyến khích trong môi trường học tập kích thích sáng tạo." },
  { min: 1.5, name: "Mức cơ bản", range: "1,5 – 2,5 điểm", d: "Học viên mới bước đầu tiếp xúc với công nghệ và có kiến thức cơ bản về cách áp dụng vào việc tạo sản phẩm. Tư duy sáng tạo còn đơn giản và học viên cần sự hướng dẫn kỹ lưỡng, cần được động viên để phát triển sự tự tin." },
  { min: 0, name: "Mức hạn chế", range: "1 – 1,5 điểm", d: "Học viên chưa có nhiều kinh nghiệm trong việc ứng dụng công nghệ, còn thiếu tự tin và chủ động trong giao tiếp và thực hành. Học viên cần môi trường học tập phù hợp, lộ trình rõ ràng và người hướng dẫn để truyền cảm hứng." },
];
const levelFor = (t) => LEVELS_TEXT.find((l) => t >= l.min) || LEVELS_TEXT[LEVELS_TEXT.length - 1];
const ratio = (s) => { const g = (s?.max || 0) - (s?.summary?.pendingMax || 0); return g > 0 ? s.total / g : 0; };
const fmt = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

// Gợi ý chấm từ kết quả bài làm: tư duy và giải quyết vấn đề theo điểm, các mục khác mặc định khá, giáo viên chỉnh lại.
function suggest(p) {
  const k = (n) => Math.round(p * n);
  return SECTIONS.map((s) => s.items.map((_, i) => {
    if (s.by === "score") return i < k(4);
    if (s.by === "create") return i === 0 || i <= k(3);
    if (s.by === "talk") return i < 2 || p >= 0.6;
    return i < 3 || p >= 0.5;
  }));
}

function draftComment(a, total) {
  if (!a) return "";
  const s = a.score; const p = ratio(s);
  const parts = [];
  parts.push(`${a.name} hoàn thành bài kiểm tra ${a.group}${a.title ? ` (${a.title})` : ""} với ${fmt(s.total)}/${s.max} điểm.`);
  const c = s.summary?.choice; const pr = s.summary?.practice;
  const bits = [];
  if (c?.n) bits.push(`phần trắc nghiệm đúng ${c.right}/${c.n} câu`);
  if (pr?.n) bits.push(`phần thực hành đạt ${fmt(pr.got)}/${pr.max} điểm`);
  if (bits.length) parts.push(`Trong đó ${bits.join(", ")}.`);
  parts.push(p >= 0.8 ? "Em nắm kiến thức nhanh, làm bài cẩn thận và tự tin khi viết code." : p >= 0.5 ? "Em hiểu các kiến thức cơ bản, cần luyện thêm phần thực hành để viết code chắc tay hơn." : "Em đang ở bước làm quen, cần thêm thời gian thực hành cùng giáo viên để tự tin hơn.");
  parts.push(`Đánh giá chung: ${levelFor(total).name.toLowerCase()} (${fmt(total)}/5 điểm). Phù hợp bắt đầu khoá ${a.group} ${levelOf(a.level).label}.`);
  return parts.join(" ");
}

export default function EvaluationPage() {
  const { site } = useSite();
  const attempts = useMemo(listAttempts, []);
  const [pick, setPick] = useState(attempts[0] ? String(attempts[0].at) : "");
  const attempt = attempts.find((a) => String(a.at) === pick) || null;
  const init = (a) => {
    const marks = a ? suggest(ratio(a.score)) : SECTIONS.map((s) => s.items.map(() => false));
    const t = marks.flat().filter(Boolean).length * 0.25;
    return { name: a?.name || "", age: "", teacher: site.maker?.name || "", subject: a?.group || "", marks, comment: draftComment(a, t) };
  };
  const [f, setF] = useState(() => init(attempt));
  const [exporting, setExporting] = useState(false);
  const sheet = useRef(null);
  const topRef = useRef(null); const endRef = useRef(null);
  const [seen, setSeen] = useState({ top: true, end: false });
  useEffect(() => {
    const io = new IntersectionObserver((es) => setSeen((v) => { const n = { ...v }; es.forEach((e) => { n[e.target === topRef.current ? "top" : "end"] = e.isIntersecting; }); return n; }));
    if (topRef.current) io.observe(topRef.current); if (endRef.current) io.observe(endRef.current);
    return () => io.disconnect();
  }, []);
  const bar = !seen.top && !seen.end;
  const choose = (v) => { setPick(v); setF(init(attempts.find((a) => String(a.at) === v) || null)); };
  const picker = (
    <Select value={pick} onChange={choose} placeholder="Phiếu trống"
      options={[{ value: "", label: "Phiếu trống" }, ...attempts.map((a) => ({ value: String(a.at), label: `${a.name} · ${a.group}`, hint: `${fmt(a.score.total)}/${a.score.max} · ${new Date(a.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}` }))]} />
  );
  const total = f.marks.flat().filter(Boolean).length * 0.25;
  const lv = levelFor(total);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const toggle = (si, i) => setF((x) => ({ ...x, marks: x.marks.map((r, a) => (a === si ? r.map((v, b) => (b === i ? !v : v)) : r)) }));

  const download = async () => {
    setExporting(true);
    await new Promise((r) => setTimeout(r, 60));
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
      const el = sheet.current;
      const scale = 2;
      // Chỉ ngắt trang giữa các dòng, không cắt ngang chữ.
      const top = el.getBoundingClientRect().top;
      const cuts = [...el.querySelectorAll("tr, h3, p")].map((n) => Math.round((n.getBoundingClientRect().top - top) * scale));
      const canvas = await html2canvas(el, { scale, backgroundColor: "#ffffff" });
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const W = 210; const H = 297; const m = 12;
      const pageH = Math.floor(((H - 2 * m) * canvas.width) / (W - 2 * m));
      for (let y = 0, n = 0; y < canvas.height - 2; n++) {
        let end = Math.min(y + pageH, canvas.height);
        if (end < canvas.height) { const c = cuts.filter((v) => v > y + pageH * 0.5 && v <= end).pop(); if (c) end = c; }
        const part = document.createElement("canvas");
        part.width = canvas.width; part.height = end - y;
        part.getContext("2d").drawImage(canvas, 0, y, canvas.width, part.height, 0, 0, canvas.width, part.height);
        if (n) pdf.addPage();
        pdf.addImage(part.toDataURL("image/jpeg", 0.92), "JPEG", m, m, W - 2 * m, (part.height * (W - 2 * m)) / canvas.width);
        y = end;
      }
      pdf.save(`phieu-danh-gia-${(f.name || "hoc-vien").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").replace(/\s+/g, "-").toLowerCase()}.pdf`);
    } catch { toast.err("Chưa tạo được file PDF, thử lại nhé"); }
    setExporting(false);
  };

  const field = (label, k, ph) => (
    <div className="flex items-baseline gap-2 border-b border-dotted border-ink/30 py-1.5">
      <span className="shrink-0 font-semibold">{label}:</span>
      {exporting ? <span className="flex-1">{f[k]}</span> : <input value={f[k]} onChange={set(k)} placeholder={ph} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-soft/40" />}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl px-5 pt-8">
      <Link to="/hoc-thu" className="inline-flex items-center gap-1.5 font-mono text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> học thử</Link>
      <div className="mt-3 flex flex-wrap items-end gap-3 border-b border-line pb-5">
        <div className="flex-1">
          <p className="kicker">Sau buổi học thử</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold">Phiếu đánh giá trải nghiệm</h1>
          <p className="mt-1 text-sm text-ink-soft">Chọn ca làm bài để lấy điểm, chỉnh các tiêu chí rồi tải PDF ở cuối phiếu.</p>
        </div>
      </div>
      <div ref={topRef} className="mt-5 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">Ca làm bài</span>
        <div className="w-full max-w-md">{picker}</div>
      </div>

      <div ref={sheet} className={`mt-5 bg-white p-5 sm:p-10 ${exporting ? "" : "rounded-xl border border-line"}`} style={{ fontSize: 14, lineHeight: 1.6 }}>
        <h2 className="text-center font-display text-2xl font-extrabold tracking-tight">PHIẾU ĐÁNH GIÁ TRẢI NGHIỆM CODING</h2>
        <h3 className="mt-6 font-display text-base font-bold">A. THÔNG TIN HỌC VIÊN</h3>
        <div className="mt-2 grid gap-x-8 sm:grid-cols-2">
          {field("Họ và tên", "name", "Tên học viên")}
          {field("Tuổi", "age", "…")}
          {field("Giáo viên hướng dẫn", "teacher", "Tên giáo viên")}
          {field("Bộ môn trải nghiệm", "subject", "Scratch, Python…")}
        </div>
        {attempt && <p className="mt-2 text-xs text-ink-soft">Kết quả bài kiểm tra: {fmt(attempt.score.total)}/{attempt.score.max} điểm · {attempt.title}</p>}

        <h3 className="mt-6 font-display text-base font-bold">B. ĐÁNH GIÁ TƯ DUY, KỸ NĂNG</h3>
        <table className="mt-2 w-full border-collapse text-left">
          <thead><tr className="border-b-2 border-ink text-xs uppercase tracking-wide"><th className="py-2">Tiêu chí đánh giá</th><th className="w-24 py-2 text-center sm:w-28">Đánh giá</th><th className="hidden w-16 py-2 text-right sm:table-cell">Điểm</th></tr></thead>
          <tbody>
            {SECTIONS.map((s, si) => [
              <tr key={s.t}><td colSpan={3} className="pb-1 pt-4 font-bold">{s.t}</td></tr>,
              ...s.items.map((it, i) => {
                const ok = f.marks[si][i];
                return (
                  <tr key={it} className="border-b border-line">
                    <td className="py-2 pr-3">{it}</td>
                    <td className="py-2 text-center">
                      <button type="button" onClick={() => toggle(si, i)} className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${ok ? "bg-mint/20 text-[#167a5c]" : "bg-cream text-ink-soft"}`}>{ok ? "Đạt" : "Chưa đạt"}</button>
                    </td>
                    <td className="hidden py-2 text-right font-mono sm:table-cell">{ok ? "0,25" : "0"}</td>
                  </tr>
                );
              }),
            ])}
          </tbody>
        </table>

        <h3 className="mt-6 font-display text-base font-bold">C. TỔNG KẾT</h3>
        <p className="mt-2"><b>1. Điểm tổng kết:</b> <span className="text-lg font-bold">{fmt(total)}/5</span> — <b>{lv.name}</b> ({lv.range})</p>
        <p className="mt-1 text-ink-soft">{lv.d}</p>
        <p className="mt-4 font-bold">2. Nhận xét của giáo viên</p>
        {exporting
          ? <p className="mt-2 min-h-[120px] whitespace-pre-wrap border-b border-dotted border-ink/30 pb-2">{f.comment}</p>
          : <textarea value={f.comment} onChange={set("comment")} rows={6} className="mt-2 w-full rounded-lg border border-field-line bg-field p-3 outline-none focus:border-ink" placeholder="Nhận xét về học viên…" />}
        <p className="mt-6 text-right text-xs text-ink-soft">{new Date().toLocaleDateString("vi-VN")} · {site.brand}</p>
      </div>

      <div ref={endRef} className="mt-5 flex flex-wrap items-center justify-end gap-3">
        <span className="text-sm text-ink-soft">Kiểm tra lại các tiêu chí và nhận xét trước khi tải.</span>
        <button onClick={download} disabled={exporting} className="btn btn-primary w-full sm:w-auto">{exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Tải PDF</button>
      </div>

      {/* Thanh dưới màn hình: hiện khi đang lướt giữa phiếu, thu lại ở đầu và cuối trang */}
      <AnimatePresence>
        {bar && (
          <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 py-3 backdrop-blur" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            <div className="mx-auto flex max-w-4xl items-center gap-2">
              <div className="min-w-0 flex-1">{picker}</div>
              <button onClick={download} disabled={exporting} className="btn btn-primary shrink-0">{exporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}<span className="hidden sm:inline">Tải PDF</span></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
