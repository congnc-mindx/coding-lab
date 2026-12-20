import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Megaphone, Minus, Plus, Search, X } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { getRecent } from "../../hooks/usePrefs";
import { CLASS_CHECKPOINTS, LEVELS, levelOf, RESOURCE_KINDS } from "../../lib/constants";
import { estimateSession } from "../../lib/progress";
import { api, track } from "../../lib/store";
import { normalize } from "../../lib/text";
import ClassCard from "../../components/ClassCard";
import Reveal, { stagger } from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { GroupEmoji } from "../../components/Badges";
import { Segmented, Select } from "../../components/ui";
import { isOpenNow } from "../../lib/assign";

/* ------------------------------- Đầu trang ------------------------------- */
function SearchBox({ classes, preview }) {
  const [q, setQ] = useState("");
  const [focus, setFocus] = useState(false);
  const nav = useNavigate();
  const results = useMemo(() => {
    const k = normalize(q).replace(/[\s-]/g, "");
    if (!k) return [];
    return classes.filter((c) => normalize(c.code).replace(/[\s-]/g, "").includes(k)).slice(0, 6);
  }, [q, classes]);
  const open = (c) => { if (preview) return; track("search", c.id); nav(`/lop/${c.id}`); };
  const recent = preview ? [] : getRecent().filter((r) => classes.some((c) => c.id === r.id));
  return (
    <div className="relative w-full max-w-xl">
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) open(results[0]); }}
        className={`flex items-center gap-2 rounded-xl border bg-white p-1.5 pl-4 transition ${focus ? "border-ink ring-4 ring-ink/5" : "border-line"}`}>
        <Search className="shrink-0 text-ink-soft" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setTimeout(() => setFocus(false), 150)}
          placeholder="Mã lớp, ví dụ PTB17" aria-label="Mã lớp"
          className="min-w-0 flex-1 bg-transparent py-2 font-mono text-lg font-semibold uppercase outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal placeholder:normal-case placeholder:text-ink-soft/70" />
        {q && <button type="button" onClick={() => setQ("")} className="rounded-md p-1 text-ink-soft hover:bg-cream" aria-label="Xoá"><X size={16} /></button>}
        <button className="btn btn-primary">Vào lớp <ArrowRight size={16} /></button>
      </form>
      <AnimatePresence>
        {focus && q && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            className="chunk absolute inset-x-0 top-[calc(100%+8px)] z-20 overflow-hidden p-1 shadow-chunk-lg">
            {results.length ? results.map((c) => (
              <button key={c.id} onMouseDown={() => open(c)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-paper">
                <GroupEmoji group={c.group} size={30} />
                <span className="font-mono font-semibold">{c.code}</span>
                <span className="text-sm text-ink-soft">{c.group} · {levelOf(c.level).label}</span>
                <ArrowRight size={15} className="ml-auto text-ink-soft" />
              </button>
            )) : <div className="px-3 py-3 text-sm text-ink-soft">Chưa thấy lớp <b className="font-mono">{q.toUpperCase()}</b>. Kiểm tra lại mã lớp nhé.</div>}
          </motion.div>
        )}
      </AnimatePresence>
      {recent.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-soft">Vừa xem:</span>
          {recent.map((r) => (
            <button key={r.id} onClick={() => nav(`/lop/${r.id}`)} className="rounded-md border border-line bg-white px-2.5 py-0.5 font-mono text-sm font-semibold transition hover:border-ink">{r.code}</button>
          ))}
        </div>
      )}
    </div>
  );
}

