import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ChevronDown, ExternalLink, Flag, Megaphone, PlayCircle, Search, Sparkles, Trophy, X } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { getRecent } from "../../hooks/usePrefs";
import { CHECKPOINTS, LEVELS, groupStyle, levelOf, RESOURCE_KINDS } from "../../lib/constants";
import { estimateSession } from "../../lib/progress";
import { track } from "../../lib/store";
import { normalize } from "../../lib/text";
import ClassCard from "../../components/ClassCard";
import Reveal, { stagger } from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { GroupEmoji } from "../../components/Badges";

/* ------------------------------- Hero ------------------------------- */
function OpenNow({ classes, preview }) {
  const nav = useNavigate();
  const open = classes.flatMap((c) => CHECKPOINTS.filter((cp) => c.assignments?.[cp.id]?.examId && c.assignments[cp.id].open).map((cp) => ({ c, cp })));
  const active = classes.filter((c) => !estimateSession(c).finished).length;
  return (
    <motion.div initial={{ opacity: 0, y: 20, rotate: 1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", delay: 0.25, stiffness: 160, damping: 20 }}
      className="chunk w-full max-w-md justify-self-center p-5 shadow-chunk-lg">
      <div className="flex items-center gap-2">
        <span className="relative flex h-3 w-3">
          {open.length > 0 && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint opacity-70" />}
          <span className={`relative inline-flex h-3 w-3 rounded-full border-2 border-ink ${open.length ? "bg-mint" : "bg-cream"}`} />
        </span>
        <h2 className="font-display text-2xl font-extrabold">Đề đang mở</h2>
        <span className="ml-auto rounded-full border-2 border-ink bg-sun px-2 text-sm font-bold">{open.length}</span>
      </div>
      <div className="mt-4 space-y-2">
        {open.slice(0, 5).map(({ c, cp }) => (
          <button key={c.id + cp.id} onClick={() => !preview && nav(`/lop/${c.id}/de/${cp.id}`)}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-ink/10 px-3 py-2 text-left transition hover:border-ink hover:bg-cream">
            <GroupEmoji group={c.group} size={34} />
            <span className="font-display text-lg font-bold">{c.code}</span>
            <span className="text-sm text-ink-soft">{cp.label}</span>
            <ArrowRight size={16} className="ml-auto" />
          </button>
        ))}
        {!open.length && (
          <div className="rounded-xl border-2 border-dashed border-ink/15 px-4 py-6 text-center">
            <div className="text-3xl">🔒</div>
            <p className="mt-1 font-semibold">Chưa có đề nào đang mở</p>
            <p className="text-sm text-ink-soft">Đề chỉ mở trong buổi kiểm tra.</p>
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between border-t-2 border-ink/5 pt-3 text-sm text-ink-soft">
        <span>{active} lớp đang học</span>
        <span>{classes.length} lớp trên trang</span>
      </div>
    </motion.div>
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
          <h1 className="mt-5 max-w-xl font-display text-[2.4rem] font-extrabold leading-[1.05] tracking-tight sm:text-[3.4rem]">
            {words.map((w, i) => (
              <motion.span key={i} className="mr-[0.22em] inline-block" initial={{ opacity: 0, y: 30, rotate: 4 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ delay: 0.08 + i * 0.045, type: "spring", stiffness: 240, damping: 18 }}>
                {i === 0 ? <><span className="relative inline-block">{w.replace(/[,.:;!?]+$/, "")}<motion.svg className="absolute -bottom-0.5 left-0 h-3 w-full" viewBox="0 0 100 12" preserveAspectRatio="none"><motion.path d="M2 8 Q 50 0 98 7" fill="none" stroke="#FFC83D" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.8, duration: 0.7 }} /></motion.svg></span>{w.match(/[,.:;!?]+$/)?.[0]}</> : w}
              </motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">{site.heroSubtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65 }} className="mt-7">
            <SearchBox classes={classes} preview={preview} />
          </motion.div>
        </div>
        <OpenNow classes={classes} preview={preview} />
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

/* ----------------------------- Sections ----------------------------- */
function SectionTitle({ kicker, title, desc, color = "text-violet" }) {
  return (
    <Reveal className="mb-8 max-w-2xl">
      <span className={`font-display text-lg font-bold ${color}`}>{kicker}</span>
      <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl sm:whitespace-nowrap">{title}</h2>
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
      <SectionTitle kicker="Danh sách lớp" title="Tìm lớp của em" desc="Chọn khoá và môn, bấm vào lớp để xem đề và tài liệu." />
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
    { n: "1–4", t: "Làm quen", d: "Học kiến thức nền, làm bài nhỏ mỗi buổi.", icon: PlayCircle, c: "bg-sky" },
    { n: "5", t: "Checkpoint 1", d: "Kiểm tra lần đầu, đề mở trong buổi học.", icon: Flag, c: "bg-sun" },
    { n: "9", t: "Checkpoint 2", d: "Kiểm tra giữa khoá, bài dài hơn một chút.", icon: Flag, c: "bg-mint" },
    { n: "14", t: "Checkpoint cuối", d: "Hoàn thiện và trình bày sản phẩm cuối khoá.", icon: Trophy, c: "bg-coral text-white" },
  ];
  return (
    <section id="journey" ref={ref} className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle kicker="Một khoá học" title="Lộ trình checkpoint" desc="4 mốc chính, đề mở trên trang lớp đúng buổi kiểm tra." color="text-pink" />
      <div className="relative">
        <div className="absolute left-[27px] top-2 h-[calc(100%-16px)] w-1 rounded bg-ink/10 md:left-0 md:top-[27px] md:h-1 md:w-full" />
        <motion.div style={{ scaleY: scrollYProgress }} className="absolute left-[27px] top-2 h-[calc(100%-16px)] w-1 origin-top rounded bg-violet md:hidden" />
        <motion.div style={{ scaleX: scrollYProgress }} className="absolute left-0 top-[27px] hidden h-1 w-full origin-left rounded bg-violet md:block" />
        <div className="relative grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.1} className="flex gap-4 md:flex-col">
              <span className={`z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-2 border-ink font-display text-lg font-extrabold shadow-chunk-sm ${s.c}`}>{s.n}</span>
              <div className="chunk flex-1 p-4">
                <div className="flex items-center gap-2 whitespace-nowrap font-display text-xl font-bold"><s.icon size={18} className="shrink-0" /> {s.t}</div>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      <Reveal className="mt-5 text-sm text-ink-soft">Buổi học thử có đề riêng, mở ngay trong buổi.</Reveal>
    </section>
  );
}

function ResourcesSection({ resources }) {
  const byGroup = resources.reduce((m, r) => ((m[r.group || "Chung"] ||= []).push(r), m), {});
  const entries = Object.entries(byGroup);
  if (!entries.length) return null;
  return (
    <section id="resources" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle kicker="Tài liệu" title="Tài nguyên theo môn" color="text-mint" desc="File mẫu, hình ảnh, phần mềm cần cài cho từng môn." />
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
      <SectionTitle kicker="Ngoài giờ học" title={data.title} desc={data.subtitle} color="text-sky" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((it, i) => (
          <Reveal key={it.id} delay={(i % 3) * 0.07}>
            <TiltCard>
              <a href={it.url} target="_blank" rel="noreferrer" className="chunk group flex h-full flex-col p-5 transition-shadow hover:shadow-chunk-lg">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold ${colors[i % colors.length]}`}>{it.tag}</span>
                  <ExternalLink size={16} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <h3 className="mt-4 truncate font-display text-2xl font-bold leading-tight">{it.title}</h3>
                <p className="mt-1 line-clamp-2 min-h-[2.75rem] text-sm leading-relaxed text-ink-soft">{it.desc}</p>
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
      <SectionTitle kicker="Thắc mắc" title="Hỏi nhanh – đáp gọn" desc="Những câu các em hay hỏi thầy." color="text-coral" />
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
      <div className="h-14" />
      {site.sections.filter((s) => s.visible).map((s) => <div key={s.id}>{render[s.id]?.()}</div>)}
    </>
  );
}

export default function Home() {
  const ctx = useSite();
  return <HomeView {...ctx} />;
}
