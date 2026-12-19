import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, CalendarClock, Clock, ExternalLink, FolderOpen, Lightbulb, Lock, MapPin, Presentation, Rocket, Unlock } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { useSite } from "../../hooks/useSite";
import { pushRecent } from "../../hooks/usePrefs";
import { api, track } from "../../lib/store";
import { CHECKPOINTS, groupStyle, levelOf } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import { scheduleText } from "../../components/ClassCard";
import Reveal, { rise, stagger } from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { scrollToId } from "../../components/SmoothScroll";
import NotFound from "./NotFound";

function Ring({ value, total, color }) {
  const r = 34; const c = 2 * Math.PI * r; const pct = Math.min(value / total, 1);
  return (
    <div className="relative grid h-24 w-24 place-items-center">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="white" stroke="#1E1B3A" strokeOpacity=".1" strokeWidth="8" />
        <motion.circle cx="40" cy="40" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 1.2, ease: "easeOut", delay: 0.2 }} />
      </svg>
      <div className="relative text-center leading-none">
        <div className="font-display text-2xl font-extrabold">{value}<span className="text-sm text-ink-soft">/{total}</span></div>
        <div className="text-[10px] font-semibold text-ink-soft">buổi</div>
      </div>
    </div>
  );
}

function CheckpointCard({ cls, cp, progress }) {
  const a = cls.assignments?.[cp.id];
  const open = a?.examId && a.open;
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const passed = cp.session && progress.session > cp.session;
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <span className="font-display text-2xl font-extrabold">{cp.label}</span>
        <motion.span animate={open ? { rotate: [0, -12, 12, 0] } : {}} transition={{ repeat: Infinity, repeatDelay: 2.4, duration: 0.6 }}
          className={`grid h-10 w-10 place-items-center rounded-xl border-2 border-ink ${open ? "bg-mint" : "bg-cream"}`}>
          {open ? <Unlock size={18} /> : <Lock size={18} />}
        </motion.span>
      </div>
      <p className="mt-1 text-sm text-ink-soft">{cp.hint}</p>
      <div className="mt-4 text-sm font-semibold">
        {open ? <span className="inline-flex items-center gap-1 text-violet">Đề đã mở · Vào làm bài <Rocket size={15} /></span>
          : a?.examId ? <span className="text-ink-soft">Đề sẽ mở trong buổi kiểm tra{when && !passed ? ` · dự kiến ${fmtDate(when)}` : ""}</span>
            : <span className="text-ink-soft">{passed ? "Buổi này đã qua" : when ? `Dự kiến ${fmtDate(when)}` : "Chưa có lịch"}</span>}
      </div>
    </>
  );
  return (
    <motion.div variants={rise} whileHover={open ? { y: -6, rotate: -0.8 } : {}}>
      {open ? (
        <Link to={`/lop/${cls.id}/de/${cp.id}`} className="chunk block h-full bg-gradient-to-br from-white to-mint/20 p-5 transition-shadow hover:shadow-chunk-lg">{inner}</Link>
      ) : <div className="chunk h-full p-5 opacity-90">{inner}</div>}
    </motion.div>
  );
}

