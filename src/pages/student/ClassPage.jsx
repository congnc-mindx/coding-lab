import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, FolderOpen, Lock, Presentation, Rocket } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { useSite } from "../../hooks/useSite";
import { pushRecent } from "../../hooks/usePrefs";
import { api, track } from "../../lib/store";
import { CHECKPOINTS, groupStyle } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import { scheduleText } from "../../components/ClassCard";
import Reveal, { rise, stagger } from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { scrollToId } from "../../components/SmoothScroll";
import NotFound from "./NotFound";

function CheckpointCard({ cls, cp, progress }) {
  const a = cls.assignments?.[cp.id];
  const open = a?.examId && a.open;
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const passed = cp.session && progress.session > cp.session;
  const status = open ? "Đề đang mở" : a?.examId ? (when && !passed ? `Mở trong buổi · ${fmtDate(when)}` : "Mở trong buổi kiểm tra") : passed ? "Buổi này đã qua" : when ? `Dự kiến ${fmtDate(when)}` : "Chưa có lịch";
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-semibold text-ink-soft">{cp.session ? `B${String(cp.session).padStart(2, "0")}` : "TRIAL"}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-full ${open ? "bg-mint text-white" : "bg-cream text-ink-soft"}`}>{open ? <Check size={14} /> : <Lock size={13} />}</span>
      </div>
      <h3 className="mt-5 font-display text-xl font-bold">{cp.title}</h3>
      <p className="mt-0.5 text-sm text-ink-soft">{cp.label}</p>
      <p className={`mt-4 flex items-center gap-1 border-t border-line pt-3 text-sm font-semibold ${open ? "text-accent" : "text-ink-soft"}`}>
        {status}{open && <ArrowRight size={15} className="ml-auto" />}
      </p>
    </>
  );
  return (
    <motion.div variants={rise}>
      {open
        ? <Link to={`/lop/${cls.id}/de/${cp.id}`} className="chunk block h-full border-ink p-5 transition hover:-translate-y-0.5 hover:shadow-chunk-lg">{inner}</Link>
        : <div className="chunk h-full p-5">{inner}</div>}
    </motion.div>
  );
}

function LinkRow({ href, icon: Icon, title, desc, onClick }) {
  const ok = !!href;
  const body = (
    <>
      <Icon size={18} className="shrink-0 text-ink-soft" />
      <span className="font-semibold">{title}</span>
      <span className="hidden flex-1 truncate text-sm text-ink-soft sm:block">{ok ? desc : "Thầy sẽ cập nhật sớm"}</span>
      {ok ? <ArrowUpRight size={17} className="ml-auto shrink-0 transition group-hover:text-accent" /> : <span className="ml-auto font-mono text-xs text-ink-soft">sắp có</span>}
    </>
  );
  return ok
    ? <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className="group flex items-center gap-3 border-t border-line px-5 py-4 transition first:border-0 hover:bg-paper">{body}</a>
    : <div className="flex items-center gap-3 border-t border-line px-5 py-4 opacity-60 first:border-0">{body}</div>;
}

export default function ClassPage() {
  const { id } = useParams();
  const { resources, classes } = useSite();
  const cached = classes.find((c) => c.id === id);
  const { data: fetched, loading } = useAsync(() => (cached ? Promise.resolve(cached) : api.getPublicClass(id)), [id, !!cached]);
  const cls = cached || fetched;
  useEffect(() => { if (cls) { pushRecent(cls); track("view_class", cls.id); document.title = `Lớp ${cls.code}`; } }, [cls]);
  if (!cls && loading) return <div className="py-24"><Spinner /></div>;
  if (!cls) return <NotFound text="Không tìm thấy lớp này, hoặc lớp chưa mở trên trang." />;

  const g = groupStyle(cls.group); const p = estimateSession(cls);
  const cps = CHECKPOINTS.filter((c) => c.id !== "trial" || cls.assignments?.trial);
  const extra = resources.filter((r) => r.group === cls.group && (!r.level || r.level === cls.level));
  const pct = p.finished ? 100 : Math.round((Math.min(p.session, p.total) / p.total) * 100);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6">
      <Link to="/" className="no-print inline-flex items-center gap-1.5 font-mono text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> tất cả lớp</Link>

      <section className="mt-6 flex flex-wrap items-end gap-6 border-b border-line pb-8">
        <GroupEmoji group={cls.group} size={64} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">{cls.group}<LevelPill level={cls.level} /></div>
          <h1 className="mt-1 font-mono text-5xl font-semibold tracking-tight">{cls.code}</h1>
          <p className="mt-2 font-mono text-sm text-ink-soft">{[cls.campus, scheduleText(cls), cls.startDate && `KG ${new Date(cls.startDate).toLocaleDateString("vi-VN")}`].filter(Boolean).join("  ·  ")}</p>
        </div>
        <div className="w-full sm:w-56">
          <div className="flex justify-between font-mono text-xs text-ink-soft"><span>Tiến độ</span><span>{p.finished ? "xong" : `buổi ~${p.session}/${p.total}`}</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream">
            <motion.div className="h-full rounded-full" style={{ background: g.color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: "easeOut" }} />
          </div>
        </div>
      </section>

      {cls.noteForStudents && (
        <div className="mt-6 flex gap-3 rounded-xl border-l-4 border-sun bg-sun/15 px-4 py-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-soft">Thầy nhắn</span>
          <p className="font-medium">{cls.noteForStudents}</p>
        </div>
      )}

      <Reveal className="mt-10"><p className="kicker">01 — Kiểm tra</p><h2 className="mt-2 font-display text-2xl font-extrabold">Đề checkpoint</h2></Reveal>
      <motion.div variants={stagger} initial="hidden" animate="show" className={`mt-4 grid gap-3 sm:grid-cols-2 ${cps.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {cps.map((cp) => <CheckpointCard key={cp.id} cls={cls} cp={cp} progress={p} />)}
      </motion.div>

      <Reveal className="mt-12"><p className="kicker">02 — Tài liệu</p><h2 className="mt-2 font-display text-2xl font-extrabold">Bài học & tài nguyên</h2></Reveal>
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
        <LinkRow href={cls.slidesUrl} icon={Presentation} title="Slide bài học" desc="Xem lại các buổi đã học" onClick={() => track("click_slides", cls.id)} />
        <LinkRow href={cls.productUrl} icon={Rocket} title="Sản phẩm cuối khoá" desc="Dự án cuối khoá của lớp" onClick={() => track("click_product", cls.id)} />
        <LinkRow href={cls.resourceUrl} icon={FolderOpen} title="Tài nguyên môn học" desc="File mẫu, hình ảnh, âm thanh" onClick={() => track("click_resource", cls.id)} />
        {extra.map((r) => <LinkRow key={r.id} href={r.url} icon={FolderOpen} title={r.title} desc={`Tài liệu chung môn ${cls.group}`} onClick={() => track("click_resource", cls.id)} />)}
      </div>

      <Reveal className="no-print mt-10">
        <p className="max-w-2xl border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-soft">
          <b className="text-ink">Thầy dặn:</b> trước mỗi checkpoint, mở lại slide 2 buổi gần nhất và tự làm lại một bài cũ mà không nhìn code. Bí chỗ nào thì xem mục{" "}
          <Link to="/" onClick={() => setTimeout(() => scrollToId("selfstudy"), 60)} className="font-semibold text-accent underline underline-offset-2">Tự học thêm</Link>.
        </p>
      </Reveal>
    </div>
  );
}
