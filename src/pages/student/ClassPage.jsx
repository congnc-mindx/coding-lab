import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, BellRing, Check, CircleCheck, FolderOpen, Link2, Lock, BookOpen, Presentation, Rocket, Trophy, X } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { useSite } from "../../hooks/useSite";
import { pushRecent } from "../../hooks/usePrefs";
import useWake from "../../hooks/useWake";
import { api, track } from "../../lib/store";
import { CLASS_CHECKPOINTS, groupStyle } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { GroupEmoji, LevelPill } from "../../components/Badges";
import { scheduleText } from "../../components/ClassCard";
import Reveal, { rise, stagger } from "../../components/Reveal";
import SessionTimeline from "../../components/SessionTimeline";
import SlidesLinkModal from "../../components/SlidesLinkModal";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import { scrollToId } from "../../components/SmoothScroll";
import NotFound from "./NotFound";
import { isOpenNow, teamAssignment } from "../../lib/assign";
import { isRobotics } from "../../lib/subjects";
import { GUIDE_PATH, SHOWDOWN_URL, finalUnlocked, hasPresentation, outcomesOf, withPreset } from "../../lib/presets";

// Đã xem thông báo mở phần buổi 14 chưa (nhớ theo từng lớp trên máy học sinh).
const seenKey = (id) => `lm-final-seen-${id}`;
const isSeen = (id) => { try { return localStorage.getItem(seenKey(id)) === "1"; } catch { return true; } };
const markSeen = (id) => { try { localStorage.setItem(seenKey(id), "1"); } catch { /* bỏ qua */ } };

// Nhớ lớp cũ đã dẫn tới lớp mới, để mở lại lớp mới trước ngày khai giảng.
const fromKey = (id) => `lm-from:${id}`;
const cameFrom = (id) => { try { return localStorage.getItem(fromKey(id)); } catch { return null; } };
const rememberFrom = (id, old) => { try { localStorage.setItem(fromKey(id), old); } catch { /* chế độ riêng tư: lần sau mở lại từ link cũ */ } };

function LoadError({ text = "Chưa kết nối được máy chủ.", onRetry }) {
  return (
    <div className="chunk mx-auto mt-10 max-w-md p-6 text-center">
      <p className="font-display text-lg font-bold">{text}</p>
      <p className="mt-1 text-sm text-ink-soft">Kiểm tra mạng rồi thử lại.</p>
      <button type="button" onClick={onRetry} className="btn btn-ghost mt-4">Thử lại</button>
    </div>
  );
}

