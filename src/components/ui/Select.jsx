import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";
import { normalize } from "../../lib/text";

/**
 * Dropdown dùng chung cho toàn bộ web.
 * options: [{ value, label, hint?, disabled?, group? }] hoặc mảng chuỗi.
 * - Tự có ô tìm kiếm khi nhiều hơn 8 lựa chọn (hoặc searchable).
 * - Bàn phím: ↑ ↓ Enter Esc, gõ để tìm.
 * - Danh sách nổi bằng portal nên không bị cắt trong khung cuộn / ngăn kéo.
 * tone: "light" (mặc định) | "dark" (trên nền tối).
 */
// Nhãn màu đứng trước tên lựa chọn, ví dụ mức độ khó của đề: tag = { label, color }.
function Tag({ t }) {
  return <span className="inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none text-ink" style={{ background: t.color }}>{t.label}</span>;
}

export default function Select({ value, onChange, options, placeholder = "Chọn…", size = "md", tone = "light", searchable, disabled, className = "", mono, label, renderValue }) {
  const opts = useMemo(() => options.map((o) => (typeof o === "object" ? o : { value: o, label: o })), [options]);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState(null);
  const btn = useRef(null);
  const list = useRef(null);
  const id = useId();
  const canSearch = searchable ?? opts.length > 8;
  const current = opts.find((o) => o.value === value);
  const shown = opts.filter((o) => !q || normalize(`${o.label} ${o.hint || ""}`).includes(normalize(q)));

  const place = () => {
    const r = btn.current?.getBoundingClientRect(); if (!r) return;
    const below = window.innerHeight - r.bottom; const h = Math.min(320, shown.length * 40 + (canSearch ? 52 : 8));
    const up = below < h + 12 && r.top > below;
    const width = Math.min(Math.max(r.width, 200), window.innerWidth - 16);
    setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), width, top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined });
  };
  useLayoutEffect(() => { if (open) place(); }, [open, q]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!btn.current?.contains(e.target) && !list.current?.contains(e.target)) setOpen(false); };
    const re = () => place();
    document.addEventListener("mousedown", close);
    window.addEventListener("resize", re); window.addEventListener("scroll", re, true);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("resize", re); window.removeEventListener("scroll", re, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { setQ(""); setActive(Math.max(0, opts.findIndex((o) => o.value === value))); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { list.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active, open]);

  const pick = (o) => { if (o.disabled) return; onChange(o.value); setOpen(false); btn.current?.focus(); };
  const onKey = (e) => {
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); setOpen(true); return; }
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); btn.current?.focus(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(shown.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); shown[active] && pick(shown[active]); }
  };

  const sz = size === "sm" ? "h-9 px-2.5 text-sm" : "h-11 px-3 text-[15px]";
  const skin = tone === "dark" ? "border-white/20 bg-ink text-white hover:border-white/50" : "border-field-line bg-field text-ink hover:border-ink-soft";
  return (
    <>
      <button ref={btn} type="button" disabled={disabled} onClick={() => setOpen((o) => !o)} onKeyDown={onKey} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={label}
        className={`inline-flex w-full min-w-0 items-center gap-2 rounded-lg border text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${sz} ${skin} ${open ? (tone === "dark" ? "border-white" : "border-ink ring-4 ring-ink/5") : ""} ${className}`}>
        {current?.tag && <Tag t={current.tag} />}
        <span className={`min-w-0 flex-1 truncate ${mono ? "font-mono font-semibold" : "font-medium"} ${current ? "" : "opacity-55"}`}>{current ? (renderValue ? renderValue(current) : current.label) : placeholder}</span>
        <ChevronDown size={16} className={`shrink-0 opacity-60 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && pos && createPortal(
        <div ref={list} id={id} role="listbox" onKeyDown={onKey}
          className="fixed z-[200] overflow-hidden rounded-xl border border-line bg-white text-ink shadow-chunk-lg" style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}>
          {canSearch && (
            <div className="relative border-b border-line p-2">
              <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft" />
              <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} placeholder="Tìm…" className="h-8 w-full rounded-md bg-paper pl-7 pr-2 text-sm outline-none" />
            </div>
          )}
          <div className="max-h-[264px] overflow-y-auto p-1 scrollbar-thin" data-lenis-prevent>
            {shown.map((o, i) => (
              <div key={String(o.value)} data-i={i}>
                {o.group && o.group !== shown[i - 1]?.group && <div className="px-2.5 pb-1 pt-2 font-mono text-[10px] uppercase tracking-wide text-ink-soft">{o.group}</div>}
                <button type="button" role="option" aria-selected={o.value === value} disabled={o.disabled} onMouseEnter={() => setActive(i)} onClick={() => pick(o)}
                  className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition disabled:opacity-40 ${i === active ? "bg-paper" : ""} ${o.value === value ? "font-semibold" : ""}`}>
                  {o.tag && <Tag t={o.tag} />}
                  <span className={`min-w-0 flex-1 truncate ${mono ? "font-mono" : ""}`}>{o.label}</span>
                  {o.hint && <span className="shrink-0 font-mono text-[11px] text-ink-soft">{o.hint}</span>}
                  {o.value === value && <Check size={14} className="shrink-0 text-accent" />}
                </button>
              </div>
            ))}
            {!shown.length && <p className="px-3 py-3 text-sm text-ink-soft">Không có lựa chọn phù hợp.</p>}
          </div>
        </div>, document.body)}
    </>
  );
}
