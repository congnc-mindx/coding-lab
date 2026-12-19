import { groupStyle, levelOf } from "../lib/constants";

export function LevelPill({ level, className = "" }) {
  const l = levelOf(level);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold ${className}`} style={{ background: l.soft }}>
      <span className="h-2 w-2 rounded-full" style={{ background: l.color }} /> {l.label}
    </span>
  );
}

export function GroupEmoji({ group, size = 44 }) {
  const g = groupStyle(group);
  return (
    <span className="grid shrink-0 place-items-center rounded-xl border-2 border-ink" style={{ width: size, height: size, background: g.color, fontSize: size * 0.5 }}>
      {g.emoji}
    </span>
  );
}
