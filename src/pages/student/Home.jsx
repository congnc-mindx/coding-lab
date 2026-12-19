import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChevronDown, ExternalLink, Flag, Megaphone, PlayCircle, Search, Sparkles, Trophy, X } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { getRecent } from "../../hooks/usePrefs";
import { LEVELS, SUBJECT_GROUPS, groupStyle, levelOf, RESOURCE_KINDS } from "../../lib/constants";
import { estimateSession } from "../../lib/progress";
import { track } from "../../lib/store";
import { normalize } from "../../lib/text";
import ClassCard from "../../components/ClassCard";
import Reveal, { stagger } from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { GroupEmoji } from "../../components/Badges";

/* ------------------------------- Hero ------------------------------- */
function CodeWindow() {
  const lines = [
    ["print(", "\"Xin chào lớp mình!\"", ")"],
    ["diem = ", "10", ""],
    ["if diem >= 8:", "", ""],
    ["    print(", "\"Giỏi quá! 🎉\"", ")"],
  ];
  return (
    <div className="chunk overflow-hidden bg-ink text-left text-white shadow-chunk-lg">
      <div className="flex items-center gap-1.5 border-b-2 border-white/10 px-3 py-2">
        <span className="h-3 w-3 rounded-full bg-coral" /><span className="h-3 w-3 rounded-full bg-sun" /><span className="h-3 w-3 rounded-full bg-mint" />
        <span className="ml-2 font-mono text-xs text-white/50">bai_tap.py</span>
      </div>
      <div className="space-y-1 p-4 font-mono text-[13px] sm:text-sm">
        {lines.map((l, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.35 }}>
            <span className="mr-3 text-white/30">{i + 1}</span>
            <span className="text-sky">{l[0]}</span><span className="text-sun">{l[1]}</span><span className="text-sky">{l[2]}</span>
          </motion.div>
        ))}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }} className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-mint">
          ▶ Xin chào lớp mình!<br />▶ Giỏi quá! 🎉
        </motion.div>
      </div>
    </div>
  );
}

function Playground() {
  const ref = useRef(null);
  const shapes = [
    { c: "bg-sun", s: "h-16 w-16 rounded-2xl", x: "8%", y: "6%", r: 12, t: "{ }" },
    { c: "bg-mint", s: "h-14 w-14 rounded-full", x: "78%", y: "2%", r: 0, t: "if" },
    { c: "bg-pink", s: "h-12 w-20 rounded-full", x: "84%", y: "70%", r: -10, t: "for" },
    { c: "bg-sky", s: "h-14 w-14 rounded-xl", x: "2%", y: "78%", r: -14, t: "</>" },
  ];
  return (
    <div ref={ref} className="relative mx-auto aspect-[5/4] w-full max-w-md">
      <motion.div className="absolute inset-[12%]" initial={{ scale: 0.9, opacity: 0, rotate: -3 }} animate={{ scale: 1, opacity: 1, rotate: -2 }} transition={{ type: "spring", delay: 0.2 }}>
        <CodeWindow />
      </motion.div>
      {shapes.map((s, i) => (
        <motion.div key={i} drag dragConstraints={ref} dragElastic={0.35} whileDrag={{ scale: 1.15, rotate: 0, cursor: "grabbing" }} whileHover={{ scale: 1.08 }}
          className={`absolute grid cursor-grab place-items-center border-2 border-ink font-display text-lg font-extrabold shadow-chunk-sm ${s.c} ${s.s}`}
          style={{ left: s.x, top: s.y, rotate: s.r }}
          animate={{ y: [0, -10, 0] }} transition={{ y: { repeat: Infinity, duration: 3 + i * 0.6, ease: "easeInOut" } }}>
          {s.t}
        </motion.div>
      ))}
      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8 }} className="absolute -bottom-2 left-1/2 -translate-x-1/2 rotate-[-2deg] whitespace-nowrap rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-bold shadow-chunk-sm">
        👆 Kéo thử mấy khối này nè!
      </motion.span>
    </div>
  );
}

