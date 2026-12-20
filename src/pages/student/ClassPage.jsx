import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, FolderOpen, Lock, BookOpen, Rocket, Trophy } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { useSite } from "../../hooks/useSite";
import { pushRecent } from "../../hooks/usePrefs";
import { api, track } from "../../lib/store";
import { CLASS_CHECKPOINTS, groupStyle } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import { scheduleText } from "../../components/ClassCard";
import Reveal, { rise, stagger } from "../../components/Reveal";
import Spinner from "../../components/Spinner";
import { scrollToId } from "../../components/SmoothScroll";
import NotFound from "./NotFound";
import { isOpenNow } from "../../lib/assign";
import { isRobotics } from "../../lib/subjects";
import { SHOWDOWN_URL, hasPresentation, withPreset } from "../../lib/presets";

function CheckpointCard({ cls, cp, progress }) {
  const a = cls.assignments?.[cp.id];
  const open = isOpenNow(a);
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const passed = cp.session && progress.session > cp.session;
  const status = open ? "Đề đang mở" : a?.examId ? (when && !passed ? `Mở trong buổi · ${fmtDate(when)}` : "Mở trong buổi kiểm tra") : passed ? "Buổi này đã qua" : when ? `Dự kiến ${fmtDate(when)}` : "Chưa có lịch";
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <span className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold text-white" style={{ background: cp.color }}>{`B${String(cp.session).padStart(2, "0")}`}</span>
        <span className={`grid h-7 w-7 place-items-center rounded-full ${open ? "bg-mint text-white" : "bg-cream text-ink-soft"}`}>{open ? <Check size={14} /> : <Lock size={13} />}</span>
      </div>
      <h3 className="mt-5 font-display text-xl font-bold" style={{ color: cp.color }}>{cp.title}</h3>
      <p className="mt-0.5 text-sm text-ink-soft">{cp.label}</p>
      <p className={`mt-4 flex items-center gap-1 border-t border-line pt-3 text-sm font-semibold ${open ? "text-accent" : "text-ink-soft"}`}>
        {status}{open && <ArrowRight size={15} className="ml-auto" />}
      </p>
    </>
  );
  return (
    <motion.div variants={rise}>
      {open
        ? <Link to={`/lop/${cls.id}/de/${cp.id}`} className="chunk block h-full border-t-4 p-5 transition hover:-translate-y-0.5 hover:shadow-chunk-lg" style={{ borderColor: cp.color }}>{inner}</Link>
        : <div className="chunk h-full border-t-4 p-5" style={{ borderTopColor: cp.color }}>{inner}</div>}
    </motion.div>
  );
}

function Ext({ href, label, onClick }) {
  if (!href) return <span className="text-ink-soft/50">—</span>;
  return <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">{label}<ArrowUpRight size={13} /></a>;
}

