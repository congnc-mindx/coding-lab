import { Check } from "lucide-react";
import { sessionDatesOf } from "../lib/progress";
import { todayISO } from "../lib/schedule";
import { checkpointAt } from "../lib/timetable";
import Reveal from "./Reveal";

const short = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}`;

/** Lịch mọi buổi của lớp: buổi đã học, buổi tới, buổi kiểm tra. */
export default function SessionTimeline({ cls }) {
  const dates = sessionDatesOf(cls);
  if (!dates.length) return null;
  const today = todayISO();
  const next = dates.findIndex((d) => d >= today);
  return (
    <Reveal className="mt-4">
      <div className="rounded-xl border border-line bg-white p-4">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <b>Lịch các buổi</b>
          <span className="text-ink-soft">{next < 0 ? "Khoá học đã xong" : `${dates[next] === today ? "Hôm nay" : "Buổi tới"}: buổi ${next + 1}, ${new Date(`${dates[next]}T00:00:00`).toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit" })}${cls.startTime ? `, ${cls.startTime}` : ""}`}</span>
        </p>
        <ol className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-7">
          {dates.map((d, i) => {
            const cp = checkpointAt(i + 1); const done = d < today; const on = i === next;
            return (
              <li key={d} aria-current={on ? "date" : undefined} title={cp?.title}
                className={`rounded-lg border px-2 py-1.5 ${on ? "border-ink bg-ink text-white" : done ? "border-line bg-paper text-ink-soft" : "border-line"}`}>
                <span className="flex items-center gap-1 font-mono text-xs font-semibold">
                  B{String(i + 1).padStart(2, "0")}
                  {cp && <i className="h-2 w-2 rounded-full" style={{ background: cp.color }} />}
                  {done && <Check size={12} className="ml-auto text-mint" aria-label="đã học" />}
                </span>
                <span className="block font-mono text-[11px]">{short(d)}</span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2.5 text-xs text-ink-soft">Buổi có chấm màu là buổi kiểm tra hoặc thuyết trình.</p>
      </div>
    </Reveal>
  );
}
