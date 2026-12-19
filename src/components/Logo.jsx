import { motion } from "motion/react";

export default function Logo({ size = 36 }) {
  return (
    <motion.svg whileHover={{ rotate: -8, scale: 1.06 }} width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#6C4CF1" stroke="#1E1B3A" strokeWidth="4" />
      <path d="M22 24l-8 8 8 8M42 24l8 8-8 8" fill="none" stroke="#FFC83D" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="4" fill="#2BD9A6" />
    </motion.svg>
  );
}