function LinkTile({ href, icon: Icon, title, desc, color, onClick }) {
  const ok = !!href;
  const body = (
    <>
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border-2 border-ink ${color}`}><Icon size={22} /></span>
      <div className="min-w-0 flex-1">
        <div className="font-display text-xl font-bold leading-tight">{title}</div>
        <div className="truncate text-sm text-ink-soft">{ok ? desc : "Thầy cô sẽ cập nhật sớm"}</div>
      </div>
      {ok && <ExternalLink size={18} className="shrink-0" />}
    </>
  );
  return ok ? (
    <motion.a variants={rise} whileHover={{ y: -4 }} href={href} target="_blank" rel="noreferrer" onClick={onClick} className="chunk flex items-center gap-4 p-4 transition-shadow hover:shadow-chunk-lg">{body}</motion.a>
  ) : <motion.div variants={rise} className="chunk flex items-center gap-4 p-4 opacity-60">{body}</motion.div>;
}

export default function ClassPage() {
  const { id } = useParams();
  const { resources } = useSite();
  const { data: cls, loading } = useAsync(() => api.getPublicClass(id), [id]);
  useEffect(() => { if (cls) { pushRecent(cls); track("view_class", cls.id); document.title = `Lớp ${cls.code}`; } }, [cls]);
  if (loading) return <div className="py-24"><Spinner /></div>;
  if (!cls || !cls.published) return <NotFound text="Không tìm thấy lớp này, hoặc lớp chưa được mở trên trang." />;

  const g = groupStyle(cls.group); const lv = levelOf(cls.level); const p = estimateSession(cls);
  const cps = CHECKPOINTS.filter((c) => c.id !== "trial" || cls.assignments?.trial);
  const extra = resources.filter((r) => r.group === cls.group && (!r.level || r.level === cls.level));

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6">
      <Link to="/" className="no-print inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-sm font-semibold text-ink-soft hover:bg-white"><ArrowLeft size={16} /> Tất cả lớp</Link>
      <motion.section initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}
        className="chunk relative mt-3 overflow-hidden p-6 sm:p-8" style={{ background: `linear-gradient(135deg, ${lv.soft}, white 60%)` }}>
        <motion.div className="pointer-events-none absolute -right-10 -top-16 text-[11rem] opacity-15" animate={{ rotate: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 6 }}>{g.emoji}</motion.div>
        <div className="relative flex flex-wrap items-center gap-5">
          <GroupEmoji group={cls.group} size={68} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-soft">{cls.group} <LevelPill level={cls.level} /></div>
            <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight sm:text-6xl">{cls.code}</h1>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
              {cls.campus && <span className="flex items-center gap-1"><MapPin size={14} />{cls.campus}</span>}
              {scheduleText(cls) && <span className="flex items-center gap-1"><Clock size={14} />{scheduleText(cls)}</span>}
              {cls.startDate && <span className="flex items-center gap-1"><CalendarClock size={14} />Khai giảng {new Date(cls.startDate).toLocaleDateString("vi-VN")}</span>}
            </div>
          </div>
          <Ring value={p.finished ? p.total : p.session} total={p.total} color={g.color} />
        </div>
        {cls.noteForStudents && <div className="relative mt-5 rounded-xl border-2 border-ink bg-sun/80 px-4 py-3 font-semibold">📌 {cls.noteForStudents}</div>}
      </motion.section>

      <Reveal className="mt-10"><h2 className="font-display text-3xl font-extrabold">Đề checkpoint</h2></Reveal>
      <motion.div variants={stagger} initial="hidden" animate="show" className={`mt-4 grid gap-4 sm:grid-cols-2 ${cps.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {cps.map((cp) => <CheckpointCard key={cp.id} cls={cls} cp={cp} progress={p} />)}
      </motion.div>

      <Reveal className="mt-10"><h2 className="font-display text-3xl font-extrabold">Bài học & tài nguyên</h2></Reveal>
      <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }} className="mt-4 grid gap-4 md:grid-cols-3">
        <LinkTile href={cls.slidesUrl} icon={Presentation} title="Slide bài học" desc="Xem lại bài đã học trên lớp" color="bg-sky" onClick={() => track("click_slides", cls.id)} />
        <LinkTile href={cls.productUrl} icon={Rocket} title="Sản phẩm cuối khoá" desc="Dự án tốt nghiệp của lớp" color="bg-pink" onClick={() => track("click_product", cls.id)} />
        <LinkTile href={cls.resourceUrl} icon={FolderOpen} title="Tài nguyên môn học" desc="Hình ảnh, âm thanh, file mẫu" color="bg-mint" onClick={() => track("click_resource", cls.id)} />
      </motion.div>
      {extra.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {extra.map((r) => (
            <a key={r.id} href={r.url} target="_blank" rel="noreferrer" onClick={() => track("click_resource", cls.id)} className="chunk-sm inline-flex items-center gap-2 px-3 py-1.5 text-sm font-semibold hover:bg-cream">
              <ExternalLink size={14} /> {r.title}
            </a>
          ))}
        </div>
      )}

      <Reveal className="no-print mt-10">
        <div className="chunk flex w-full items-center gap-4 bg-cream p-4">
          <Lightbulb className="shrink-0 text-violet" />
          <span className="text-sm leading-relaxed"><b>Mẹo ôn bài:</b> trước mỗi checkpoint, mở lại slide 2 buổi gần nhất và tự làm lại một bài cũ không nhìn code. Bí chỗ nào thì ghé <Link to="/" onClick={() => setTimeout(() => scrollToId("selfstudy"), 450)} className="font-bold text-violet underline">Góc tự học thêm</Link> xem mấy mẹo ngắn nhé.</span>
        </div>
      </Reveal>
    </div>
  );
}