function ProjectsTable({ cls, students, present }) {
  const rows = students.filter((r) => r.name);
  return (
    <section className="mt-12">
      <Reveal><p className="kicker">03 — Cuối khoá</p><h2 className="mt-2 font-display text-2xl font-extrabold">{present ? "Sản phẩm & thứ tự thuyết trình" : "Sản phẩm cuối khoá"}</h2></Reveal>
      {!present && (
        <a href={SHOWDOWN_URL} target="_blank" rel="noreferrer" className="group mt-4 flex items-center gap-4 rounded-xl border border-ink bg-ink px-5 py-4 text-white transition hover:bg-accent hover:border-accent">
          <Trophy size={22} className="shrink-0" />
          <div className="min-w-0 flex-1"><p className="font-display text-lg font-bold">Coding Showdown Arena</p><p className="text-sm text-white/70">Môn này không thuyết trình, thi đấu cuối khoá trên Coding Showdown.</p></div>
          <ArrowUpRight size={20} className="shrink-0 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      )}
      {rows.length > 0 ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
          <table className="w-full text-left text-sm">
            <thead className="hidden border-b border-line bg-paper font-mono text-[11px] uppercase tracking-wide text-ink-soft sm:table-header-group">
              <tr>{present && <th className="w-16 px-4 py-2.5">Lượt</th>}<th className="px-4 py-2.5">Học sinh</th><th className="px-4 py-2.5">Tên sản phẩm</th><th className="px-4 py-2.5">Bài thuyết trình</th><th className="px-4 py-2.5">Sản phẩm</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className="grid grid-cols-[3rem_1fr] gap-x-2 border-t border-line px-4 py-3 first:border-0 sm:table-row sm:px-0 sm:py-0">
                  <td className={`row-span-3 font-mono font-semibold text-accent sm:px-4 sm:py-3 ${present ? "" : "sm:hidden"}`}>{String(i + 1).padStart(2, "0")}</td>
                  <td className="font-semibold sm:px-4 sm:py-3">{r.name}</td>
                  <td className="text-ink-soft sm:px-4 sm:py-3 sm:text-ink">{r.product || "—"}</td>
                  <td className="hidden sm:table-cell sm:px-4 sm:py-3"><Ext href={r.slidesUrl} label="Mở bài thuyết trình" onClick={() => track("click_slides", cls.id)} /></td>
                  <td className="hidden sm:table-cell sm:px-4 sm:py-3"><Ext href={r.productUrl} label="Xem sản phẩm" onClick={() => track("click_product", cls.id)} /></td>
                  <td className="col-start-2 mt-1 flex gap-4 sm:hidden">
                    <Ext href={r.slidesUrl} label="Thuyết trình" onClick={() => track("click_slides", cls.id)} />
                    <Ext href={r.productUrl} label="Sản phẩm" onClick={() => track("click_product", cls.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-line px-5 py-6 text-center text-sm text-ink-soft">Danh sách học sinh sẽ có sau bài checkpoint 1 (học sinh ghi tên khi làm bài).</p>
      )}
    </section>
  );
}

function TeamsSection({ teams }) {
  const list = (teams || []).filter((t) => t.members?.length);
  return (
    <>
      <Reveal className="mt-12"><p className="kicker">03 — Cuối khoá</p><h2 className="mt-2 font-display text-2xl font-extrabold">Các nhóm cuối khoá</h2></Reveal>
      {!list.length ? (
        <p className="mt-4 rounded-xl border border-dashed border-line px-5 py-8 text-center text-sm text-ink-soft">Danh sách nhóm sẽ có vào cuối khoá.</p>
      ) : (
        <motion.div variants={stagger} initial="hidden" animate="show" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t, i) => (
            <motion.div key={t.id} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }} className="chunk p-5">
              <div className="flex items-baseline gap-3 border-b border-line pb-3">
                <span className="font-mono text-sm font-semibold text-accent">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="flex-1 truncate font-display text-xl font-bold">{t.name}</h3>
                <span className="font-mono text-xs text-ink-soft">{t.members.length} bạn</span>
              </div>
              <ul className="mt-3 space-y-1.5">
                {t.members.map((m) => <li key={m} className="text-[15px]">{m}</li>)}
              </ul>
            </motion.div>
          ))}
        </motion.div>
      )}
    </>
  );
}

function LinkRow({ href, icon: Icon, title, desc, onClick }) {
  const ok = !!href;
  const body = (
    <>
      <Icon size={18} className="shrink-0 text-ink-soft" />
      <span className="font-semibold">{title}</span>
      <span className="hidden flex-1 truncate text-sm text-ink-soft sm:block">{ok ? desc : "Sẽ cập nhật sớm"}</span>
      {ok ? <ArrowUpRight size={17} className="ml-auto shrink-0 transition group-hover:text-accent" /> : <span className="ml-auto font-mono text-xs text-ink-soft">sắp có</span>}
    </>
  );
  return ok
    ? <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className="group flex items-center gap-3 border-t border-line px-5 py-4 transition first:border-0 hover:bg-paper">{body}</a>
    : <div className="flex items-center gap-3 border-t border-line px-5 py-4 opacity-60 first:border-0">{body}</div>;
}

