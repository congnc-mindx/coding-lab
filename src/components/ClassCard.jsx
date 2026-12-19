import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Clock, Lock, MapPin, Unlock } from "lucide-react";
import { CHECKPOINTS, groupStyle } from "../lib/constants";
import { estimateSession } from "../lib/progress";
import { GroupEmoji, LevelPill } from "./Badges";
import { rise } from "./Reveal";

const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export const scheduleText = (c) => [c.weekday != null && c.weekday !== "" ? WD[Number(c.weekday)] : "", c.startTime].filter(Boolean).join(" · ");

export default function ClassCard({ cls, preview }) {
  const p = estimateSession(cls);
  const g = groupStyle(cls.group);
  const pct = Math.round((Math.min(p.session, p.total) / p.total) * 100);
  const Wrapper = preview ? "div" : Link;
  return (
    <motion.div variants={rise} layout whileHover={{ y: -6, rotate: -0.6 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>
      <Wrapper to={`/lop/${cls.id}`} className="chunk group relative block overflow-hidden p-4 transition-shadow hover:shadow-chunk-lg">
        <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-25 transition-transform duration-500 group-hover:scale-150" style={{ background: g.color }} />
        <div className="relative flex items-start gap-3">
          <GroupEmoji group={cls.group} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-2xl font-extrabold leading-none tracking-tight">{cls.code}</div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-soft">
              <span className="font-semibold">{cls.group}</span>
              <LevelPill level={cls.level} />
            </div>
          </div>
          <ArrowRight className="mt-1 shrink-0 transition-transform group-hover:translate-x-1" size={20} />
        </div>
        <div className="relative mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
          {cls.campus && <span className="flex items-center gap-1"><MapPin size={13} />{cls.campus}</span>}
          {scheduleText(cls) && <span className="flex items-center gap-1"><Clock size={13} />{scheduleText(cls)}</span>}
        </div>
        <div className="relative mt-3">
          <div className="mb-1 flex justify-between text-[11px] font-semibold text-ink-soft">
            <span>{p.finished ? "Đã hoàn thành khoá" : p.started ? `Khoảng buổi ${p.session}/${p.total}` : "Sắp khai giảng"}</span>
            <span>{p.finished ? "🎓" : `${pct}%`}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full border-2 border-ink bg-cream">
            <motion.div className="h-full rounded-full" style={{ background: g.color }} initial={{ width: 0 }} whileInView={{ width: `${p.finished ? 100 : pct}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: "easeOut" }} />
          </div>
        </div>
        <div className="relative mt-3 flex gap-1.5">
          {CHECKPOINTS.filter((c) => c.id !== "trial" || cls.assignments?.trial).map((cp) => {
            const a = cls.assignments?.[cp.id];
            const open = a?.examId && a.open;
            return (
              <span key={cp.id} className={`flex items-center gap-1 rounded-lg border-2 px-1.5 py-0.5 text-[11px] font-bold ${open ? "border-ink bg-mint" : "border-ink/15 text-ink-soft"}`}>
                {open ? <Unlock size={11} /> : <Lock size={11} />} {cp.label.replace("Buổi ", "B")}
              </span>
            );
          })}
        </div>
      </Wrapper>
    </motion.div>
  );
}
