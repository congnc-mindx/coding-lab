import { useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpenCheck, Check, ChevronDown, Clock, Copy, Flag, X } from "lucide-react";
import Markdown from "./Markdown";
import Runner from "./CodeRunner";
import { Modal } from "./ui";
import { toast } from "./Toaster";
import { buildReport } from "../lib/report";
import { pointsOf } from "../lib/grading";
import { api } from "../lib/store";

const LETTERS = "ABCDEFGH";
const fmt = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/\.?0+$/, ""));
const blank = (v) => v === undefined || v === null || String(v).trim() === "";
const code = (s) => "```python\n" + String(s || "").replace(/\s+$/, "") + "\n```";

function Status({ got, max }) {
  if (got === null || got === undefined) return <span className="rounded-md bg-sun/25 px-2 py-0.5 font-mono text-xs font-semibold">chờ chấm</span>;
  const full = got >= max; const zero = !got;
  return <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${full ? "bg-mint/20 text-[#167a5c]" : zero ? "bg-coral/15 text-coral" : "bg-sun/25"}`}>{fmt(got)}/{fmt(max)}</span>;
}

// Phần đáp án & hướng dẫn giải của một câu, kèm nút khiếu nại.
function ReviewItem({ r, answer, complaint, onComplain, canRun }) {
  const { q } = r;
  const right = q.options?.findIndex((o) => o.correct);
  const expected = (q.tests || []).filter((t) => t.out.length || t.exact.length);
  return (
    <section className="chunk p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-lg font-bold">Câu {q.no}</span>
        <Status got={r.got} max={r.max} />
        <span className="ml-auto font-mono text-[11px] uppercase tracking-wide text-ink-soft">{r.skill}</span>
      </div>
      <div className="mt-2 text-[15px]"><Markdown>{q.prompt}</Markdown></div>
      <p className={`mt-2 text-sm font-medium ${r.got >= r.max ? "text-[#167a5c]" : "text-ink-soft"}`}>{r.note}</p>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="min-w-0 rounded-lg border border-line bg-paper p-3">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-ink-soft">Bài làm của em</p>
          {q.type === "choice"
            ? <p className="text-sm">{blank(answer) ? "Bỏ trống" : <><b>{LETTERS[answer]}.</b> <span className="[&_p]:inline"><Markdown>{q.options[answer]?.text || ""}</Markdown></span></>}</p>
            : blank(answer) ? <p className="text-sm text-ink-soft">Chưa làm</p>
            : q.type === "code" ? <div className="text-sm"><Markdown>{code(answer)}</Markdown>{canRun && <div className="mt-2"><Runner code={answer} label="Chạy code của em" /></div>}</div>
            : <p className="whitespace-pre-wrap text-sm">{answer}</p>}
        </div>
        <div className="min-w-0 rounded-lg border border-mint/40 bg-mint/5 p-3">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-[#167a5c]">Đáp án & hướng dẫn</p>
          {q.type === "choice" && <p className="text-sm"><b>{LETTERS[right]}.</b> <span className="[&_p]:inline"><Markdown>{q.options[right]?.text || ""}</Markdown></span></p>}
          {q.type === "code" && q.solution && <div className="text-sm"><Markdown>{code(q.solution)}</Markdown>{canRun && <div className="mt-2"><Runner code={q.solution} label="Chạy code mẫu" /></div>}</div>}
          {q.type !== "code" && q.solution && <div className={`text-sm ${q.type === "choice" ? "mt-2 text-ink-soft" : ""}`}><Markdown>{q.solution}</Markdown></div>}
          {q.type === "text" && !q.solution && expected.length > 0 && <p className="text-sm font-semibold">{expected[0].exact[0] || expected[0].out[0]}</p>}
          {q.type === "code" && expected.length > 0 && (
            <div className="mt-2 space-y-1 text-xs">
              <p className="font-semibold text-ink-soft">Kết quả mong đợi khi chạy thử</p>
              {expected.slice(0, 4).map((t, i) => (
                <p key={i} className="font-mono">{t.input.length ? `nhập ${t.input.join(", ")} → ` : ""}in ra {[...t.exact, ...t.out].join(" … ")}</p>
              ))}
            </div>
          )}
          {!q.solution && q.type !== "choice" && !expected.length && <p className="text-sm text-ink-soft">Giáo viên sẽ nhận xét câu này.</p>}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {complaint ? (
          <span className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${complaint.status === "accepted" ? "bg-mint/20 text-[#167a5c]" : complaint.status === "rejected" ? "bg-cream text-ink-soft" : "bg-sun/25"}`}>
            {complaint.status === "accepted" ? <Check size={13} /> : complaint.status === "rejected" ? <X size={13} /> : <Clock size={13} />}
            {complaint.status === "accepted" ? `Khiếu nại được chấp nhận${typeof complaint.score === "number" ? ` · ${fmt(complaint.score)}/${fmt(r.max)} điểm` : ""}` : complaint.status === "rejected" ? "Khiếu nại chưa được chấp nhận" : "Đã gửi khiếu nại, đang chờ giáo viên"}
            {complaint.reply ? ` · ${complaint.reply}` : ""}
          </span>
        ) : onComplain && !blank(answer) && r.got !== null && r.got !== undefined && r.got < r.max ? (
          <button type="button" onClick={() => onComplain(r)} className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-coral"><Flag size={13} /> Khiếu nại câu này</button>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Kết quả sau khi nộp: điểm, đánh giá theo nhóm năng lực, lời nhắn phụ huynh, đáp án & hướng dẫn giải, khiếu nại.
 * full: đề có đáp án; answers: bài làm; score: kết quả chấm; reviewAt: thời điểm được xem đáp án (bài lớp: hết buổi kiểm tra).
 */
export default function ResultView({ full, answers, score, levels, name, title, at, reviewAt, canRun, complaintCtx, storeKey, headline, note, actions }) {
  const report = useMemo(() => buildReport(full, answers, score, levels, { name, title }), [full, answers, score, levels, name, title]);
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState(null);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const cKey = `${storeKey}:complaints`;
  const [ids, setIds] = useState(() => { try { return JSON.parse(localStorage.getItem(cKey)) || {}; } catch { return {}; } });
  const [status, setStatus] = useState({});
  useEffect(() => {
    Object.entries(ids).forEach(([qid, id]) => api.getComplaint(id).then((c) => c && setStatus((s) => ({ ...s, [qid]: c }))));
  }, [ids]);
  const released = !reviewAt || Date.now() >= reviewAt;
  const pct = report.pct;

  const send = async () => {
    if (reason.trim().length < 5) return toast.err("Ghi rõ lý do khiếu nại nhé");
    setSending(true);
    try {
      const r = ask; const a = answers?.[r.q.id];
      const id = await api.addComplaint({ ...complaintCtx, qid: r.q.id, qno: r.q.no, name, reason: reason.trim().slice(0, 500), answer: String(a ?? "").slice(0, 3000), got: r.got ?? 0, max: r.max });
      const next = { ...ids, [r.q.id]: id }; setIds(next); localStorage.setItem(cKey, JSON.stringify(next));
      setStatus((s) => ({ ...s, [r.q.id]: { status: "open" } }));
      toast.ok("Đã gửi khiếu nại"); setAsk(null); setReason("");
    } catch { toast.err("Chưa gửi được, thử lại sau"); }
    setSending(false);
  };
  const copy = () => { navigator.clipboard?.writeText(report.parentNote).then(() => toast.ok("Đã chép nhận xét")); };

  return (
    <div className="space-y-4">
      <div className="chunk overflow-hidden">
        <div className="grid gap-6 p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
          <div className="text-center sm:text-left">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Điểm của bạn</p>
            <p className="mt-1 font-display text-6xl font-extrabold leading-none">{fmt(score.total)}<span className="text-2xl text-ink-soft">/{fmt(score.max)}</span></p>
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold">{headline || (pct >= 0.8 ? "Rất tốt!" : pct >= 0.5 ? "Làm tốt lắm!" : "Cố lên, bạn làm được mà!")}</h2>
            <p className="mt-1 text-ink-soft">{name} · {new Date(at).toLocaleString("vi-VN")}</p>
            {note && <p className="mt-2 font-medium">{note}</p>}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream"><div className="h-full rounded-full bg-mint" style={{ width: `${Math.round(pct * 100)}%` }} /></div>
          </div>
        </div>

        {/* Đánh giá theo nhóm năng lực */}
        <div className="border-t border-line p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline gap-3">
            <h3 className="font-display text-lg font-bold">Đánh giá</h3>
            <span className="rounded-md bg-ink px-2.5 py-0.5 text-sm font-semibold text-white">{report.level.name}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {report.groups.map((g) => (
              <div key={g.name}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{g.name}</span><span className="font-mono text-ink-soft">{g.pct === null ? "chờ chấm" : `${fmt(g.got)}/${fmt(g.max - g.pending)}`}</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream"><div className={`h-full rounded-full ${g.pct >= 0.7 ? "bg-mint" : g.pct >= 0.4 ? "bg-sun" : "bg-coral"}`} style={{ width: `${Math.round((g.pct || 0) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-lg bg-paper p-4">
            <div className="flex items-center gap-2"><p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">Nhận xét gửi phụ huynh</p><button type="button" onClick={copy} className="ml-auto flex items-center gap-1 text-xs font-semibold text-ink-soft hover:text-ink"><Copy size={13} /> Chép</button></div>
            <p className="mt-2 text-[15px] leading-relaxed">{report.parentNote}</p>
          </div>
        </div>

        {/* Từng câu */}
        <div className="border-t border-line">
          {report.per.map((r) => (
            <div key={r.q.id} className="flex items-start gap-3 border-b border-line px-6 py-2.5 last:border-0 sm:px-8">
              <span className="w-14 shrink-0 font-mono text-xs text-ink-soft">Câu {r.q.no}</span>
              <span className="min-w-0 flex-1 text-sm">{r.note}</span>
              <Status got={r.got} max={r.max} />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line p-5">
          {released
            ? <button onClick={() => setOpen(!open)} className="btn btn-primary"><BookOpenCheck size={16} /> {open ? "Ẩn đáp án" : "Xem đáp án & hướng dẫn giải"} <ChevronDown size={15} className={open ? "rotate-180" : ""} /></button>
            : <p className="flex items-center gap-1.5 text-sm text-ink-soft"><Clock size={15} /> Đáp án hiện sau khi kết thúc buổi kiểm tra ({new Date(reviewAt).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}).</p>}
          {actions}
        </div>
      </div>

      {open && released && (
        <div className="space-y-3">
          <p className="flex items-start gap-2 text-sm text-ink-soft"><AlertCircle size={16} className="mt-0.5 shrink-0" /> Đối chiếu bài làm với đáp án. Câu thực hành có thể chạy cả code của em và code mẫu để so sánh. Nếu thấy chấm chưa đúng, bấm “Khiếu nại câu này”.</p>
          {report.per.map((r) => <ReviewItem key={r.q.id} r={r} answer={answers?.[r.q.id]} complaint={status[r.q.id]} onComplain={complaintCtx ? setAsk : null} canRun={canRun} />)}
        </div>
      )}

      <Modal open={!!ask} onClose={() => setAsk(null)} kicker={ask ? `Câu ${ask.q.no} · ${fmt(ask.got || 0)}/${fmt(ask.max)} điểm` : ""} title="Khiếu nại chấm điểm" width="max-w-md"
        actions={<><button onClick={() => setAsk(null)} className="btn btn-ghost">Huỷ</button><button onClick={send} disabled={sending} className="btn btn-primary">{sending ? "Đang gửi..." : "Gửi khiếu nại"}</button></>}>
        <p className="text-sm text-ink-soft">Ghi rõ vì sao em nghĩ câu này đúng (ví dụ: code chạy đúng với dữ liệu nào). Giáo viên sẽ xem lại.</p>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={500} className="field mt-3" placeholder="Lý do khiếu nại…" />
      </Modal>
    </div>
  );
}