// Thẻ cố định ở đầu trang: giới thiệu người làm ra trang.
function MakerCard({ maker, classes }) {
  const active = classes.filter((c) => !estimateSession(c).finished).length;
  const initials = maker.name.split(" ").map((w) => w[0]).join("").slice(-2).toUpperCase();
  return (
    <motion.aside initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md justify-self-end overflow-hidden rounded-xl border border-ink bg-ink text-white shadow-chunk-lg">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 font-mono text-xs text-white/60">
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="ml-2">ve-tac-gia.txt</span>
      </div>
      <div className="p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent font-display text-lg font-extrabold">{initials}</span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-bold">{maker.name}</h2>
            <p className="truncate font-mono text-xs text-white/55">{maker.role}</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-white/75">{maker.bio}</p>
        {maker.tags?.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {maker.tags.map((t) => <span key={t} className="rounded-md border border-white/15 px-2 py-0.5 font-mono text-[11px] text-white/70">{t}</span>)}
          </div>
        )}
        <div className="mt-4 space-y-1">
          {(maker.links || []).filter((l) => l.url).map((l) => (
            <a key={l.url} href={l.url} target={l.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer"
              className="group flex items-center gap-3 rounded-lg px-2 py-1.5 font-mono text-sm transition hover:bg-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" /><span className="truncate">{l.label}</span>
              <ArrowUpRight size={14} className="ml-auto shrink-0 text-white/40 transition group-hover:text-white" />
            </a>
          ))}
        </div>
      </div>
      <div className="flex justify-between border-t border-white/10 px-4 py-2.5 font-mono text-xs text-white/50">
        <span>{active} lớp đang học</span><span>CodingLab</span>
      </div>
    </motion.aside>
  );
}

function Hero({ site, classes, preview }) {
  const words = site.heroTitle.split(" ");
  const hl = Math.max(0, words.length - 2);
  return (
    <section className="relative border-b border-line">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-12 md:grid-cols-[1.2fr_1fr] md:pt-20">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="kicker">{site.heroBadge}</motion.p>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-xl font-display text-[2.6rem] font-extrabold leading-[1.05] sm:text-[3.6rem]">
            {words.slice(0, hl).join(" ")} <span className="marker">{words.slice(hl).join(" ")}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-5 max-w-lg text-lg leading-relaxed text-ink-soft">{site.heroSubtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-8">
            <SearchBox classes={classes.filter((c) => !estimateSession(c).finished)} preview={preview} />
          </motion.div>
        </div>
        <MakerCard maker={site.maker} classes={classes} />
      </div>
    </section>
  );
}

function Announcement({ a }) {
  if (!a?.enabled || !a.text) return null;
  const tone = { sun: "border-sun bg-sun/15", mint: "border-mint bg-mint/10", sky: "border-sky bg-sky/10", coral: "border-coral bg-coral/10" }[a.tone] || "border-sun bg-sun/15";
  return (
    <Reveal className="mx-auto mt-10 max-w-6xl px-5">
      <div className={`flex items-start gap-3 rounded-xl border-l-4 px-4 py-3 ${tone}`}>
        <Megaphone size={18} className="mt-0.5 shrink-0" />
        <p className="font-medium leading-snug"><span className="mr-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-soft">Dặn dò</span>{a.text}</p>
      </div>
    </Reveal>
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

function ClassesSection({ classes, loading, preview, n }) {
  const [level, setLevel] = useState("all");
  const [group, setGroup] = useState("all");
  const groups = [...new Set(classes.map((c) => c.group))].sort();
  const list = classes
    .filter((c) => level === "all" || c.level === level)
    .filter((c) => group === "all" || c.group === group)
    .filter((c) => !estimateSession(c).finished)
    .sort((a, b) => a.code.localeCompare(b.code));
  return (
    <section id="classes" className="mx-auto mt-16 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Danh sách lớp" title="Các lớp đang học" desc="Chọn khoá và môn, bấm vào lớp để xem đề và tài liệu." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Segmented value={level} onChange={setLevel} options={[{ id: "all", label: "Tất cả" }, ...LEVELS]} />
        <div className="w-48"><Select value={group} onChange={setGroup} options={[{ value: "all", label: "Mọi môn" }, ...groups.map((g) => ({ value: g, label: g }))]} /></div>
        <span className="ml-auto font-mono text-xs text-ink-soft">{list.length} lớp</span>
      </div>
      {loading ? <Spinner /> : (
        <motion.div key={`${level}-${group}`} variants={stagger} initial="hidden" animate="show" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => <ClassCard key={c.id} cls={c} preview={preview} />)}
          {!list.length && (
            <div className="col-span-full rounded-xl border border-dashed border-line px-6 py-12 text-center">
              <p className="font-display text-xl font-bold">Chưa có lớp nào ở mục này</p>
              <p className="mt-1 text-sm text-ink-soft">Thử chọn khoá khác hoặc gõ mã lớp ở ô tìm kiếm.</p>
            </div>
          )}
        </motion.div>
      )}
    </section>
  );
}

