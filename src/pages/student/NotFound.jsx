import { Link } from "react-router-dom";
import { motion } from "motion/react";

export default function NotFound({ text = "Trang này không tồn tại hoặc đã đổi địa chỉ." }) {
  return (
    <div className="mx-auto grid max-w-lg place-items-center px-5 py-24 text-center">
      <motion.div animate={{ rotate: [0, -8, 8, 0], y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.4 }} className="text-7xl">🛸</motion.div>
      <h1 className="mt-4 font-display text-4xl font-extrabold">Ối, lạc đường rồi!</h1>
      <p className="mt-2 text-ink-soft">{text}</p>
      <Link to="/" className="btn btn-primary mt-6">Về trang chủ</Link>
    </div>
  );
}
