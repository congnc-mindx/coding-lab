import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowRight, BookOpen, FolderOpen, KeyRound, Rocket } from "lucide-react";
import { CLASS_CHECKPOINTS, SUBJECT_GROUPS, groupStyle } from "../../lib/constants";
import { GUIDE_PATH, SAMPLES_PATH } from "../../lib/presets";
import { track } from "../../lib/store";
import { isUrl } from "../../lib/text";
import Reveal from "../../components/Reveal";
import SlideExample from "../../components/SlideExamples";
import Tilt from "../../components/Tilt";

/* Tiêu đề mục: số thứ tự + nhãn nhỏ + tiêu đề lớn, phần mô tả xuống dòng trên điện thoại. */
export function SectionTitle({ n, kicker, title, desc, right }) {
  return (
    <Reveal className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-b border-line pb-4 sm:mb-8">
      <div className="min-w-0">
        <p className="kicker flex items-center gap-2"><span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />{n} — {kicker}</p>
        <h2 className="mt-2 font-display text-[1.9rem] font-extrabold leading-tight sm:text-4xl">{title}</h2>
        {desc && <p className="mt-2 max-w-2xl text-ink-soft">{desc}</p>}
      </div>
      {right}
    </Reveal>
  );
}

/* ============================ 1. Tài nguyên môn học ============================ */
const KINDS = [[BookOpen, "Sách"], [Rocket, "Mẫu"], [FolderOpen, "File"], [KeyRound, "Giải"]];

// "Màn hình" phía trên thẻ môn: lưới điểm, quả cầu sáng theo màu môn, chữ viết tắt lớn nổi 3D.
function SubjectScreen({ group }) {
  const g = groupStyle(group);
  return (
    <div className="relative h-24 overflow-hidden rounded-lg bg-[#101319] sm:h-28" style={{ transform: "translateZ(30px)" }}>
      <div className="absolute inset-0 opacity-60" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.14) 1px, transparent 1px)", backgroundSize: "14px 14px" }} />
      <motion.div aria-hidden className="absolute -right-6 -top-8 h-28 w-28 rounded-full blur-2xl" style={{ background: g.color }}
        animate={{ scale: [1, 1.15, 1], opacity: [0.55, 0.8, 0.55] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
      <span className="absolute bottom-2 left-3 font-mono text-4xl font-bold tracking-tight text-[#fff] sm:text-5xl" style={{ textShadow: `0 0 24px ${g.color}` }}>{g.mono}</span>
      <span className="absolute right-3 top-2.5 flex gap-1">{[0, 1, 2].map((i) => <i key={i} className="h-1.5 w-1.5 rounded-full bg-[#fff]/30" />)}</span>
    </div>
  );
}

function ResourceCard({ group, i }) {
  const g = groupStyle(group);
  return (
    <motion.div initial={{ opacity: 0, y: 24, rotateX: 18 }} whileInView={{ opacity: 1, y: 0, rotateX: 0 }} viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay: (i % 4) * 0.07, ease: [0.22, 1, 0.36, 1] }} style={{ transformPerspective: 900 }}>
      <Tilt max={9} className="rounded-xl">
        <div className="chunk group flex h-full flex-col gap-3 p-2.5 transition hover:shadow-chunk-lg sm:p-3" style={{ "--g": g.color }}>
          <Link to={`/tai-lieu?mon=${encodeURIComponent(group)}`} className="block" aria-label={`Tài nguyên môn ${group}`}><SubjectScreen group={group} /></Link>
          <Link to={`/tai-lieu?mon=${encodeURIComponent(group)}`} className="block px-1 pb-1">
            <span className="flex items-center gap-1.5">
              <h3 className="min-w-0 flex-1 truncate font-display text-base font-bold tracking-tight group-hover:text-accent sm:text-lg">{group}</h3>
              <ArrowRight size={15} className="shrink-0 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-accent" />
            </span>
            <span className="mt-2 flex flex-wrap gap-1">
              {KINDS.map(([Icon, t]) => <span key={t} className="flex items-center gap-1 whitespace-nowrap rounded-md bg-cream px-1.5 py-0.5 text-[11px] text-ink-soft"><Icon size={11} />{t}</span>)}
            </span>
          </Link>
        </div>
      </Tilt>
    </motion.div>
  );
}

export function ResourcesSection({ n }) {
  return (
    <section id="resources" className="mx-auto mt-16 max-w-6xl scroll-mt-24 px-5 sm:mt-20">
      <SectionTitle n={n} kicker="Tài nguyên môn học" title="Tài nguyên môn học"
        desc="Sách bài học, sản phẩm mẫu, hình ảnh và file làm bài của từng môn. Chọn môn để xem tài nguyên của cả 3 khoá Basic, Advanced và Intensive." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {SUBJECT_GROUPS.map((g, i) => <ResourceCard key={g} group={g} i={i} />)}
      </div>
    </section>
  );
}

