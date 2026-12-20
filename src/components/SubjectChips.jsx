import { GroupEmoji } from "./Badges";

// Hàng nút chọn môn: bấm là chuyển môn ngay. Điện thoại: vuốt ngang.
export default function SubjectChips({ value, onChange, options, all }) {
  const items = all ? [{ value: "all", label: all }, ...options.map((g) => ({ value: g, label: g }))] : options.map((g) => ({ value: g, label: g }));
  return (
    <div className="-mx-5 overflow-x-auto px-5 pb-1 scrollbar-none" role="tablist">
      <div className="flex w-max gap-2">
        {items.map((o) => {
          const on = o.value === value;
          return (
            <button key={o.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(o.value)}
              className={`flex shrink-0 items-center gap-2 rounded-xl border py-1.5 pl-1.5 pr-3.5 text-sm font-semibold transition ${on ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink/40"}`}>
              {o.value === "all" ? <span className="grid h-7 w-7 place-items-center rounded-lg bg-cream font-mono text-xs text-ink">∗</span> : <GroupEmoji group={o.value} size={28} />}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
