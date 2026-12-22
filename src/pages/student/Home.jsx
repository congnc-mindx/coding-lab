import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Megaphone, Minus, Plus } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { CLASS_CHECKPOINTS, DIFFICULTIES, LEVELS, SUBJECT_GROUPS } from "../../lib/constants";
import { api } from "../../lib/store";
import ClassCodeForm from "../../components/ClassCodeForm";
import Reveal from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { GroupEmoji } from "../../components/Badges";
import Tilt from "../../components/Tilt";

/* ------------------------------- Đầu trang ------------------------------- */

// Thẻ cố định ở đầu trang: giới thiệu người làm ra trang.
function MakerCard({ maker }) {
  const initials = maker.name.split(" ").map((w) => w[0]).join("").slice(-2).toUpperCase();
  return (
    <motion.aside initial={{ opacity: 0, y: 14, rotateX: 12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.2, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full max-w-md justify-self-end" style={{ perspective: 1000 }}>
      <Cube />
      <Tilt max={6} className="overflow-hidden rounded-xl border border-[#16181D] bg-[#16181D] text-[#fff] dark:border-line shadow-[0_30px_60px_-30px_rgba(22,24,29,.7)]">
      <div className="flex items-center gap-2 border-b border-[#fff]/10 px-4 py-2.5 font-mono text-xs text-[#fff]/60">
        <span className="h-2.5 w-2.5 rounded-full bg-[#fff]/20" /><span className="h-2.5 w-2.5 rounded-full bg-[#fff]/20" /><span className="h-2.5 w-2.5 rounded-full bg-[#fff]/20" />
        <span className="ml-2">ve-tac-gia.txt</span>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent font-display text-lg font-extrabold">{initials}</span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-bold">{maker.name}</h2>
            <p className="truncate font-mono text-xs text-[#fff]/55">{maker.role}</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-[#fff]/75">{maker.bio}</p>
        {maker.tags?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {maker.tags.map((t) => <span key={t} className="rounded-md border border-[#fff]/15 px-2 py-0.5 font-mono text-[11px] text-[#fff]/70">{t}</span>)}
          </div>
        )}
        <div className="mt-4 space-y-1">
          {(maker.links || []).filter((l) => l.url).map((l) => (
            <a key={l.url} href={l.url} target={l.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer"
              className="group flex items-center gap-3 rounded-lg px-2 py-1.5 font-mono text-sm transition hover:bg-[#fff]/10">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" /><span className="truncate">{l.label}</span>
              <ArrowUpRight size={14} className="ml-auto shrink-0 text-[#fff]/40 transition group-hover:text-[#fff]" />
            </a>
          ))}
        </div>
      </div>
      <div className="flex justify-between border-t border-[#fff]/10 px-4 py-2.5 font-mono text-xs text-[#fff]/50">
        <span>CodingLab</span><span>học thật, làm thật</span>
      </div>
      </Tilt>
    </motion.aside>
  );
}

// Khối lập phương 3D xoay chậm, mỗi mặt là một môn học.
function Cube() {
  const faces = [["Sc", "#E8590C", "rotateY(0deg)"], ["Py", "#3A7BD5", "rotateY(90deg)"], ["Gm", "#7A4FE0", "rotateY(180deg)"], ["Js", "#C99A06", "rotateY(-90deg)"], ["Cs", "#2F9E6E", "rotateX(90deg)"], ["Ar", "#D64545", "rotateX(-90deg)"]];
  const s = 76;
  return (
    <div aria-hidden className="cube-scene pointer-events-none absolute -left-12 -top-12 z-10 hidden h-[76px] w-[76px] md:block">
      <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }} className="h-full w-full" style={{ transformStyle: "preserve-3d" }}>
        <div className="cube relative h-full w-full">
          {faces.map(([t, c, r]) => (
            <div key={t} style={{ transform: `${r} translateZ(${s / 2}px)`, background: c, boxShadow: "inset 0 0 0 2px rgba(255,255,255,.25)" }}
              className="font-mono text-xl font-bold text-[#fff]">{t}</div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function Hero({ site, classes, preview }) {
  const words = site.heroTitle.split(" ");
  const hl = Math.max(0, words.length - 2);
  return (
    <section className="relative border-b border-line">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-[1.2fr_1fr] md:pt-20 [&>*]:min-w-0">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="kicker">{site.heroBadge}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-xl font-display text-[2.6rem] font-extrabold leading-[1.05] sm:text-[3.6rem]">
            {words.slice(0, hl).join(" ")} <span className="marker">{words.slice(hl).join(" ")}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">{site.heroSubtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-8">
            <ClassCodeForm id="class-code" />
          </motion.div>
          {site.announcement?.enabled && site.announcement.text && (
            <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}
              className={`mt-5 flex max-w-xl items-center gap-2.5 rounded-lg border-l-4 px-3.5 py-2.5 text-[15px] font-medium ${{ sun: "border-sun bg-sun/15", mint: "border-mint bg-mint/10", sky: "border-sky bg-sky/10", coral: "border-coral bg-coral/10" }[site.announcement.tone] || "border-sun bg-sun/15"}`}>
              <Megaphone size={16} className="shrink-0" /><span><b className="mr-1.5 font-mono text-[11px] uppercase tracking-wider text-ink-soft">Lưu ý</b>{site.announcement.text}</span>
            </motion.p>
          )}
        </div>
        <MakerCard maker={site.maker} />
      </div>
    </section>
  );
}

/* --------------------------------- Các mục --------------------------------- */
function SectionTitle({ n, kicker, title, desc }) {
  return (
    <Reveal className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-2 border-b border-line pb-4">
      <div>
        <p className="kicker">{n} — {kicker}</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{title}</h2>
      </div>
      {desc && <p className="text-ink-soft lg:whitespace-nowrap">{desc}</p>}
    </Reveal>
  );
}


function TrialSection({ n }) {
  const [papers, setPapers] = useState(null);
  useEffect(() => { let on = true; api.listTrialPapers().then((l) => on && setPapers(l)).catch(() => on && setPapers([])); return () => { on = false; }; }, []);
  if (papers && !papers.length) return null;
  const groups = Object.entries((papers || []).reduce((m, p) => ((m[p.group] ||= new Set()).add(p.difficulty || "medium"), m), {})).sort(([a], [b]) => a.localeCompare(b));
  return (
    <section id="trial" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Học thử" title="Đề học thử theo môn" desc="Không cần mã lớp. Chọn môn, chọn mức Dễ, Vừa hoặc Khó rồi làm bài." />
      {!papers ? <Spinner /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map(([g, lv]) => (
            <SubjectCard key={g} group={g} chips={DIFFICULTIES.map((d) => ({ id: d.id, label: d.label, on: lv.has(d.id), color: d.color }))} to={`/hoc-thu?mon=${encodeURIComponent(g)}`} />
          ))}
        </div>
      )}
    </section>
  );
}

function JourneySection({ n }) {
  const cp = Object.fromEntries(CLASS_CHECKPOINTS.map((c) => [c.id, c.color]));
  const steps = [
    { n: "1–4", t: "Làm quen", d: "Học kiến thức nền" },
    { n: "5", t: "Checkpoint 1", d: "Kiểm tra đầu khoá", color: cp.s5 },
    { n: "6–8", t: "Học tiếp", d: "Thêm kiến thức mới" },
    { n: "9", t: "Checkpoint 2", d: "Kiểm tra giữa khoá", color: cp.s9 },
    { n: "10–13", t: "Làm dự án", d: "Xây sản phẩm cuối khoá" },
    { n: "14", t: "Checkpoint cuối", d: "Trình bày sản phẩm", color: cp.s14 },
  ];
  return (
    <section id="journey" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Một khoá học" title="Lộ trình checkpoint" desc="14 buổi, 3 mốc kiểm tra. Đề tự mở đúng ngày kiểm tra." />
      <div className="relative">
        {/* đường thời gian: ngang trên máy tính, dọc trên điện thoại */}
        <div className="absolute left-[21px] top-2 bottom-2 w-px bg-line md:left-0 md:right-0 md:top-[21px] md:bottom-auto md:h-px md:w-auto" />
        <ol className="relative grid gap-6 md:grid-cols-6 md:gap-4">
          {steps.map((s) => (
            <li key={s.n} className="flex items-center gap-4 md:block">
              <span className={`relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full border font-mono text-[11px] font-semibold ${s.color ? "border-transparent text-white" : "border-line bg-paper text-ink-soft"}`}
                style={s.color ? { background: s.color } : undefined}>
                B{s.n}
              </span>
              <div className="min-w-0 md:mt-4">
                <h3 className="truncate font-display text-base font-bold" style={s.color ? { color: s.color } : undefined}>{s.t}</h3>
                <p className="truncate text-sm text-ink-soft">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// Thẻ môn học: tên môn 1 dòng, 3 khoá Basic / Advanced / Intensive nằm cùng 1 hàng.
function SubjectCard({ group, chips, to }) {
  const list = chips || LEVELS.map((l) => ({ id: l.id, label: l.label, on: true }));
  return (
    <Tilt max={8} glare={false} className="rounded-xl"><Link to={to} className="chunk group flex h-full flex-col gap-3 p-4 transition hover:border-ink/40 hover:shadow-chunk-lg">
      <div className="flex items-center gap-2.5">
        <GroupEmoji group={group} size={34} />
        <p className="min-w-0 flex-1 truncate font-display text-[17px] font-bold tracking-tight group-hover:text-accent">{group}</p>
        <ArrowRight size={15} className="-ml-1 shrink-0 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-accent" />
      </div>
      <div className="flex gap-1">
        {list.map((l) => (
          <span key={l.id} className={`min-w-0 flex-1 truncate rounded-md px-1 py-1 text-center text-[11px] font-semibold ${l.on ? "bg-cream text-ink" : "bg-paper text-ink-soft/40"}`}
            style={l.on && l.color ? { background: `${l.color}33` } : undefined}>{l.label}</span>
        ))}
      </div>
    </Link></Tilt>
  );
}

// Lối tắt tới Thư viện tài liệu: sách bài học, sản phẩm tham khảo, tài nguyên theo từng môn và khoá.
function ResourcesSection({ n }) {
  return (
    <section id="resources" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Tài liệu" title="Thư viện theo môn" desc="Sách bài học, sản phẩm tham khảo và tài nguyên của từng khoá." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SUBJECT_GROUPS.map((g) => (
          <SubjectCard key={g} group={g} to={`/tai-lieu?mon=${encodeURIComponent(g)}`} />
        ))}
      </div>
    </section>
  );
}

function SelfStudySection({ data, n }) {
  return (
    <section id="selfstudy" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Ngoài giờ học" title={data.title} desc={data.subtitle} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((it, i) => (
          <a key={it.id} href={it.url} target="_blank" rel="noreferrer"
            className="chunk group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-chunk-lg">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
              <span className="rounded border border-line px-2 py-0.5 font-mono text-[11px] uppercase text-ink-soft">{it.tag}</span>
            </div>
            <h3 className="mt-6 flex items-center gap-1.5 truncate font-display text-xl font-bold group-hover:text-accent">
              {it.title}<ArrowUpRight size={17} className="shrink-0 text-ink-soft transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
            </h3>
            <p className="mt-1 truncate text-sm text-ink-soft">{it.desc}</p>
          </a>
        ))}
      </div>
    </section>
  );
}

function FaqSection({ faq, n }) {
  const [open, setOpen] = useState(null);
  if (!faq?.length) return null;
  return (
    <section id="faq" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Thắc mắc" title="Hỏi nhanh – đáp gọn" desc="Một vài câu hỏi thường gặp." />
      <div className="grid gap-x-10 md:grid-cols-2">
        {faq.map((f) => (
          <div key={f.id} className="border-b border-line">
            <button onClick={() => setOpen(open === f.id ? null : f.id)} className="flex w-full items-center gap-3 py-4 text-left font-semibold" aria-expanded={open === f.id}>
              <span className="flex-1">{f.q}</span>
              {open === f.id ? <Minus size={16} /> : <Plus size={16} />}
            </button>
            <AnimatePresence initial={false}>
              {open === f.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <p className="pb-4 leading-relaxed text-ink-soft">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

export { SectionTitle };
export function HomeView({ site, classes, resources, loading, preview }) {
  const visible = site.sections.filter((s) => s.visible);
  const num = (id) => String(visible.findIndex((s) => s.id === id) + 1).padStart(2, "0");
  const render = {
    trial: () => <TrialSection n={num("trial")} />,
    journey: () => <JourneySection n={num("journey")} />,
    resources: () => <ResourcesSection n={num("resources")} />,
    selfstudy: () => <SelfStudySection data={site.selfStudy} n={num("selfstudy")} />,
    faq: () => <FaqSection faq={site.faq} n={num("faq")} />,
  };
  return (
    <>
      <Hero site={site} classes={classes} preview={preview} />
      {visible.map((s) => <div key={s.id}>{render[s.id]?.()}</div>)}
    </>
  );
}

export default function Home() {
  const ctx = useSite();
  return <HomeView {...ctx} />;
}