function CheckpointCard({ cls, cp, progress, final }) {
  const a = cls.assignments?.[cp.id];
  useWake([a?.openAt, a?.closeAt]);
  const open = isOpenNow(a);
  if (final && !open) {
    const when = dateOfSession(cls, cp.session);
    return (
      <motion.div variants={rise}>
        <button type="button" onClick={final.go} className="chunk relative block h-full w-full border-t-4 p-5 text-left transition hover:-translate-y-0.5 hover:shadow-chunk-lg" style={{ borderColor: cp.color }}>
          {final.fresh && <span className="absolute right-3 top-3 rounded-full bg-accent px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">Mới</span>}
          <div className="flex items-center justify-between">
            <span className="rounded-md px-2 py-0.5 font-mono text-xs font-semibold text-white" style={{ background: cp.color }}>{`B${String(cp.session).padStart(2, "0")}`}</span>
            {!final.fresh && <span className="grid h-7 w-7 place-items-center rounded-full bg-mint text-white"><Presentation size={14} /></span>}
          </div>
          <h3 className="mt-5 font-display text-xl font-bold" style={{ color: cp.color }}>Thuyết trình</h3>
          <p className="mt-0.5 text-sm text-ink-soft">Sản phẩm cuối khoá{when ? ` · ${fmtDate(when)}` : ""}</p>
          <p className="mt-4 flex items-center gap-1 border-t border-line pt-3 text-sm font-semibold text-accent">Xem yêu cầu & thứ tự <ArrowRight size={15} className="ml-auto" /></p>
        </button>
      </motion.div>
    );
  }
  const when = cp.session ? dateOfSession(cls, cp.session) : null;
  const passed = cp.session && progress.session > cp.session;
  const hm = (t) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const status = open ? "Vào phòng làm bài" : a?.examId && a.openAt > Date.now() && cls.startTime ? `Mở lúc ${hm(a.openAt)} · ${fmtDate(new Date(a.openAt))}` : a?.examId ? (when && !passed ? `Mở trong buổi · ${fmtDate(when)}` : "Mở trong buổi kiểm tra") : passed ? "Buổi này đã qua" : when ? `Dự kiến ${fmtDate(when)}` : "Chưa có lịch";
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

function ProjectsTable({ cls, students, present, onProject }) {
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
  return <FinalSection cls={cls} rows={rows} onProject={onProject} />;
}

// Buổi 14: thuyết trình sản phẩm cuối khoá. Mở sau bài checkpoint 2 (buổi 9).
function FinalSection({ cls, rows, onProject }) {
  const [paste, setPaste] = useState(null); // { id } khi đang mở hộp dán link
  const { presets } = useSite();
  const unlocked = finalUnlocked(cls);
  const c = CLASS_CHECKPOINTS.find((x) => x.id === "s14");
  const when = dateOfSession(cls, 14) || (cls.totalSessions ? dateOfSession(cls, Number(cls.totalSessions)) : null);
  const outcomes = outcomesOf(cls, presets).split("\n").map((x) => x.replace(/^\s*[-*•\d.)]+\s*/, "").trim()).filter(Boolean);
  const head = (
    <Reveal className="flex flex-wrap items-end gap-3">
      <div className="flex-1"><p className="kicker">03 — Buổi 14</p><h2 className="mt-2 font-display text-2xl font-extrabold">Thuyết trình sản phẩm cuối khoá</h2></div>
      {when && <span className="rounded-lg border border-line bg-white px-3 py-1.5 font-mono text-sm" style={{ color: c?.color }}>B14 · {fmtDate(when)}</span>}
    </Reveal>
  );
  if (!unlocked) return (
    <section id="final" className="mt-12 scroll-mt-24">
      {head}
      <div className="mt-4 flex items-center gap-4 rounded-xl border border-dashed border-line bg-white px-5 py-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cream text-ink-soft"><Lock size={18} /></span>
        <div><p className="font-semibold">Mở sau bài checkpoint 2 (buổi 9)</p><p className="text-sm text-ink-soft">Khi mở, em sẽ thấy yêu cầu đầu ra của sản phẩm và thứ tự thuyết trình của cả lớp.</p></div>
      </div>
    </section>
  );
  // Ô còn trống khi lớp đang nhận dự án: nút mở form cho đúng học sinh ở dòng đó.
  const add = (r, label, what) => cls.slidesOpen && <button type="button" onClick={() => setPaste({ id: r.id })} aria-label={`Thêm ${what} của ${r.name}`} className="whitespace-nowrap font-medium text-accent hover:underline">{label}</button>;
  return (
    <section id="final" className="mt-12 scroll-mt-24">
      {head}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="chunk p-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wide" style={{ color: c?.color }}>Yêu cầu đầu ra tối thiểu</p>
          <ul className="mt-3 space-y-2.5">
            {outcomes.map((o, i) => (
              <li key={i} className="flex gap-2.5 text-[15px] leading-6"><CircleCheck size={18} className="mt-0.5 shrink-0 text-mint" /><span>{o}</span></li>
            ))}
          </ul>
          <Link to={GUIDE_PATH} state={{ classId: cls.id, code: cls.code }} onClick={() => track("click_resource", cls.id)} className="btn btn-ghost mt-5 w-full sm:w-auto"><Presentation size={16} /> Hướng dẫn làm slides <ArrowRight size={15} /></Link>
        </div>
        <div className="min-w-0">
          {cls.slidesOpen && rows.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-mint/40 bg-mint/10 px-4 py-2.5">
              <p className="min-w-0 flex-1 text-sm"><b>Đang nhận dự án.</b> Gửi tên dự án, link slides và link sản phẩm của mình.</p>
              <button type="button" onClick={() => setPaste({})} className="btn btn-primary !px-3 !py-1.5 !text-sm"><Link2 size={15} /> Gửi dự án</button>
            </div>
          )}
          {rows.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-line bg-white">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-wide text-ink-soft">
                  <tr><th className="w-14 px-4 py-2.5">Lượt</th><th className="px-4 py-2.5">Học sinh</th><th className="px-4 py-2.5">Tên dự án</th><th className="px-4 py-2.5">Slides</th><th className="px-4 py-2.5">Sản phẩm</th></tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.id} className="border-t border-line first:border-0">
                      <td className="px-4 py-3 font-mono font-semibold text-accent">{String(i + 1).padStart(2, "0")}</td>
                      <td className="px-4 py-3 font-semibold">{r.name}</td>
                      <td className="px-4 py-3">{r.product || add(r, "Thêm tên", "tên dự án") || <span className="text-ink-soft/50">—</span>}</td>
                      <td className="px-4 py-3">{(!r.slidesUrl && add(r, "Dán link", "link slides")) || <Ext href={r.slidesUrl} label="Mở" onClick={() => track("click_slides", cls.id)} />}</td>
                      <td className="px-4 py-3">{(!r.productUrl && add(r, "Dán link", "link sản phẩm")) || <Ext href={r.productUrl} label="Xem" onClick={() => track("click_product", cls.id)} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-line px-5 py-6 text-center text-sm text-ink-soft">Thứ tự thuyết trình sẽ được cập nhật sớm.</p>
          )}
          <p className="mt-2 text-xs text-ink-soft">Thứ tự dòng là thứ tự lên thuyết trình. {cls.slidesOpen ? "Bấm Gửi dự án để điền hoặc sửa thông tin của mình." : "Gửi tên dự án, link slides và link sản phẩm cho thầy cô trước buổi 14."}</p>
          {paste && <SlidesLinkModal cls={cls} rows={rows} studentId={paste.id} onClose={() => setPaste(null)} onSaved={(id, patch) => { onProject(id, patch); setPaste(null); }} />}
        </div>
      </div>
    </section>
  );
}

