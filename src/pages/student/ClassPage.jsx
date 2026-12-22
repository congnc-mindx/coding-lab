import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
import { toast } from "../../components/Toaster";
import { scrollToId } from "../../components/SmoothScroll";
import NotFound from "./NotFound";
import { isOpenNow, LOBBY_BEFORE } from "../../lib/assign";
import { isRobotics } from "../../lib/subjects";
import { SHOWDOWN_URL, hasPresentation, withPreset } from "../../lib/presets";

function CheckpointCard({ cls, cp, progress }) {
  const a = cls.assignments?.[cp.id];
  const open = isOpenNow(a);
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const passed = cp.session && progress.session > cp.session;
  const startAt = a?.openAt ? a.openAt + LOBBY_BEFORE * 60000 : null;
  const hm = (t) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const status = open ? "Vào phòng làm bài" : a?.examId && startAt && startAt > Date.now() && cls.startTime ? `Mở lúc ${hm(a.openAt)} · ${fmtDate(new Date(startAt))}` : a?.examId ? (when && !passed ? `Mở trong buổi · ${fmtDate(when)}` : "Mở trong buổi kiểm tra") : passed ? "Buổi này đã qua" : when ? `Dự kiến ${fmtDate(when)}` : "Chưa có lịch";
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

const fmt10 = (v) => (v === undefined || v === null ? null : Number.isInteger(v) ? String(v) : v.toFixed(1));
const total10 = (r) => { const v = CLASS_CHECKPOINTS.map((c) => r.scores?.[c.id]).filter((x) => typeof x === "number"); return v.length ? v.reduce((t, x) => t + x, 0) : null; };

function ScoreCells({ r }) {
  return CLASS_CHECKPOINTS.map((c) => {
    const v = fmt10(r.scores?.[c.id]);
    return <td key={c.id} className="px-3 py-3 text-center font-mono text-sm">{v ? <span style={{ color: c.color }} className="font-semibold">{v}</span> : <span className="text-ink-soft/40">—</span>}</td>;
  });
}
const ScoreHead = () => CLASS_CHECKPOINTS.map((c) => <th key={c.id} className="px-3 py-2.5 text-center" style={{ color: c.color }}>B{c.session}</th>);

// Môn không thuyết trình: bảng điểm các checkpoint, xếp hạng theo tổng điểm giảm dần.
function RankTable({ rows }) {
  const list = [...rows].sort((a, b) => (total10(b) ?? -1) - (total10(a) ?? -1) || (a.order || 999) - (b.order || 999));
  let rank = 0; let prev = null;
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-wide text-ink-soft">
          <tr><th className="w-16 px-4 py-2.5">Hạng</th><th className="px-4 py-2.5">Học sinh</th><ScoreHead /><th className="px-4 py-2.5 text-right">Tổng</th></tr>
        </thead>
        <tbody>
          {list.map((r, i) => {
            const t = total10(r);
            if (t !== prev) { rank = i + 1; prev = t; }
            const medal = t !== null && rank <= 3 ? ["#E8B10E", "#A7A9AE", "#C97B43"][rank - 1] : null;
            return (
              <tr key={r.id} className="border-t border-line first:border-0">
                <td className="px-4 py-3">{t === null ? <span className="font-mono text-ink-soft/40">—</span> : <span className="grid h-7 w-7 place-items-center rounded-full font-mono text-xs font-bold" style={medal ? { background: medal, color: "#fff" } : { background: "var(--color-cream)" }}>{rank}</span>}</td>
                <td className="px-4 py-3 font-semibold">{r.name}</td>
                <ScoreCells r={r} />
                <td className="px-4 py-3 text-right font-mono font-bold">{t === null ? "—" : fmt10(t)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ProjectsTable({ cls, students, present }) {
  const rows = students.filter((r) => r.name);
  if (!present) return (
    <section className="mt-12">
      <Reveal><p className="kicker">03 — Cuối khoá</p><h2 className="mt-2 font-display text-2xl font-extrabold">Bảng điểm & xếp hạng</h2></Reveal>
      <a href={SHOWDOWN_URL} target="_blank" rel="noreferrer" className="group mt-4 flex items-center gap-4 rounded-xl border border-ink bg-ink px-5 py-4 text-white transition hover:border-accent hover:bg-accent">
        <Trophy size={22} className="shrink-0" />
        <div className="min-w-0 flex-1"><p className="font-display text-lg font-bold">Coding Showdown Arena</p><p className="text-sm text-white/70">Môn này không thuyết trình, thi đấu cuối khoá trên Coding Showdown.</p></div>
        <ArrowUpRight size={20} className="shrink-0 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </a>
      {rows.length ? <RankTable rows={rows} /> : <p className="mt-4 rounded-xl border border-dashed border-line px-5 py-6 text-center text-sm text-ink-soft">Bảng điểm sẽ có sau bài checkpoint 1.</p>}
      <p className="mt-2 font-mono text-xs text-ink-soft">Điểm thang 10, tự chấm khi nộp bài; câu tự luận được chấm thêm sau.</p>
    </section>
  );
  return (
    <section className="mt-12">
      <Reveal><p className="kicker">03 — Cuối khoá</p><h2 className="mt-2 font-display text-2xl font-extrabold">Sản phẩm & thứ tự thuyết trình</h2></Reveal>
      {rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-wide text-ink-soft">
              <tr><th className="w-16 px-4 py-2.5">Lượt</th><th className="px-4 py-2.5">Học sinh</th><th className="px-4 py-2.5">Tên sản phẩm</th><th className="px-4 py-2.5">Bài thuyết trình</th><th className="px-4 py-2.5">Sản phẩm</th><ScoreHead /></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className="border-t border-line first:border-0">
                  <td className="px-4 py-3 font-mono font-semibold text-accent">{String(i + 1).padStart(2, "0")}</td>
                  <td className="px-4 py-3 font-semibold">{r.name}</td>
                  <td className="px-4 py-3">{r.product || <span className="text-ink-soft/50">—</span>}</td>
                  <td className="px-4 py-3"><Ext href={r.slidesUrl} label="Mở" onClick={() => track("click_slides", cls.id)} /></td>
                  <td className="px-4 py-3"><Ext href={r.productUrl} label="Xem" onClick={() => track("click_product", cls.id)} /></td>
                  <ScoreCells r={r} />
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

function TeamsSection({ cls, teams }) {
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
              {t.examId && (() => {
                const open = isOpenNow({ examId: t.examId, openAt: t.openAt, closeAt: t.closeAt });
                const c = CLASS_CHECKPOINTS.find((x) => x.id === "s14");
                return (
                  <div className="mt-4 border-t border-line pt-3">
                    <p className="font-mono text-[11px] uppercase tracking-wide" style={{ color: c?.color }}>Đề buổi 14</p>
                    <p className="mt-0.5 font-semibold">{t.examTitle || "Đề của nhóm"}</p>
                    {open
                      ? <Link to={`/lop/${cls.id}/de/s14-${t.id}`} className="btn btn-primary mt-3 w-full !py-2 text-sm">Làm đề của nhóm <ArrowRight size={15} /></Link>
                      : <p className="mt-1 text-xs text-ink-soft">Đề mở trong buổi 14{t.openAt ? ` · ${fmtDate(new Date(t.openAt))}` : ""}</p>}
                  </div>
                );
              })()}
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
  const { data: fetched, loading } = useAsync(() => (cached ? Promise.resolve(cached) : api.resolveClass(id)), [id, !!cached]);
  const nav = useNavigate();
  // Dấu trang lớp cũ: lớp đã lên khoá thì chuyển sang lớp mới.
  useEffect(() => {
    if (fetched && fetched.id !== id) { pushRecent(fetched, id); toast.info(`Lớp đã lên khoá mới: ${fetched.code}`); nav(`/lop/${fetched.id}`, { replace: true }); }
  }, [fetched, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const raw = cached || (fetched?.id === id ? fetched : null);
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
      <Link to="/" className="no-print inline-flex items-center gap-1.5 font-mono text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> trang chủ</Link>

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

      {robot ? <TeamsSection cls={cls} teams={cls.teams} /> : <ProjectsTable cls={cls} students={students || []} present={hasPresentation(cls, presets)} />}

      <Reveal className="no-print mt-10">
        <p className="max-w-2xl border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-soft">
          <b className="text-ink">Dặn dò:</b> {robot ? "trước mỗi checkpoint, ôn lại các bài lắp ráp và lập trình gần nhất, tự làm lại một bài mà không nhìn hướng dẫn." : "trước mỗi checkpoint, xem lại sách bài học 2 buổi gần nhất và tự làm lại một bài cũ mà không nhìn code."} Bí chỗ nào thì xem mục{" "}
          <Link to="/" onClick={() => setTimeout(() => scrollToId("selfstudy"), 60)} className="font-semibold text-accent underline underline-offset-2">Tự học thêm</Link>.
        </p>
      </Reveal>
    </div>
  );
}