/* ============================ 2. Lộ trình checkpoint ============================ */
const PHASES = [
  { from: 1, to: 4, t: "Làm quen", d: "Học kiến thức nền" },
  { from: 5, to: 5, t: "Checkpoint 1", d: "Kiểm tra đầu khoá", cp: "s5" },
  { from: 6, to: 8, t: "Học tiếp", d: "Thêm kiến thức mới" },
  { from: 9, to: 9, t: "Checkpoint 2", d: "Kiểm tra giữa khoá", cp: "s9" },
  { from: 10, to: 13, t: "Làm dự án", d: "Xây sản phẩm cuối khoá" },
  { from: 14, to: 14, t: "Checkpoint cuối", d: "Trình bày sản phẩm", cp: "s14" },
];

// Một ô buổi học trên đường ray 3D: sáng dần khi cuộn tới.
function Tile({ s, progress, color }) {
  const at = (s - 1) / 13;
  const lit = useTransform(progress, [Math.max(0, at - 0.06), at + 0.02], [0, 1]);
  const y = useTransform(lit, [0, 1], [10, 0]);
  const h = color ? 64 : 40;
  return (
    <motion.div style={{ y }} className="relative flex flex-1 flex-col items-center justify-end" title={`Buổi ${s}`}>
      <motion.div style={{ opacity: useTransform(lit, [0, 1], [0.35, 1]), height: h, background: color || "var(--color-cream)", boxShadow: color ? `0 0 0 1px ${color}, 0 10px 30px -6px ${color}` : "none" }}
        className="relative w-full rounded-md border border-line">
        {color && <span className="absolute inset-x-0 top-1.5 text-center font-mono text-[10px] font-bold text-[#fff]">CP</span>}
        <span className="absolute inset-x-0 -top-px h-1/3 rounded-t-md bg-[#fff]/25" />
      </motion.div>
      <span className="mt-2 font-mono text-[10px] text-ink-soft">{s}</span>
    </motion.div>
  );
}

