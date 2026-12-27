import { useEffect, useState } from "react";

// Vẽ lại trang đúng lúc tới các mốc giờ (phòng chờ mở, đóng) để không phải tải lại trang.
export default function useWake(times) {
  const [tick, setTick] = useState(0);
  const key = times.filter(Boolean).join();
  useEffect(() => {
    const next = Math.min(...key.split(",").map(Number).filter((t) => t > Date.now()));
    if (!Number.isFinite(next)) return;
    // Hẹn tối đa 1 giờ rồi hẹn tiếp: setTimeout không nhận khoảng chờ quá dài.
    const id = setTimeout(() => setTick((n) => n + 1), Math.min(next - Date.now() + 250, 3600000));
    return () => clearTimeout(id);
  }, [key, tick]);
}