function SearchBox({ classes, preview }) {
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const nav = useNavigate();
  const results = useMemo(() => {
    const k = normalize(q).replace(/\s+/g, "");
    if (!k) return [];
    return classes.filter((c) => normalize(c.code).replace(/[\s-]/g, "").includes(k.replace(/-/g, ""))).slice(0, 6);
  }, [q, classes]);
  const open = (c) => { if (preview) return; track("search", c.id); nav(`/lop/${c.id}`); };
  const recent = preview ? [] : getRecent().filter((r) => classes.some((c) => c.id === r.id));
  return (
    <div className="relative w-full max-w-xl">
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) open(results[0]); }}
        className={`chunk flex items-center gap-2 p-2 pl-4 transition ${focus ? "shadow-chunk-lg ring-4 ring-violet/20" : ""}`}>
        <Search className="shrink-0 text-violet" size={22} />
        <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder="Nhập mã lớp, ví dụ PTB17" aria-label="Mã lớp"
          className="min-w-0 flex-1 bg-transparent py-2 font-display text-xl font-semibold uppercase outline-none placeholder:normal-case placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:text-ink-soft/70" />
        {q && <button type="button" onClick={() => setQ("")} className="rounded-lg p-1 text-ink-soft hover:bg-cream" aria-label="Xoá"><X size={18} /></button>}
        <button className="btn btn-primary !px-4">Vào lớp <ArrowRight size={18} /></button>
      </form>
      <AnimatePresence>
        {focus && q && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="chunk absolute inset-x-0 top-[calc(100%+10px)] z-20 overflow-hidden p-1.5">
            {results.length ? results.map((c) => (
              <button key={c.id} onMouseDown={() => open(c)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-violet-soft">
                <GroupEmoji group={c.group} size={34} />
                <span className="font-display text-lg font-bold">{c.code}</span>
                <span className="text-sm text-ink-soft">{c.group} · {levelOf(c.level).label}</span>
                <ArrowRight size={16} className="ml-auto" />
              </button>
            )) : <div className="px-3 py-3 text-sm text-ink-soft">Chưa thấy lớp “{q.toUpperCase()}”. Kiểm tra lại mã lớp nhé!</div>}
          </motion.div>
        )}
      </AnimatePresence>
      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-soft">Lớp vừa xem:</span>
          {recent.map((r) => (
            <button key={r.id} onClick={() => nav(`/lop/${r.id}`)} className="rounded-full border-2 border-ink bg-white px-3 py-0.5 font-display font-bold shadow-chunk-sm transition hover:-translate-y-0.5">
              {groupStyle(r.group).emoji} {r.code}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Hero({ site, classes, preview }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const words = site.heroTitle.split(" ");
  return (
    <section ref={ref} className="relative">
      <div className="dots-bg pointer-events-none absolute inset-0 -top-24 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <motion.div style={{ y }} className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sun/40 blur-3xl" />
      <motion.div style={{ y }} className="pointer-events-none absolute -right-20 top-40 h-80 w-80 rounded-full bg-violet/25 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-10 md:grid-cols-[1.15fr_1fr] md:pt-16">
        <div>
          <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-3 py-1 text-sm font-bold shadow-chunk-sm">
            <Sparkles size={15} className="text-violet" /> {site.heroBadge}
          </motion.span>
          <h1 className="mt-5 font-display text-[2.5rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
            {words.map((w, i) => (
              <motion.span key={i} className="mr-[0.22em] inline-block" initial={{ opacity: 0, y: 30, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ delay: 0.08 + i * 0.045, type: "spring", stiffness: 240, damping: 18 }}>
                {i === 0 ? <span className="relative inline-block">{w}<motion.svg className="absolute -bottom-0.5 left-0 h-3 w-full" viewBox="0 0 100 12" preserveAspectRatio="none"><motion.path d="M2 8 Q 50 0 98 7" fill="none" stroke="#FFC83D" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.8, duration: 0.7 }} /></motion.svg></span> : w}
              </motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{site.heroSubtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-7">
            <SearchBox classes={classes} preview={preview} />
          </motion.div>
        </div>
        <Playground />
      </div>
    </section>
  );
}

function Announcement({ a }) {
  if (!a?.enabled || !a.text) return null;
  const tone = { sun: "bg-sun", mint: "bg-mint", sky: "bg-sky", coral: "bg-coral text-white" }[a.tone] || "bg-sun";
  return (
    <Reveal className="mx-auto max-w-6xl px-5">
      <div className={`chunk flex items-start gap-3 px-4 py-3 ${tone}`}>
        <motion.span animate={{ rotate: [0, -14, 10, -6, 0] }} transition={{ repeat: Infinity, repeatDelay: 3, duration: 0.8 }}><Megaphone size={22} /></motion.span>
        <p className="font-semibold leading-snug">{a.text}</p>
      </div>
    </Reveal>
  );
}

function SubjectMarquee() {
  const row = SUBJECT_GROUPS.concat(SUBJECT_GROUPS);
  return (
    <div className="my-12 -rotate-1 overflow-hidden border-y-2 border-ink bg-violet py-3 text-white">
      <div className="marquee gap-8">
        {row.concat(row).map((g, i) => (
          <span key={i} className="flex items-center gap-2 whitespace-nowrap font-display text-2xl font-extrabold">
            <span>{groupStyle(g).emoji}</span>{g}<span className="ml-6 text-sun">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------- Sections ----------------------------- */
function SectionTitle({ kicker, title, desc, color = "text-violet" }) {
  return (
    <Reveal className="mb-8 max-w-2xl">
      <span className={`font-display text-lg font-bold ${color}`}>{kicker}</span>
      <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{title}</h2>
      {desc && <p className="mt-2 text-ink-soft">{desc}</p>}
    </Reveal>
  );
}

function ClassesSection({ classes, loading, preview }) {
  const [level, setLevel] = useState("all");
  const [group, setGroup] = useState("all");
  const [status, setStatus] = useState("active");
  const groups = [...new Set(classes.map((c) => c.group))].sort();
  const list = classes
    .filter((c) => level === "all" || c.level === level)
    .filter((c) => group === "all" || c.group === group)
    .filter((c) => (status === "done") === estimateSession(c).finished)
    .sort((a, b) => a.code.localeCompare(b.code));
  const tabs = [{ id: "all", label: "Tất cả" }, ...LEVELS];
  return (
    <section id="classes" className="mx-auto max-w-6xl scroll-mt-24 px-5">
      <SectionTitle kicker="Các lớp đang có trên trang" title="Chọn khoá, tìm lớp của bạn" desc="Mỗi khoá có 3 cấp độ. Bấm vào lớp để xem đề, slide và tài nguyên." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="chunk-sm flex p-1">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setLevel(t.id)} className="relative rounded-lg px-3.5 py-1.5 text-sm font-bold sm:px-4">
              {level === t.id && <motion.span layoutId={preview ? "lvl-p" : "lvl"} className="absolute inset-0 rounded-lg border-2 border-ink" style={{ background: t.soft || "#FFC83D" }} transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="chunk-sm flex p-1 text-sm font-bold">
          {[["active", "Đang học"], ["done", "Đã xong"]].map(([id, l]) => (
            <button key={id} onClick={() => setStatus(id)} className={`rounded-lg px-3 py-1.5 transition ${status === id ? "bg-ink text-white" : ""}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {["all", ...groups].map((g) => (
          <motion.button whileTap={{ scale: 0.92 }} key={g} onClick={() => setGroup(g)}
            className={`rounded-full border-2 px-3 py-1 text-sm font-semibold transition ${group === g ? "border-ink bg-ink text-white" : "border-ink/15 bg-white hover:border-ink"}`}>
            {g === "all" ? "Mọi môn" : `${groupStyle(g).emoji} ${g}`}
          </motion.button>
        ))}
      </div>
      {loading ? <Spinner /> : (
        <motion.div key={`${level}-${group}-${status}`} variants={stagger} initial="hidden" animate="show" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => <ClassCard key={c.id} cls={c} preview={preview} />)}
          {!list.length && (
            <div className="chunk col-span-full grid place-items-center gap-2 px-6 py-12 text-center">
              <span className="text-5xl">🔍</span>
              <p className="font-display text-2xl font-bold">Chưa có lớp nào ở mục này</p>
              <p className="text-sm text-ink-soft">Thử chọn khoá khác hoặc gõ mã lớp ở ô tìm kiếm phía trên.</p>
            </div>
          )}
        </motion.div>
      )}
    </section>
  );
}

function JourneySection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] });
  const steps = [
    { n: "1–4", t: "Làm quen & xây nền", d: "Học khái niệm mới, làm bài nhỏ mỗi buổi. Xem lại slide nếu lỡ nghỉ.", icon: PlayCircle, c: "bg-sky" },
    { n: "5", t: "Checkpoint 1", d: "Bài kiểm tra đầu tiên. Đề mở đúng buổi 5 trên trang lớp.", icon: Flag, c: "bg-sun" },
    { n: "9", t: "Checkpoint 2", d: "Tổng hợp kiến thức giữa khoá, làm sản phẩm lớn hơn.", icon: Flag, c: "bg-mint" },
    { n: "14", t: "Checkpoint cuối & tốt nghiệp", d: "Hoàn thiện sản phẩm cuối khoá, khoe với cả nhà!", icon: Trophy, c: "bg-coral text-white" },
  ];
  return (
    <section id="journey" ref={ref} className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle kicker="Một khoá học trông như thế nào" title="Lộ trình checkpoint" color="text-pink" />
      <div className="relative">
        <div className="absolute left-[27px] top-2 h-[calc(100%-16px)] w-1 rounded bg-ink/10 md:left-0 md:top-[27px] md:h-1 md:w-full" />
        <motion.div style={{ scaleY: scrollYProgress }} className="absolute left-[27px] top-2 h-[calc(100%-16px)] w-1 origin-top rounded bg-violet md:hidden" />
        <motion.div style={{ scaleX: scrollYProgress }} className="absolute left-0 top-[27px] hidden h-1 w-full origin-left rounded bg-violet md:block" />
        <div className="relative grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1} className="flex gap-4 md:flex-col">
              <span className={`z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-ink font-display text-lg font-extrabold shadow-chunk-sm ${s.c}`}>{s.n}</span>
              <div className="chunk flex-1 p-4">
                <div className="flex items-center gap-2 font-display text-xl font-bold"><s.icon size={18} /> {s.t}</div>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <Reveal className="mt-5 text-sm text-ink-soft">Lớp học thử (Trial) có đề riêng, mở ngay trong buổi trải nghiệm.</Reveal>
    </section>
  );
}

function ResourcesSection({ resources }) {
  const byGroup = resources.reduce((m, r) => ((m[r.group || "Chung"] ||= []).push(r), m), {});
  const entries = Object.entries(byGroup);
  if (!entries.length) return null;
  return (
    <section id="resources" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle kicker="Lấy về dùng ngay" title="Tài nguyên theo môn" color="text-mint" desc="Hình ảnh, âm thanh, file mẫu, phần mềm cần cài cho từng môn." />
      <div className="grid gap-4 md:grid-cols-2">
        {entries.map(([g, list], i) => (
          <Reveal key={g} delay={i * 0.06} className="chunk p-4">
            <div className="mb-3 flex items-center gap-3"><GroupEmoji group={g} size={38} /><h3 className="font-display text-2xl font-bold">{g}</h3></div>
            <div className="space-y-2">
              {list.map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noreferrer" onClick={() => track("click_resource", "", "")}
                  className="flex items-center gap-3 rounded-xl border-2 border-ink/10 px-3 py-2.5 transition hover:border-ink hover:bg-cream">
                  <span className="rounded-md bg-violet-soft px-2 py-0.5 text-xs font-bold text-violet">{RESOURCE_KINDS.find((k) => k.id === r.kind)?.label || "Link"}</span>
                  <span className="flex-1 font-semibold">{r.title}</span>
                  {r.level && <span className="text-xs text-ink-soft">{levelOf(r.level).label}</span>}
                  <ExternalLink size={15} />
                </a>
              ))}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function TiltCard({ children, className = "" }) {
  const [t, setT] = useState({ x: 0, y: 0 });
  return (
    <motion.div className={className} animate={{ rotateX: t.y, rotateY: t.x }} transition={{ type: "spring", stiffness: 200, damping: 18 }} style={{ transformPerspective: 700 }}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setT({ x: ((e.clientX - r.left) / r.width - 0.5) * 10, y: -((e.clientY - r.top) / r.height - 0.5) * 10 }); }}
      onMouseLeave={() => setT({ x: 0, y: 0 })}>
      {children}
    </motion.div>
  );
}

function SelfStudySection({ data }) {
  const colors = ["bg-sun", "bg-mint", "bg-sky", "bg-pink", "bg-violet-soft"];
  return (
    <section id="selfstudy" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle kicker="Muốn giỏi nhanh hơn?" title={data.title} desc={data.subtitle} color="text-sky" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((it, i) => (
          <Reveal key={it.id} delay={(i % 3) * 0.07}>
            <TiltCard>
              <a href={it.url} target="_blank" rel="noreferrer" className="chunk group flex h-full flex-col p-5 transition-shadow hover:shadow-chunk-lg">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold ${colors[i % colors.length]}`}>{it.tag}</span>
                  <ExternalLink size={16} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold leading-tight">{it.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{it.desc}</p>
              </a>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function FaqSection({ faq }) {
  const [open, setOpen] = useState(faq[0]?.id);
  if (!faq?.length) return null;
  return (
    <section id="faq" className="mx-auto mt-24 max-w-3xl scroll-mt-24 px-5">
      <SectionTitle kicker="Thắc mắc thường gặp" title="Hỏi nhanh – đáp gọn" color="text-coral" />
      <div className="space-y-3">
        {faq.map((f) => (
          <Reveal key={f.id} className="chunk overflow-hidden">
            <button onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center gap-3 px-5 py-4 text-left font-display text-xl font-bold" aria-expanded={open === f.id}>
              <span className="flex-1">{f.q}</span>
              <motion.span animate={{ rotate: open === f.id ? 180 : 0 }}><ChevronDown /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {open === f.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <p className="px-5 pb-5 leading-relaxed text-ink-soft">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function HomeView({ site, classes, resources, loading, preview }) {
  const render = {
    classes: () => <ClassesSection classes={classes} loading={loading} preview={preview} />,
    journey: () => <JourneySection />,
    resources: () => <ResourcesSection resources={resources} />,
    selfstudy: () => <SelfStudySection data={site.selfStudy} />,
    faq: () => <FaqSection faq={site.faq} />,
  };
  return (
    <>
      <Hero site={site} classes={classes} preview={preview} />
      <Announcement a={site.announcement} />
      <SubjectMarquee />
      {site.sections.filter((s) => s.visible).map((s) => <div key={s.id}>{render[s.id]?.()}</div>)}
    </>
  );
}

export default function Home() {
  const ctx = useSite();
  return <HomeView {...ctx} />;
}