export function JourneySection({ n }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });
  const color = Object.fromEntries(CLASS_CHECKPOINTS.map((c) => [c.id, c.color]));
  const cpOf = (s) => PHASES.find((x) => x.cp && x.from === s)?.cp;
  const width = useTransform(progress, [0, 1], ["0%", "100%"]);
  return (
    <section id="journey" ref={ref} className="mx-auto mt-20 max-w-6xl scroll-mt-24 px-5 sm:mt-24">
      <SectionTitle n={n} kicker="Một khoá học" title="Lộ trình checkpoint" desc="14 buổi, 3 mốc kiểm tra. Đề chỉ mở trong buổi kiểm tra." />
      {/* Máy tính, máy tính bảng: đường ray 14 buổi nghiêng 3D */}
      <div className="hidden md:block" style={{ perspective: 1100 }}>
        <div className="relative rounded-2xl border border-line bg-white p-6 pb-4 shadow-chunk-lg" style={{ transform: "rotateX(14deg)", transformOrigin: "bottom" }}>
          <div className="pointer-events-none absolute inset-0 rounded-2xl grid-bg opacity-70" />
          <div className="relative flex items-end gap-1.5">
            {Array.from({ length: 14 }, (_, i) => <Tile key={i} s={i + 1} progress={reduce ? scrollYProgress : progress} color={color[cpOf(i + 1)]} />)}
          </div>
          <div className="relative mt-3 h-1 overflow-hidden rounded-full bg-cream">
            <motion.div style={{ width: reduce ? "100%" : width }} className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#2F7DE1] via-[#7A4FE0] to-[#E0522B]" />
          </div>
        </div>
      </div>
      <ol className="mt-6 grid gap-3 md:mt-8 md:grid-cols-6">
        {PHASES.map((s, i) => {
          const c = s.cp ? color[s.cp] : null;
          return (
            <motion.li key={s.t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: i * 0.06 }}
              className={`relative flex items-center gap-3 rounded-xl border p-3 md:block md:p-4 ${c ? "border-transparent" : "border-line bg-white"}`}
              style={c ? { background: `linear-gradient(135deg, ${c}26, ${c}0d)`, boxShadow: `inset 0 0 0 1px ${c}66` } : undefined}>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg font-mono text-[11px] font-bold ${c ? "text-[#fff]" : "bg-cream text-ink-soft"}`} style={c ? { background: c, boxShadow: `0 6px 18px -6px ${c}` } : undefined}>
                B{s.from === s.to ? s.from : `${s.from}–${s.to}`}
              </span>
              <div className="min-w-0 md:mt-3">
                <h3 className="truncate font-display text-base font-bold" style={c ? { color: c } : undefined}>{s.t}</h3>
                <p className="truncate text-sm text-ink-soft">{s.d}</p>
              </div>
              {i < PHASES.length - 1 && <span className="absolute -bottom-3 left-8 h-3 w-px bg-line md:hidden" />}
            </motion.li>
          );
        })}
      </ol>
    </section>
  );
}

/* ============================ 3. Slides thuyết trình ============================ */
export function SlidesSection({ n, samplesUrl }) {
  const has = isUrl(samplesUrl);
  return (
    <section id="slides" className="mx-auto mt-20 max-w-6xl scroll-mt-24 px-5 sm:mt-24">
      <SectionTitle n={n} kicker="Buổi 14" title="Làm slides thuyết trình" desc="Slides làm ở nhà, ít nhất 8 trang. Xem hướng dẫn trước, rồi mở bài của các bạn khoá trước để lấy ý tưởng." />
      <div className={`grid gap-4 ${has ? "md:grid-cols-2" : ""}`}>
        <Link to={GUIDE_PATH} onClick={() => track("click_resource")} className="chunk group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-chunk-lg">
          <div className="grid grid-cols-3 gap-2 border-b border-line bg-cream p-3 sm:p-4">
            {["cover", "toc", "demo"].map((x) => <div key={x} className="overflow-hidden rounded-md border border-line"><SlideExample name={x} /></div>)}
          </div>
          <div className="flex flex-1 flex-col p-5">
            <h3 className="font-display text-xl font-bold group-hover:text-accent">Hướng dẫn làm slides</h3>
            <p className="mt-1.5 flex-1 text-ink-soft">Từng trang cần có gì, trang nào dễ thì làm trước, kèm ví dụ và danh sách tự kiểm tra.</p>
            <span className="mt-4 flex items-center gap-1.5 font-semibold text-accent">Xem hướng dẫn <ArrowRight size={16} className="transition group-hover:translate-x-0.5" /></span>
          </div>
        </Link>
        {has && (
          <Link to={SAMPLES_PATH} onClick={() => track("click_product")} className="chunk group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-chunk-lg">
            <div className="grid grid-cols-3 gap-2 border-b border-line bg-cream p-3 sm:p-4">
              {["me", "cute", "clean"].map((x) => <div key={x} className="overflow-hidden rounded-md border border-line"><SlideExample name={x} /></div>)}
            </div>
            <div className="flex flex-1 flex-col p-5">
              <h3 className="font-display text-xl font-bold group-hover:text-accent">Slides mẫu của học sinh</h3>
              <p className="mt-1.5 flex-1 text-ink-soft">Bài thuyết trình thật của các bạn khoá trước. Xem cách các bạn trình bày rồi làm theo cách của mình.</p>
              <span className="mt-4 flex items-center gap-1.5 font-semibold text-accent">Xem slides mẫu <ArrowRight size={16} className="transition group-hover:translate-x-0.5" /></span>
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}

/* ============================ 4. Học thử (dải gọn, cho bạn chưa có lớp) ============================ */
export const TRIAL_DESC = {
  Scratch: "Kéo thả khối lệnh, làm chú mèo chào, đi dạo và bắt chuột.",
  "Game Maker": "Tạo nhân vật, nhặt đồng xu, né thiên thạch trong game đầu tiên.",
  Python: "Trắc nghiệm kiến thức nền và viết vài dòng code Python đầu tiên.",
  JavaScript: "Tự tay dựng một trang web bằng HTML, CSS và xem kết quả ngay.",
  "Computer Science": "Tư duy thuật toán và lập trình giải bài toán nhỏ.",
  PRE: "Lắp ráp và lập trình robot cơ bản.",
  ARM: "Lắp ráp, điều khiển cánh tay robot bằng lệnh.",
};

export function TrialSection() {
  return (
    <section id="trial" className="mx-auto mt-20 max-w-6xl scroll-mt-24 px-5 sm:mt-24">
      <div className="chunk flex flex-wrap items-center gap-x-6 gap-y-4 p-5">
        <div className="min-w-0 flex-1 basis-72">
          <h2 className="font-display text-xl font-bold">Chưa có lớp? Làm bài học thử</h2>
          <p className="mt-1 text-ink-soft">Không cần mã lớp. Chọn môn và mức đề, làm xong có điểm ngay.</p>
        </div>
        <Link to="/hoc-thu" className="btn btn-ghost">Chọn bài học thử <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}
