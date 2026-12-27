import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { CalendarClock, DoorOpen, Play, RotateCcw, Users } from "lucide-react";
import { api } from "../../lib/store";
import { CLASS_CHECKPOINTS, checkpointOf } from "../../lib/constants";
import { isOpenNow, roomLive, windowOf } from "../../lib/assign";
import { isActive } from "../../lib/visibility";
import useWake from "../../hooks/useWake";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import { confirmBox } from "./ui";

const time = (t) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
const day = (t) => new Date(t).toLocaleDateString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit" });

// Các buổi kiểm tra hôm nay (theo lịch Salary Tracker) hoặc đang mở phòng chờ.
export function useRooms() {
  const { classes } = useAdmin();
  return useMemo(() => {
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const today = (t) => t && t >= d0.getTime() && t < d0.getTime() + 86400000;
    const out = [];
    classes.filter(isActive).forEach((c) => CLASS_CHECKPOINTS.forEach((cp) => {
      const a = c.assignments?.[cp.id];
      if (!a?.examId) return;
      const w = windowOf(c, cp.id);
      const start = w.startAt || a.openAt;
      if (isOpenNow(a) || today(a.openAt) || today(start)) out.push({ cls: c, cp, a, start });
    }));
    return out.sort((x, y) => (x.start || 0) - (y.start || 0));
  }, [classes]);
}

export function useUpcoming() {
  const { classes } = useAdmin();
  return useMemo(() => {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); const from = t0.getTime() + 86400000; const to = from + 7 * 86400000;
    const out = [];
    classes.filter(isActive).forEach((c) => CLASS_CHECKPOINTS.forEach((cp) => {
      const a = c.assignments?.[cp.id]; const start = windowOf(c, cp.id).startAt || a?.openAt;
      if (a?.examId && start && start >= from && start < to) out.push({ cls: c, cp, a, start });
    }));
    return out.sort((x, y) => x.start - y.start);
  }, [classes]);
}

