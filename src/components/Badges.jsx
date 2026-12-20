import { groupStyle, levelOf } from "../lib/constants";

export function LevelPill({ level, className = "" }) {
  const l = levelOf(level);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-ink-soft ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: l.hex }} /> {l.label}
    </span>
  );
}

// Khối chữ viết tắt môn học (thay cho emoji).
export function GroupEmoji({ group, size = 40 }) {
  const g = groupStyle(group);
  return (
    <span className="grid shrink-0 place-items-center rounded-lg font-mono font-semibold"
      style={{ width: size, height: size, background: `${g.color}1A`, color: g.color, fontSize: size * 0.36, boxShadow: `inset 0 0 0 1px ${g.color}33` }}>
      {g.mono}
    </span>
  );
}
