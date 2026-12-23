import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen, Clock, FolderOpen, Rocket } from "lucide-react";
import { CLASS_CHECKPOINTS, DIFFICULTIES, LEVELS, SUBJECT_GROUPS, groupStyle } from "../../lib/constants";
import { api } from "../../lib/store";
import Reveal from "../../components/Reveal";
import Spinner from "../../components/Spinner";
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
const KINDS = [[BookOpen, "Sách bài học"], [Rocket, "Sản phẩm mẫu"], [FolderOpen, "File, hình ảnh"]];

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
          <div className="px-1">
            <Link to={`/tai-lieu?mon=${encodeURIComponent(group)}`} className="flex items-center gap-1.5">
              <h3 className="min-w-0 flex-1 truncate font-display text-base font-bold tracking-tight group-hover:text-accent sm:text-lg">{group}</h3>
              <ArrowRight size={15} className="shrink-0 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-accent" />
            </Link>
            <div className="mt-1 hidden gap-2.5 text-[11px] text-ink-soft sm:flex">
              {KINDS.map(([Icon, t]) => <span key={t} className="flex items-center gap-1"><Icon size={12} />{t}</span>)}
            </div>
          </div>
          <div className="mt-auto grid grid-cols-3 gap-1">
            {LEVELS.map((l) => (
              <Link key={l.id} to={`/tai-lieu?mon=${encodeURIComponent(group)}&khoa=${l.id}`} title={`Khoá ${l.label}`}
                className="truncate rounded-md border border-line px-1 py-1.5 text-center text-[11px] font-semibold transition hover:-translate-y-0.5 hover:border-transparent hover:text-[#fff]"
                onMouseEnter={(e) => { e.currentTarget.style.background = l.hex; }} onMouseLeave={(e) => { e.currentTarget.style.background = ""; }}>
                <span className="sm:hidden">{l.short === "I" ? "Int" : l.short === "A" ? "Adv" : "Basic"}</span><span className="max-sm:hidden">{l.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </Tilt>
    </motion.div>
  );
}

export function ResourcesSection({ n }) {
  return (
    <section id="resources" className="mx-auto mt-16 max-w-6xl scroll-mt-24 px-5 sm:mt-20">
      <SectionTitle n={n} kicker="Tài nguyên môn học" title="Tài nguyên môn học"
        desc="Sách bài học, sản phẩm mẫu, hình ảnh và file làm bài của từng môn. Chọn môn rồi chọn khoá Basic, Advanced hoặc Intensive." />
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

/* ============================ 3. Học thử (thanh trượt) ============================ */
export const TRIAL_DESC = {
  Scratch: "Kéo thả khối lệnh, làm chú mèo chào, đi dạo và bắt chuột.",
  "Game Maker": "Tạo nhân vật, nhặt đồng xu, né thiên thạch trong game đầu tiên.",
  Python: "Trắc nghiệm kiến thức nền và viết vài dòng code Python đầu tiên.",
  JavaScript: "Tự tay dựng một trang web bằng HTML, CSS và xem kết quả ngay.",
  "Computer Science": "Tư duy thuật toán và lập trình giải bài toán nhỏ.",
  PRE: "Lắp ráp và lập trình robot cơ bản.",
  ARM: "Lắp ráp, điều khiển cánh tay robot bằng lệnh.",
};

function TrialSlide({ group, papers }) {
  const g = groupStyle(group);
  const mins = [...new Set(papers.map((p) => p.durationMin).filter(Boolean))].sort((a, b) => a - b);
  return (
    <div className="w-[82%] shrink-0 snap-start sm:w-[320px]">
      <Tilt max={6} className="rounded-xl">
        <div className="chunk relative flex h-full flex-col overflow-hidden p-5">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-25 blur-2xl" style={{ background: g.color }} />
          <div className="relative flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-lg font-mono text-sm font-bold text-[#fff]" style={{ background: g.color, boxShadow: `0 8px 20px -8px ${g.color}` }}>{g.mono}</span>
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold">{group}</h3>
              {mins.length > 0 && <p className="flex items-center gap-1 font-mono text-[11px] text-ink-soft"><Clock size={12} />{mins.length > 1 ? `${mins[0]}–${mins[mins.length - 1]}` : mins[0]} phút</p>}
            </div>
          </div>
          <p className="relative mt-3 line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-ink-soft">{TRIAL_DESC[group] || "Bài làm ngắn để thử sức trước khi vào khoá học."}</p>
          <div className="relative mt-4 grid grid-cols-3 gap-1.5">
            {DIFFICULTIES.map((d) => {
              const p = papers.find((x) => (x.difficulty || "medium") === d.id);
              return p ? (
                <Link key={d.id} to={`/hoc-thu/${p.examId}`} className="rounded-lg border py-2 text-center text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-md" style={{ background: `${d.color}2e`, borderColor: d.color }}>{d.label}</Link>
              ) : <span key={d.id} title="Chưa có đề mức này" className="cursor-not-allowed rounded-lg border border-dashed border-line py-2 text-center text-sm text-ink-soft/50">{d.label}</span>;
            })}
          </div>
        </div>
      </Tilt>
    </div>
  );
}

export function TrialSection({ n }) {
  const [papers, setPapers] = useState(null);
  const track = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => { let on = true; api.listTrialPapers().then((l) => on && setPapers(l)).catch(() => on && setPapers([])); return () => { on = false; }; }, []);
  const onScroll = () => { const el = track.current; if (!el) return; setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }); };
  useEffect(onScroll, [papers]);
  if (papers && !papers.length) return null;
  const groups = Object.entries((papers || []).reduce((m, p) => ((m[p.group] ||= []).push(p), m), {})).sort(([a], [b]) => a.localeCompare(b));
  const slide = (dir) => { const el = track.current; if (el) el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.85, 680), behavior: "smooth" }); };
  const arrows = (
    <div className="flex items-center gap-2">
      <Link to="/hoc-thu" className="mr-1 text-sm font-semibold text-ink-soft hover:text-accent">Xem tất cả</Link>
      <button type="button" onClick={() => slide(-1)} disabled={edge.start} aria-label="Trước" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white transition hover:border-ink disabled:opacity-35"><ArrowLeft size={17} /></button>
      <button type="button" onClick={() => slide(1)} disabled={edge.end} aria-label="Sau" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white transition hover:border-ink disabled:opacity-35"><ArrowRight size={17} /></button>
    </div>
  );
  return (
    <section id="trial" className="mt-20 scroll-mt-24 sm:mt-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionTitle n={n} kicker="Học thử" title="Làm bài học thử" desc="Không cần mã lớp. Chọn môn, chọn mức Dễ, Vừa hoặc Khó rồi làm bài, có điểm ngay." right={papers && groups.length > 1 ? arrows : null} />
      </div>
      {!papers ? <Spinner /> : (
        <div className="relative mx-auto max-w-6xl">
          <div ref={track} onScroll={onScroll} data-lenis-prevent
            className="scrollbar-none flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-4 pt-2 sm:gap-4">
            {groups.map(([g, list]) => <TrialSlide key={g} group={g} papers={list} />)}
            <Link to="/hoc-thu/danh-gia" className="chunk flex w-[60%] shrink-0 snap-start flex-col justify-between border-dashed p-5 transition hover:border-ink sm:w-[220px]">
              <span className="font-mono text-xs uppercase tracking-wider text-ink-soft">Sau khi làm</span>
              <span className="font-display text-lg font-bold leading-snug">Phiếu đánh giá trải nghiệm <ArrowRight size={16} className="inline" /></span>
            </Link>
          </div>
          {!edge.start && <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-paper to-transparent" />}
          {!edge.end && <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper to-transparent" />}
        </div>
      )}
    </section>
  );
}