function TrialSection({ n }) {
  const [papers, setPapers] = useState(null);
  useEffect(() => { let on = true; api.listTrialPapers().then((l) => on && setPapers(l)).catch(() => on && setPapers([])); return () => { on = false; }; }, []);
  if (papers && !papers.length) return null;
  const groups = Object.entries((papers || []).reduce((m, p) => ((m[p.group] ||= new Set()).add(p.level), m), {})).sort(([a], [b]) => a.localeCompare(b));
  return (
    <section id="trial" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Học thử" title="Đề học thử theo môn" desc="Không cần mã lớp. Chọn môn, chọn khoá rồi làm bài." />
      {!papers ? <Spinner /> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map(([g, lv]) => (
            <Link key={g} to={`/hoc-thu?mon=${encodeURIComponent(g)}`} className="chunk group flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:border-ink/40">
              <GroupEmoji group={g} size={36} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-bold group-hover:text-accent">{g}</p>
                <p className="truncate text-xs text-ink-soft">{LEVELS.filter((l) => lv.has(l.id)).map((l) => l.label).join(" · ") || "Mọi khoá"}</p>
              </div>
              <ArrowRight size={16} className="text-ink-soft group-hover:text-accent" />
            </Link>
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

function ResourcesSection({ resources, n }) {
  const byGroup = resources.reduce((m, r) => ((m[r.group || "Chung"] ||= []).push(r), m), {});
  const entries = Object.entries(byGroup);
  if (!entries.length) return null;
  return (
    <section id="resources" className="mx-auto mt-24 max-w-6xl scroll-mt-24 px-5">
      <SectionTitle n={n} kicker="Tài liệu" title="Tài nguyên theo môn" desc="File mẫu, hình ảnh, phần mềm cần cài cho từng môn." />
      <div className="grid gap-3 md:grid-cols-2">
        {entries.map(([g, list]) => (
          <Reveal key={g} className="chunk p-4">
            <div className="mb-2 flex items-center gap-3"><GroupEmoji group={g} size={32} /><h3 className="font-display text-lg font-bold">{g}</h3></div>
            {list.map((r) => (
              <a key={r.id} href={r.url} target="_blank" rel="noreferrer" onClick={() => track("click_resource", "", "")}
                className="flex items-center gap-3 border-t border-line px-1 py-2.5 text-sm transition first:border-0 hover:text-accent">
                <span className="w-16 font-mono text-[11px] uppercase text-ink-soft">{RESOURCE_KINDS.find((k) => k.id === r.kind)?.label || "Link"}</span>
                <span className="flex-1 font-semibold">{r.title}</span>
                {r.level && <span className="font-mono text-[11px] text-ink-soft">{levelOf(r.level).label}</span>}
                <ArrowUpRight size={15} />
              </a>
            ))}
          </Reveal>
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
  const visible = site.sections.filter((s) => s.visible && (s.id !== "resources" || resources.length));
  const num = (id) => String(visible.findIndex((s) => s.id === id) + 1).padStart(2, "0");
  const render = {
    classes: () => <ClassesSection classes={classes} loading={loading} preview={preview} n={num("classes")} />,
    trial: () => <TrialSection n={num("trial")} />,
    journey: () => <JourneySection n={num("journey")} />,
    resources: () => <ResourcesSection resources={resources} n={num("resources")} />,
    selfstudy: () => <SelfStudySection data={site.selfStudy} n={num("selfstudy")} />,
    faq: () => <FaqSection faq={site.faq} n={num("faq")} />,
  };
  return (
    <>
      <Hero site={site} classes={classes} preview={preview} />
      <Announcement a={site.announcement} />
      {visible.map((s) => <div key={s.id}>{render[s.id]?.()}</div>)}
    </>
  );
}

export default function Home() {
  const ctx = useSite();
  return <HomeView {...ctx} />;
}
