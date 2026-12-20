/** Nhãn + ô nhập + gợi ý, dùng chung cho mọi biểu mẫu. */
export default function Field({ label, hint, error, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      {label && <span className="mb-1.5 block text-[13px] font-semibold text-ink-soft">{label}</span>}
      {children}
      {(error || hint) && <span className={`mt-1 block text-xs ${error ? "font-semibold text-coral" : "text-ink-soft"}`}>{error || hint}</span>}
    </label>
  );
}
