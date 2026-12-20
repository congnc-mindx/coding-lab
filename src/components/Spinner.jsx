export default function Spinner({ label = "Đang tải..." }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 font-mono text-sm text-ink-soft">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
      {label}
    </div>
  );
}
