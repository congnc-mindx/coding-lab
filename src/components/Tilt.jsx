import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

/**
 * Nghiêng 3D theo vị trí chuột (kèm vệt sáng nhẹ). Chỉ chạy với chuột, màn hình cảm ứng giữ nguyên.
 * max: độ nghiêng tối đa (độ).
 */
export default function Tilt({ children, className = "", max = 7, glare = true, as = "div", ...rest }) {
  const reduce = useReducedMotion();
  const x = useMotionValue(0.5); const y = useMotionValue(0.5);
  const sx = useSpring(x, { stiffness: 220, damping: 20 }); const sy = useSpring(y, { stiffness: 220, damping: 20 });
  const rotateY = useTransform(sx, [0, 1], [-max, max]);
  const rotateX = useTransform(sy, [0, 1], [max, -max]);
  const gx = useTransform(sx, (v) => `${v * 100}%`); const gy = useTransform(sy, (v) => `${v * 100}%`);
  const light = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, rgba(255,255,255,.22), transparent 45%)`;
  const M = motion[as] || motion.div;
  if (reduce) return <M className={className} {...rest}>{children}</M>;
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width); y.set((e.clientY - r.top) / r.height);
  };
  const leave = () => { x.set(0.5); y.set(0.5); };
  return (
    <div style={{ perspective: 900 }} className="h-full">
      <M onPointerMove={move} onPointerLeave={leave} style={{ rotateX, rotateY, transformStyle: "preserve-3d" }} className={`relative h-full ${className}`} {...rest}>
        {children}
        {glare && <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-soft-light" style={{ background: light }} />}
      </M>
    </div>
  );
}
