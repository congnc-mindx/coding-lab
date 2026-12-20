import { Search, X } from "lucide-react";

/** Ô tìm kiếm dùng chung (có nút xoá). */
export default function SearchInput({ value, onChange, placeholder = "Tìm…", size = "md", className = "", autoFocus }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={size === "sm" ? 14 : 16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus}
        className={`field !pl-9 ${value ? "!pr-8" : ""} ${size === "sm" ? "!py-2 text-sm" : ""}`} />
      {value && <button type="button" onClick={() => onChange("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-soft hover:bg-cream" aria-label="Xoá"><X size={14} /></button>}
    </div>
  );
}
