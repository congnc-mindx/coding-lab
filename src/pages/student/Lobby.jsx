import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, DoorOpen, Hourglass, LogOut } from "lucide-react";
import StudentPicker from "../../components/StudentPicker";
import { nameKey } from "../../lib/names";

export const fmtTime = (t) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

// Phòng chờ: học sinh chọn / ghi tên trước, chờ giáo viên bấm Bắt đầu ở trang quản trị.
export default function Lobby({ cls, meta, info, back, classId, baseCp, student, setStudent, waiting, lobby, live, onJoin, onLeave }) {
  const facts = [
    ["Thời gian", info.durationMin ? `${info.durationMin} phút` : "Theo hướng dẫn"],
    ["Trắc nghiệm", info.nChoice !== undefined ? `${info.nChoice} câu` : "—"],
    ["Thực hành / tự luận", info.nOther !== undefined ? `${info.nOther} câu` : "—"],
    ["Tổng điểm", info.total ? `${info.total} điểm` : "—"],
  ];
  const me = nameKey(student || "");
  const others = lobby.filter((x) => x.key !== me).sort((a, b) => (a.at || 0) - (b.at || 0));
  return (
    <div className="mx-auto max-w-5xl px-5 pt-6">
      <Link to={back} className="no-print inline-flex items-center gap-1.5 font-mono text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> lớp {cls.code.toLowerCase()}</Link>
      <p className="kicker mt-2">{meta.label} · {cls.code}{info.durationMin ? ` · ${info.durationMin} phút` : ""}</p>
      <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{info.title || `Bài kiểm tra ${meta.label.toLowerCase()}`}</h1>

      <div className="chunk mt-6 overflow-hidden">
        <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="border-line px-5 py-4 even:border-l sm:border-l sm:first:border-l-0 max-sm:[&:nth-child(n+3)]:border-t">
              <dt className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">{k}</dt>
              <dd className="mt-1 font-display text-lg font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="grid gap-8 p-6 md:grid-cols-2">
          <div>
            <h2 className="font-display text-lg font-bold">Cách làm bài</h2>
            <ul className="mt-3 space-y-2 text-[15px]">
              {["Chọn hoặc ghi tên rồi bấm Vào phòng chờ.", "Đề chỉ hiện khi giáo viên bấm Bắt đầu, không cần tải lại trang.", "Đồng hồ chạy từ lúc bắt đầu, cả lớp hết giờ cùng lúc.", <>Bài làm mở toàn màn hình: <b className="text-coral">mỗi lần rời trang đều được ghi lại.</b></>].map((t, i) => (
                <li key={i} className="flex gap-3"><span className="w-6 shrink-0 pt-0.5 font-mono text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span><span>{t}</span></li>
              ))}
            </ul>
          </div>
          <AnimatePresence mode="wait">
            {!waiting ? (
              <motion.div key="name" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h2 className="mb-3 font-display text-lg font-bold">Thông tin học sinh</h2>
                <StudentPicker classId={classId} cp={baseCp} save value={student} onChange={setStudent} />
                <motion.button whileTap={{ scale: 0.98 }} onClick={onJoin} disabled={!student} className="btn btn-sun mt-5 w-full py-3 text-base">
                  <DoorOpen size={17} /> Vào phòng chờ
                </motion.button>
                {!student && <p className="mt-2 text-center text-xs text-ink-soft">Ghi hoặc chọn tên trước.</p>}
              </motion.div>
            ) : (
              <motion.div key="wait" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl border border-line bg-cream/60 p-5">
                <div className="flex items-center gap-3">
                  <motion.span animate={{ rotate: [0, 180, 180, 360] }} transition={{ repeat: Infinity, duration: 2.4, times: [0, 0.4, 0.6, 1] }} className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white"><Hourglass size={20} /></motion.span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg font-bold">{live ? "Đang mở đề..." : "Đang chờ giáo viên bắt đầu"}</p>
                    <p className="truncate text-sm text-ink-soft">Học sinh: <b className="text-ink">{student}</b></p>
                  </div>
                </div>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-sm font-semibold">Trong phòng chờ · {others.length + 1} bạn</p>
                  <ul className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-auto">
                    <li className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">{student} (bạn)</li>
                    {others.map((x) => <motion.li key={x.key} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold">{x.name}</motion.li>)}
                  </ul>
                </div>
                <button onClick={onLeave} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"><LogOut size={14} /> Đổi tên</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