// Thông báo cho học sinh khi phần buổi 14 vừa mở.
function FinalNotice({ go, close }) {
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-white"><BellRing size={17} /></span>
      <div className="min-w-0 flex-1"><p className="font-semibold">Đã mở phần thuyết trình buổi 14</p><p className="text-sm text-ink-soft">Xem yêu cầu đầu ra của sản phẩm và thứ tự lên thuyết trình của em.</p></div>
      <button type="button" onClick={go} className="btn btn-primary !py-2 text-sm">Xem ngay <ArrowRight size={15} /></button>
      <button type="button" onClick={close} className="rounded-md p-1.5 text-ink-soft hover:bg-white/60 hover:text-ink" aria-label="Đóng thông báo"><X size={16} /></button>
    </motion.div>
  );
}

function TeamsSection({ cls, teams }) {
  const list = (teams || []).filter((t) => t.members?.length);
  const win = list[0] ? teamAssignment(cls, list[0]) : null;
  useWake([win?.openAt, win?.closeAt]);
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
                const ta = teamAssignment(cls, t);
                const open = isOpenNow(ta);
                const c = CLASS_CHECKPOINTS.find((x) => x.id === "s14");
                return (
                  <div className="mt-4 border-t border-line pt-3">
                    <p className="font-mono text-[11px] uppercase tracking-wide" style={{ color: c?.color }}>Đề buổi 14</p>
                    <p className="mt-0.5 font-semibold">{t.examTitle || "Đề của nhóm"}</p>
                    {open
                      ? <Link to={`/lop/${cls.id}/de/s14-${t.id}`} className="btn btn-primary mt-3 w-full !py-2 text-sm">Làm đề của nhóm <ArrowRight size={15} /></Link>
                      : <p className="mt-1 text-xs text-ink-soft">Đề mở trong buổi 14{ta.openAt ? ` · ${fmtDate(new Date(ta.openAt))}` : ""}</p>}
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

// href: mở trang ngoài ở tab mới; to: đi tới một trang trong web.
function LinkRow({ href, to, state, icon: Icon, title, desc, onClick }) {
  const ok = !!(href || to);
  const Go = to ? ArrowRight : ArrowUpRight;
  const cn = "group flex items-center gap-3 border-t border-line px-5 py-4 transition first:border-0 hover:bg-paper";
  const body = (
    <>
      <Icon size={18} className="shrink-0 text-ink-soft" />
      <span className="font-semibold">{title}</span>
      <span className="hidden flex-1 truncate text-sm text-ink-soft sm:block">{ok ? desc : "Sẽ cập nhật sớm"}</span>
      {ok ? <Go size={17} className="ml-auto shrink-0 transition group-hover:text-accent" /> : <span className="ml-auto font-mono text-xs text-ink-soft">sắp có</span>}
    </>
  );
  if (to) return <Link to={to} state={state} onClick={onClick} className={cn}>{body}</Link>;
  return ok
    ? <a href={href} target="_blank" rel="noreferrer" onClick={onClick} className={cn}>{body}</a>
    : <div className="flex items-center gap-3 border-t border-line px-5 py-4 opacity-60 first:border-0">{body}</div>;
}

export default function ClassPage() {
  const { id } = useParams();
  const { resources, classes, presets } = useSite();
  const cached = classes.find((c) => c.id === id);
  const { data: fetched, loading, error, reload } = useAsync(async () => {
    if (cached) return cached;
    const found = await api.resolveClass(id);
    if (found) return found;
    // Lớp mới chưa khai giảng chỉ xem được khi đi từ lớp cũ: tải lại trang thì đi lại từ lớp cũ đã nhớ.
    const from = cameFrom(id);
    return from ? api.resolveClass(from) : null;
  }, [id, !!cached]);
  const nav = useNavigate();
  // Dấu trang lớp cũ: lớp đã lên khoá thì chuyển sang lớp mới.
  useEffect(() => {
    if (fetched && fetched.id !== id) { rememberFrom(fetched.id, id); pushRecent(fetched, id); toast.info(`Lớp đã lên khoá mới: ${fetched.code}`); nav(`/lop/${fetched.id}`, { replace: true }); }
  }, [fetched, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const raw = cached || (fetched?.id === id ? fetched : null);
  const cls = raw ? withPreset(raw, presets) : null;
  const { data: students, setData: setStudents, error: studentsError, reload: reloadStudents } = useAsync(() => api.listStudents(id), [id]);
  const [seen, setSeen] = useState(() => isSeen(id));
  useEffect(() => setSeen(isSeen(id)), [id]);
  useEffect(() => { if (cls) { pushRecent(cls); track("view_class", cls.id); document.title = `Lớp ${cls.code}`; } }, [cls?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cls && loading) return <div className="py-24"><Spinner /></div>;
  if (!cls && error) return <LoadError onRetry={reload} />;
  if (!cls && fetched) return <div className="py-24"><Spinner /></div>;
  if (!cls) return <NotFound text="Không tìm thấy lớp này, hoặc lớp chưa mở trên trang." />;

  const g = groupStyle(cls.group); const p = estimateSession(cls);
  const cps = CLASS_CHECKPOINTS;
  const robot = isRobotics(cls);
  const extra = resources.filter((r) => r.group === cls.group && (!r.level || r.level === cls.level));
  const pct = p.finished ? 100 : Math.round((Math.min(p.session, p.total) / p.total) * 100);
  const present = !robot && hasPresentation(cls, presets);
  const finalOpen = present && finalUnlocked(cls);
  const dismiss = () => { markSeen(cls.id); setSeen(true); };
  const goFinal = () => { dismiss(); scrollToId("final"); };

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

      {finalOpen && !seen && <FinalNotice go={goFinal} close={dismiss} />}

      <Reveal className="mt-10"><p className="kicker">01 — Kiểm tra</p><h2 className="mt-2 font-display text-2xl font-extrabold">Đề checkpoint</h2></Reveal>
      <motion.div variants={stagger} initial="hidden" animate="show" className={`mt-4 grid gap-3 sm:grid-cols-2 ${cps.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {cps.map((cp) => <CheckpointCard key={cp.id} cls={cls} cp={cp} progress={p} final={cp.id === "s14" && finalOpen ? { go: goFinal, fresh: !seen } : null} />)}
      </motion.div>

      <SessionTimeline cls={cls} />

      <Reveal className="mt-12"><p className="kicker">02 — Tài liệu</p><h2 className="mt-2 font-display text-2xl font-extrabold">{robot ? "Tài nguyên môn học" : "Bài học & tài nguyên"}</h2></Reveal>
      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-white">
        {!robot && <LinkRow href={cls.slidesUrl} icon={BookOpen} title="Sách bài học" desc="Nội dung các buổi đã học" onClick={() => track("click_slides", cls.id)} />}
        {!robot && <LinkRow href={cls.productUrl} icon={Rocket} title="Sản phẩm tham khảo" desc="Bài của các khoá trước, xem để lấy ý tưởng" onClick={() => track("click_product", cls.id)} />}
        <LinkRow href={cls.resourceUrl} icon={FolderOpen} title="Tài nguyên môn học" desc="File mẫu, hình ảnh, âm thanh, bài giải" onClick={() => track("click_resource", cls.id)} />
        {present && <LinkRow to={GUIDE_PATH} state={{ classId: cls.id, code: cls.code }} icon={Presentation} title="Hướng dẫn làm slides" desc="Dùng cho bài thuyết trình buổi 14" onClick={() => track("click_resource", cls.id)} />}
        {extra.map((r) => <LinkRow key={r.id} href={r.url} icon={FolderOpen} title={r.title} desc={`Tài liệu chung môn ${cls.group}`} onClick={() => track("click_resource", cls.id)} />)}
      </div>

      {robot ? <TeamsSection cls={cls} teams={cls.teams} /> : studentsError ? <LoadError text="Chưa tải được danh sách học sinh." onRetry={reloadStudents} /> : <ProjectsTable cls={cls} students={students || []} present={present} onProject={(sid, patch) => setStudents((l) => l.map((s) => (s.id === sid ? { ...s, ...patch } : s)))} />}

      <Reveal className="no-print mt-10">
        <p className="max-w-2xl border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-soft">
          <b className="text-ink">Dặn dò:</b> {robot ? "trước mỗi checkpoint, ôn lại các bài lắp ráp và lập trình gần nhất, tự làm lại một bài mà không nhìn hướng dẫn." : "trước mỗi checkpoint, xem lại sách bài học 2 buổi gần nhất và tự làm lại một bài cũ mà không nhìn code."} Bí chỗ nào thì xem mục{" "}
          <Link to="/" onClick={() => setTimeout(() => scrollToId("selfstudy"), 60)} className="font-semibold text-accent underline underline-offset-2">Tự học thêm</Link>.
        </p>
      </Reveal>
    </div>
  );
}
