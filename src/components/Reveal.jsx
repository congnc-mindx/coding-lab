// Hiện nội dung ngay, không chờ cuộn tới (nhẹ và nhanh hơn).
export default function Reveal({ children, className = "", as = "div" }) {
  const T = as;
  return <T className={className}>{children}</T>;
}

export const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.025 } } };
export const rise = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: "easeOut" } },
};