function RoomCard({ cls, cp, a, start }) {
  const { exams, reload } = useAdmin();
  const [room, setRoom] = useState(null);
  const [lobby, setLobby] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => api.watchRoom(cls.id, cp.id, setRoom), [cls.id, cp.id]);
  useEffect(() => api.watchLobby(cls.id, cp.id, setLobby), [cls.id, cp.id]);
  const exam = exams.find((e) => e.id === a.examId);
  const dur = exam?.durationMin || a.info?.durationMin || 0;
  const live = roomLive(room);
  useWake([a.openAt, a.closeAt]);
  const open = isOpenNow(a);
  const ended = !open && a.closeAt && Date.now() >= a.closeAt;
  const end = live && dur ? room.startedAt + dur * 60000 : null;
  const over = end && Date.now() > end;
  const status = live ? (over ? { t: "Hết giờ", c: "bg-cream text-ink" } : { t: "Đang làm bài", c: "bg-mint text-white" }) : open ? { t: "Phòng chờ đang mở", c: "bg-sun text-ink" } : { t: ended ? "Đã qua giờ" : a.openAt ? `Mở lúc ${time(a.openAt)}` : "Chưa có lịch", c: "bg-cream text-ink-soft" };
  const names = [...lobby].sort((x, y) => (x.at || 0) - (y.at || 0));

  const begin = async () => {
    if (!(await confirmBox(`${names.length} học sinh đang chờ. Đề hiện ngay với học sinh trong phòng chờ${dur ? `, đồng hồ ${dur} phút chạy từ bây giờ` : ""}.`, { title: `Bắt đầu ${cp.label.toLowerCase()} · ${cls.code}?`, ok: "Bắt đầu", danger: false }))) return;
    setBusy(true);
    try { await api.startRoom(cls.id, cp.id, dur); toast.ok(`Đã bắt đầu ${cls.code}`); } catch (e) { toast.err(e.message); }
    setBusy(false);
  };
  const reset = async () => {
    if (!(await confirmBox("Học sinh chưa vào làm sẽ không mở được đề nữa và phòng chờ được làm trống. Bài đã nộp vẫn giữ nguyên.", { title: `Đóng đề và mở lại phòng chờ ${cls.code}?`, ok: "Đóng đề" }))) return;
    setBusy(true);
    try { await api.resetRoom(cls.id, cp.id); toast.ok("Đã đóng đề, phòng chờ làm trống"); } catch (e) { toast.err(e.message); }
    setBusy(false);
  };
  const openNow = async () => {
    if (!exam) return toast.err("Không tìm thấy đề trong ngân hàng đề");
    setBusy(true);
    try { await api.setAssignment(cls.id, cp.id, exam, true, a); await reload?.(); toast.ok("Đã mở phòng chờ"); } catch (e) { toast.err(e.message); }
    setBusy(false);
  };

  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="chunk flex flex-col overflow-hidden border-t-4" style={{ borderTopColor: cp.color }}>
      <div className="flex items-start gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-2xl font-extrabold">{cls.code}</h3>
            <span className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold text-white" style={{ background: cp.color }}>{cp.label}</span>
          </div>
          <p className="mt-1 truncate text-sm text-ink-soft">{exam?.title || a.info?.title || "Đề đã giao"}{dur ? ` · ${dur} phút` : ""}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-soft"><CalendarClock size={13} /> Giờ học {start ? `${time(start)} · ${day(start)}` : "chưa có"}{cls.campus ? ` · ${cls.campus}` : ""}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${status.c}`}>{status.t}</span>
      </div>

      <div className="flex-1 border-t border-line px-4 py-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold"><Users size={15} /> Phòng chờ · {names.length} học sinh
          {live && <span className="ml-auto font-normal text-ink-soft">Bắt đầu {time(room.startedAt)}{end ? ` · hết giờ ${time(end)}` : ""}</span>}</p>
        {names.length ? (
          <ul className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-auto">
            {names.map((x) => <motion.li key={x.key} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold"><span className="h-1.5 w-1.5 rounded-full bg-mint" />{x.name}</motion.li>)}
          </ul>
        ) : <p className="mt-1 text-sm text-ink-soft">{open || live ? "Chưa có học sinh nào vào phòng chờ." : ended ? "Phòng chờ đã đóng." : "Phòng chờ chưa mở."}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-cream/40 p-3">
        {live ? (
          <>
            <Link to="/admin/bai-nop" className="btn btn-ghost !px-3 !py-2 text-sm">Xem bài nộp</Link>
            <button onClick={reset} disabled={busy} className="btn btn-ghost ml-auto !px-3 !py-2 text-sm"><RotateCcw size={15} /> Đóng đề</button>
          </>
        ) : (
          <>
            {!open && <button onClick={openNow} disabled={busy} className="btn btn-ghost !px-3 !py-2 text-sm"><DoorOpen size={15} /> Mở phòng chờ ngay</button>}
            <button onClick={begin} disabled={busy} className="btn btn-primary ml-auto !px-4 !py-2"><Play size={15} /> Bắt đầu làm bài</button>
          </>
        )}
      </div>
    </motion.div>
  );
}

export default function RoomsAdmin() {
  const rooms = useRooms();
  const upcoming = useUpcoming();
  return (
    <div>
      <h1 className="font-display text-4xl font-extrabold">Phòng thi</h1>
      <p className="mt-1 text-sm text-ink-soft">Phòng chờ tự mở đúng giờ vào học (theo lịch Salary Tracker). Học sinh chọn tên, vào phòng chờ; bấm <b>Bắt đầu làm bài</b> thì đề mới hiện.</p>

      <h2 className="mt-7 font-display text-xl font-bold">Hôm nay</h2>
      {rooms.length ? (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          {rooms.map((r) => <RoomCard key={`${r.cls.id}-${r.cp.id}`} {...r} />)}
        </div>
      ) : <div className="chunk mt-3 p-8 text-center text-ink-soft">Hôm nay không có buổi kiểm tra nào.</div>}

      {upcoming.length > 0 && (
        <>
          <h2 className="mt-8 font-display text-xl font-bold">7 ngày tới</h2>
          <ul className="chunk mt-3 divide-y divide-line">
            {upcoming.map(({ cls, cp, a, start }) => (
              <li key={`${cls.id}-${cp.id}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="w-28 font-mono text-xs text-ink-soft">{day(start)} · {time(start)}</span>
                <b className="font-display text-base">{cls.code}</b>
                <span className="rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold text-white" style={{ background: checkpointOf(cp.id)?.color }}>{cp.label}</span>
                <span className="min-w-0 flex-1 truncate text-ink-soft">{a.info?.title || ""}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
