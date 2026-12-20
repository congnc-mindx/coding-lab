import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowUpRight, Check, Lock } from "lucide-react";
import { CHECKPOINTS, groupStyle } from "../lib/constants";
import { estimateSession } from "../lib/progress";
import { GroupEmoji, LevelPill } from "./Badges";
import { rise } from "./Reveal";
import { isStarted, isVisible } from "../lib/visibility";

const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
export const scheduleText = (c) => [c.weekday != null && c.weekday !== "" ? WD[Number(c.weekday)] : "", c.startTime].filter(Boolean).join(" · ");

export default function ClassCard({ cls, preview }) {
  const p = estimateSession(cls);
  const g = groupStyle(cls.group);
  const pct = p.finished ? 100 : Math.round((Math.min(p.session, p.total) / p.total) * 100);
  const Wrapper = preview ? "div" : Link;
  return (
    <motion.div variants={rise}>
      <Wrapper to={`/lop/${cls.id}`} className="chunk group block p-4 transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-chunk-lg">
        <div className="flex items-start gap-3">
          <GroupEmoji group={cls.group} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 font-mono text-xl font-semibold leading-tight tracking-tight">{cls.code}{!isVisible(cls) && <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">{cls.hidden ? "ĐÃ ẨN" : !isStarted(cls) ? "CHƯA KG" : "ĐÃ XONG"}</span>}</div>
            <div className="mt-0.5 truncate text-sm text-ink-soft">{cls.group}{cls.campus ? ` · ${cls.campus}` : ""}</div>
          </div>
          <ArrowUpRight size={18} className="text-ink-soft transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
        </div>
        <div className="mt-4 flex items-center justify-between font-mono text-[11px] text-ink-soft">
          <LevelPill level={cls.level} />
          <span>{scheduleText(cls)}</span>
        </div>
        <div className="mt-3">
          <div className="h-1 overflow-hidden rounded-full bg-cream">
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: g.color }} />
          </div>
          <div className="mt-1.5 flex justify-between font-mono text-[11px] text-ink-soft">
            <span>{p.finished ? "đã xong khoá" : `buổi ~${p.session}/${p.total}`}</span>
            <span className="flex gap-2">
              {CHECKPOINTS.filter((c) => c.id !== "trial" || cls.assignments?.trial).map((cp) => {
                const a = cls.assignments?.[cp.id];
                const open = a?.examId && a.open;
                return (
                  <span key={cp.id} className={`flex items-center gap-0.5 ${open ? "font-semibold text-mint" : ""}`}>
                    {open ? <Check size={11} /> : <Lock size={10} />}{cp.label.replace("Buổi ", "B").replace("Trial", "T")}
                  </span>
                );
              })}
            </span>
          </div>
        </div>
      </Wrapper>
    </motion.div>
  );
}
