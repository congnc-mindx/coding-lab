import { Link } from "react-router-dom";

export default function NotFound({ text = "Trang này không tồn tại hoặc đã đổi địa chỉ." }) {
  return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <p className="font-mono text-6xl font-semibold text-accent">404</p>
      <h1 className="mt-4 font-display text-3xl font-extrabold">Không tìm thấy trang</h1>
      <p className="mt-2 text-ink-soft">{text}</p>
      <Link to="/" className="btn btn-primary mt-6">Về trang chủ</Link>
    </div>
  );
}