export default function ClassPage() {
  const { id } = useParams();
  const { resources, classes, presets } = useSite();
  const cached = classes.find((c) => c.id === id);
  const { data: fetched, loading } = useAsync(() => (cached ? Promise.resolve(cached) : api.getPublicClass(id)), [id, !!cached]);
  const raw = cached || fetched;
  const cls = raw ? withPreset(raw, presets) : null;
  const { data: students } = useAsync(() => api.listStudents(id), [id]);
  useEffect(() => { if (cls) { pushRecent(cls); track("view_class", cls.id); document.title = `Lớp ${cls.code}`; } }, [cls?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cls && loading) return <div className="py-24"><Spinner /></div>;
  if (!cls) return <NotFound text="Không tìm thấy lớp này, hoặc lớp chưa mở trên trang." />;

  const g = groupStyle(cls.group); const p = estimateSession(cls);
  const cps = CLASS_CHECKPOINTS;
  const robot = isRobotics(cls);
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
          <div className="flex justify-between font-mono text-xs text-ink-soft"><span>Tiến độ</span><span>{p.finished ? "xong" : `buổi ${p.session}/${p.total}`}</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream">
            <motion.div className="h-full rounded-full" style={{ background: g.color }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: "easeOut" }} />
          </div>
        </div>
      </section>

      {cls.noteForStudents && (
        <div className="mt-6 flex gap-3 rounded-xl border-l-4 border-sun bg-sun/15 px-4 py-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-soft">Lưu ý</span>
          <p className="font-medium">{cls.noteForStudents}</p>
        </div>
      )}

      <Reveal className="mt-10"><p className="kicker">01 — Kiểm tra</p><h2 className="mt-2 font-display text-2xl font-extrabold">Đề checkpoint</h2></Reveal>
      <motion.div variants={stagger} initial="hidden" animate="show" className={`mt-4 grid gap-3 sm:grid-cols-2 ${cps.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {cps.map((cp) => <CheckpointCard key={cp.id} cls={cls} cp={cp} progress={p} />)}
      </motion.div>

      <Reveal className="mt-12"><p className="kicker">02 — Tài liệu</p><h2 className="mt-2 font-display text-2xl font-extrabold">{robot ? "Tài nguyên môn học" : "Bài học & tài nguyên"}</h2></Reveal>
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
        {!robot && <LinkRow href={cls.slidesUrl} icon={BookOpen} title="Sách bài học" desc="Nội dung các buổi đã học" onClick={() => track("click_slides", cls.id)} />}
        {!robot && <LinkRow href={cls.productUrl} icon={Rocket} title="Sản phẩm tham khảo" desc="Bài của các khoá trước, xem để lấy ý tưởng" onClick={() => track("click_product", cls.id)} />}
        <LinkRow href={cls.resourceUrl} icon={FolderOpen} title="Tài nguyên môn học" desc="File mẫu, hình ảnh, âm thanh" onClick={() => track("click_resource", cls.id)} />
        {extra.map((r) => <LinkRow key={r.id} href={r.url} icon={FolderOpen} title={r.title} desc={`Tài liệu chung môn ${cls.group}`} onClick={() => track("click_resource", cls.id)} />)}
      </div>

      {robot ? <TeamsSection teams={cls.teams} /> : <ProjectsTable cls={cls} students={students || []} present={hasPresentation(cls, presets)} />}

      <Reveal className="no-print mt-10">
        <p className="max-w-2xl border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-soft">
          <b className="text-ink">Dặn dò:</b> {robot ? "trước mỗi checkpoint, ôn lại các bài lắp ráp và lập trình gần nhất, tự làm lại một bài mà không nhìn hướng dẫn." : "trước mỗi checkpoint, xem lại sách bài học 2 buổi gần nhất và tự làm lại một bài cũ mà không nhìn code."} Bí chỗ nào thì xem mục{" "}
          <Link to="/" onClick={() => setTimeout(() => scrollToId("selfstudy"), 60)} className="font-semibold text-accent underline underline-offset-2">Tự học thêm</Link>.
        </p>
      </Reveal>
    </div>
  );
}
