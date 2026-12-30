import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { groupStyle } from "../../lib/constants";
import { todayISO } from "../../lib/schedule";
import { conflictsOf, hhmm, lessonsBetween } from "../../lib/timetable";
import { useAdmin } from "./AdminApp";

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return plus(d, -((d.getDay() + 6) % 7)); };
const dm = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
const editLink = (id) => `/admin/lop?edit=${encodeURIComponent(id)}`;

function Lesson({ x, clash }) {
  return (
    <Link to={editLink(x.cls.id)} className={`block rounded-lg border border-l-4 bg-white px-2.5 py-2 transition hover:border-ink ${clash ? "border-coral" : "border-line"}`} style={clash ? undefined : { borderLeftColor: groupStyle(x.cls.group).color }}>
      <span className="flex items-center gap-1.5 font-mono text-sm font-bold">{x.cls.code}{clash && <AlertTriangle size={13} className="text-coral" aria-label="trùng giờ" />}</span>
      <span className="block font-mono text-xs">{x.start === null ? "chưa có giờ" : `${hhmm(x.start)}–${hhmm(x.end)}`}</span>
      <span className="block truncate text-xs text-ink-soft">Buổi {x.n}/{x.total}{x.cls.campus ? ` · ${x.cls.campus}` : ""}</span>
      {x.cp && <span className="mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold text-white" style={{ background: x.cp.color }}>{x.cp.title}</span>}
    </Link>
  );
}

export default function CalendarAdmin() {
  const { classes } = useAdmin();
  const [week, setWeek] = useState(0);
  const start = plus(monday(), week * 7);
  const days = Array.from({ length: 7 }, (_, i) => plus(start, i));
  const from = iso(days[0]); const to = iso(days[6]); const today = todayISO();
  const lessons = useMemo(() => lessonsBetween(classes, from, to), [classes, from, to]);
  const clash = useMemo(() => new Set(conflictsOf(lessons).flat().map((x) => x.key)), [lessons]);
  // Cảnh báo sớm cho 4 tuần tới, không phụ thuộc tuần đang xem.
  const ahead = useMemo(() => {
    const m = new Map();
    conflictsOf(lessonsBetween(classes, today, iso(plus(new Date(), 28)))).forEach(([a, b]) => {
      const k = [a.cls.id, b.cls.id].sort().join("|");
      if (m.has(k)) m.get(k).dates.push(a.date); else m.set(k, { k, a, b, dates: [a.date] });
    });
    return [...m.values()];
  }, [classes, today]);
  const noDate = classes.filter((c) => !c.sessionDates?.length && !c.startDate);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 max-sm:basis-full"><h1 className="font-display text-3xl font-extrabold">Lịch dạy</h1><p className="text-sm text-ink-soft">Lấy từ lịch buổi học của Salary Tracker, đã tính ngày nghỉ. Bấm vào lớp để sửa.</p></div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setWeek(week - 1)} className="btn btn-ghost !px-3 !py-2" aria-label="Tuần trước"><ChevronLeft size={16} /></button>
          <button type="button" onClick={() => setWeek(0)} disabled={!week} className="btn btn-ghost !px-3 !py-2 text-sm">Tuần này</button>
          <button type="button" onClick={() => setWeek(week + 1)} className="btn btn-ghost !px-3 !py-2" aria-label="Tuần sau"><ChevronRight size={16} /></button>
        </div>
      </div>

      {ahead.length > 0 && (
        <section className="mt-4 rounded-xl border border-coral bg-white p-4">
          <p className="flex items-center gap-2 font-semibold text-coral"><AlertTriangle size={16} /> {ahead.length} cặp lớp trùng giờ trong 4 tuần tới</p>
          <ul className="mt-2 space-y-1 text-sm">
            {ahead.map(({ k, a, b, dates }) => <li key={k}><b>{a.cls.code}</b> {hhmm(a.start)}–{hhmm(a.end)} và <b>{b.cls.code}</b> {hhmm(b.start)}–{hhmm(b.end)} <span className="text-ink-soft">· ngày {dates.map((d) => dm(new Date(`${d}T00:00:00`))).join(", ")}</span></li>)}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">Lớp không có giờ kết thúc được tính 120 phút.</p>
        </section>
      )}

      <p className="mt-5 text-sm font-semibold">{dm(days[0])} – {dm(days[6])} <span className="font-normal text-ink-soft">· {lessons.length} buổi dạy</span></p>
      <div className="mt-2 grid gap-2 md:grid-cols-4 xl:grid-cols-7">
        {days.map((d) => {
          const key = iso(d); const list = lessons.filter((x) => x.date === key);
          return (
            <section key={key} className={`rounded-xl border p-2 ${key === today ? "border-ink bg-white" : "border-line"} ${list.length ? "" : "max-md:hidden"}`}>
              <h2 className="flex items-baseline justify-between px-1 pb-2 text-sm font-bold">{d.toLocaleDateString("vi-VN", { weekday: "long" })}<span className={`font-mono text-xs ${key === today ? "text-accent" : "text-ink-soft"}`}>{dm(d)}</span></h2>
              <div className="space-y-2">{list.length ? list.map((x) => <Lesson key={x.key} x={x} clash={clash.has(x.key)} />) : <p className="px-1 pb-2 text-xs text-ink-soft">Không có lớp</p>}</div>
            </section>
          );
        })}
      </div>
      {!lessons.length && <p className="mt-3 text-sm text-ink-soft">Tuần này không có buổi dạy.</p>}
      {noDate.length > 0 && <p className="mt-4 text-sm text-ink-soft">Chưa có lịch: {noDate.map((c) => c.code).join(", ")}</p>}
    </div>
  );
}
