import { motion } from "motion/react";
import { confirmDialog } from "../../components/ui/Modal";

// Trang quản trị dùng chung bộ component với trang học sinh (src/components/ui).
export { Drawer, Toggle, Field, Select } from "../../components/ui";
export { default as Seg } from "../../components/ui/Segmented";

export function Stat({ label, value, sub, icon: Icon, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }} className="chunk p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-ink-soft">{Icon && <Icon size={16} />}{label}</div>
      <div className="mt-3 font-mono text-4xl font-semibold leading-none tracking-tight">{value}</div>
      {sub && <div className="mt-1 text-xs text-ink-soft">{sub}</div>}
    </motion.div>
  );
}

export const confirmBox = (text, opts = {}) => confirmDialog({ title: opts.title || "Xác nhận", text, ok: opts.ok || "Đồng ý", danger: opts.danger ?? true });
