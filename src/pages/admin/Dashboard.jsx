import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, BookOpen, Eye, FileText, RefreshCw, School, Unlock } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { CHECKPOINTS, DIFFICULTIES, EVENT_LABELS, INTENTS, LEVELS, STRENGTHS, difficultyOf, levelOf } from "../../lib/constants";
import { dateOfSession, estimateSession, fmtDate } from "../../lib/progress";
import { useAdmin } from "./AdminApp";
import { isActive, isVisible } from "../../lib/visibility";
import { isOpenNow } from "../../lib/assign";
import { Seg, Stat } from "./ui";
import Spinner from "../../components/Spinner";

const EV_COLORS = { view_class: "#6C4CF1", open_paper: "#2BD9A6", click_slides: "#3DB4FF", click_product: "#FF6B9A", click_resource: "#FFC83D", search: "#C9C3E6" };
const tip = { contentStyle: { borderRadius: 12, border: "2px solid #1E1B3A", fontSize: 13 } };

function Card({ title, children, right, className = "" }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className={`chunk p-4 ${className}`}>
      <div className="mb-3 flex items-center gap-2"><h3 className="flex-1 font-display text-xl font-bold">{title}</h3>{right}</div>
      {children}
    </motion.section>
  );
}

export default function Dashboard({ onSync, syncing }) {
  const { classes, exams } = useAdmin();
  const nav = useNavigate();
  const [days, setDays] = useState(14);
  const { data: events, loading } = useAsync(() => api.listEvents(30), []);
  const examById = useMemo(() => Object.fromEntries(exams.map((e) => [e.id, e])), [exams]);

  const active = classes.filter(isActive);
  const published = classes.filter(isVisible);

  const alerts = useMemo(() => {
    const out = [];
    active.forEach((c) => {
      const p = estimateSession(c);
      CHECKPOINTS.filter((cp) => cp.session).forEach((cp) => {
        const a = c.assignments?.[cp.id];
        const gap = cp.session - p.session;
        // Buổi kiểm tra đã qua (học sinh đã làm) thì không nhắc nữa.
        const when = dateOfSession(c, cp.session); const today = new Date(); today.setHours(0, 0, 0, 0);
        if (when && new Date(when) < today) return;
        if (a?.mode === "none") return;
        if (gap >= 0 && gap <= 1 && !a?.examId) out.push({ c, cp, kind: "missing", when: dateOfSession(c, cp.session) });
        else if (gap === 0 && a?.examId && !isOpenNow(a) && !a.openAt) out.push({ c, cp, kind: "closed", when: dateOfSession(c, cp.session) });
      });
    });
    return out.sort((a, b) => (a.when || 0) - (b.when || 0));
  }, [active]);

  const series = useMemo(() => {
    const list = events || [];
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const from = d.getTime(); const to = from + 86400000;
      const row = { day: d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) };
      Object.keys(EVENT_LABELS).forEach((k) => (row[k] = 0));
      list.forEach((e) => { if (e.at >= from && e.at < to && row[e.type] !== undefined) row[e.type]++; });
      out.push(row);
    }
    return out;
  }, [events, days]);

  const evInRange = (events || []).filter((e) => e.at >= Date.now() - days * 86400000);
  const views = evInRange.filter((e) => e.type === "view_class").length;
  const opens = evInRange.filter((e) => e.type === "open_paper").length;

  const byLevel = LEVELS.map((l) => ({ name: l.label, value: classes.filter((c) => c.level === l.id).length, color: l.hex }));
  const byStrength = STRENGTHS.map((s) => ({ name: s.label, value: active.filter((c) => (c.strength || "average") === s.id).length, color: s.color }));
  const diffUse = DIFFICULTIES.map((d) => ({ name: d.label, value: 0, color: d.color }));
  classes.forEach((c) => Object.values(c.assignments || {}).forEach((a) => { const e = examById[a.examId]; if (e) diffUse.find((x) => x.name === difficultyOf(e.difficulty).label).value++; }));

  const coverage = CHECKPOINTS.filter((cp) => cp.id !== "trial").map((cp) => {
    const assigned = classes.filter((c) => c.assignments?.[cp.id]?.examId).length;
    const open = classes.filter((c) => isOpenNow(c.assignments?.[cp.id])).length;
    return { name: cp.label, "Đã giao": assigned, "Đang mở": open };
  });

  const intents = INTENTS.map((t) => ({ ...t, n: evInRange.filter((e) => e.type === "intent" && e.checkpoint === t.id).length }));
  const intentTotal = intents.reduce((s, t) => s + t.n, 0);

  const topClasses = Object.entries(evInRange.reduce((m, e) => { if (e.classId) m[e.classId] = (m[e.classId] || 0) + 1; return m; }, {}))
    .map(([id, n]) => ({ cls: classes.find((c) => c.id === id), n })).filter((x) => x.cls).sort((a, b) => b.n - a.n).slice(0, 6);

  if (!classes.length) return (
    <div className="chunk mx-auto mt-10 max-w-lg p-8 text-center">
            <h2 className="mt-3 font-display text-3xl font-extrabold">Chưa có lớp nào</h2>
      <p className="mt-1 text-ink-soft">Bấm Đồng bộ để lấy danh sách lớp từ Salary Tracker.</p>
      <button onClick={onSync} disabled={syncing} className="btn btn-primary mt-5"><RefreshCw size={18} className={syncing ? "animate-spin" : ""} /> Đồng bộ ngay</button>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Báo cáo & thống kê</h1><p className="text-sm text-ink-soft">Số liệu ẩn danh từ trang học sinh, mỗi thiết bị tính 1 lần mỗi phiên.</p></div>
        <Seg value={days} onChange={setDays} options={[{ id: 7, label: "7 ngày" }, { id: 14, label: "14 ngày" }, { id: 30, label: "30 ngày" }]} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={School} label="Lớp đang học" value={active.length} sub={`${published.length}/${classes.length} lớp đang hiện với học sinh`} />
        <Stat icon={FileText} color="bg-sun" label="Đề trong ngân hàng" value={exams.length} sub={`${DIFFICULTIES.map((d) => `${exams.filter((e) => e.difficulty === d.id).length} ${d.label.toLowerCase()}`).join(" · ")}`} delay={0.05} />
        <Stat icon={Eye} color="bg-sky" label="Lượt xem lớp" value={views} sub={`${days} ngày gần nhất`} delay={0.1} />
        <Stat icon={Unlock} color="bg-mint" label="Lượt mở đề" value={opens} sub={`${days} ngày gần nhất`} delay={0.15} />
      </div>

      <Card title="Cần xử lý" right={<span className="rounded-full border border-line bg-coral px-2 text-xs font-bold text-white">{alerts.length}</span>}>
        {alerts.length ? (
          <div className="grid gap-2 md:grid-cols-2">
            {alerts.slice(0, 10).map((a, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-ink/10 px-3 py-2">
                <AlertTriangle size={18} className={a.kind === "missing" ? "text-coral" : "text-sun"} />
                <div className="min-w-0 flex-1 text-sm">
                  <b>{a.c.code}</b> · {a.cp.label} {a.when && <span className="text-ink-soft">({fmtDate(a.when)})</span>}
                  <div className="text-xs text-ink-soft">{a.kind === "missing" ? "Chưa giao đề" : "Đã giao nhưng chưa mở đề"}</div>
                </div>
                <button onClick={() => nav(`/admin/lop?edit=${encodeURIComponent(a.c.id)}`)} className="btn btn-ghost !px-3 !py-1 !text-xs">{a.kind === "missing" ? "Giao đề" : "Mở đề"}</button>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-ink-soft">Không có checkpoint nào sắp tới còn thiếu đề.</p>}
      </Card>

      <Card title="Hoạt động của học sinh">
        {loading ? <Spinner /> : (
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={series} margin={{ left: -18, right: 6 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1B3A18" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip {...tip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {Object.entries(EVENT_LABELS).map(([k, l]) => <Bar key={k} dataKey={k} name={l} stackId="a" fill={EV_COLORS[k]} />)}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      <Card title={`Mục đích vào trang · ${days} ngày`}>
        {loading ? <Spinner /> : intentTotal ? (
          <div>
            <div className="flex h-4 overflow-hidden rounded-full border border-ink">
              {intents.filter((t) => t.n).map((t) => <motion.div key={t.id} title={`${t.label}: ${t.n}`} initial={{ width: 0 }} animate={{ width: `${(t.n / intentTotal) * 100}%` }} style={{ background: t.color }} className="h-full" />)}
            </div>
            <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {intents.map((t) => (
                <li key={t.id} className="flex items-center gap-2.5 text-sm">
                  <span className="h-3 w-3 shrink-0 rounded-sm border border-ink" style={{ background: t.color }} />
                  <span className="min-w-0 flex-1 truncate">{t.label}</span>
                  <b>{t.n}</b><span className="w-11 text-right text-ink-soft">{Math.round((t.n / intentTotal) * 100)}%</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-soft">{intentTotal} người trả lời · mỗi máy tính 1 lần, khi mở trang chủ lần đầu.</p>
          </div>
        ) : <p className="text-sm text-ink-soft">Chưa có ai trả lời câu hỏi mục đích trong khoảng này.</p>}
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Lớp theo khoá">
          <Donut data={byLevel} />
        </Card>
        <Card title="Lực học (lớp đang học)">
          <Donut data={byStrength} />
        </Card>
        <Card title="Độ khó đề đã giao">
          <Donut data={diffUse} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Độ phủ đề theo checkpoint">
          <div className="h-60">
            <ResponsiveContainer>
              <BarChart data={coverage} margin={{ left: -18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1B3A18" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Đã giao" fill="#6C4CF1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Đang mở" fill="#2BD9A6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Lớp được xem nhiều">
          {topClasses.length ? (
            <ol className="space-y-2">
              {topClasses.map(({ cls, n }, i) => (
                <li key={cls.id} className="flex items-center gap-3">
                  <span className="grid h-7 w-7 place-items-center rounded-lg border border-line bg-sun font-display font-bold">{i + 1}</span>
                  <span className="font-display text-lg font-bold">{cls.code}</span>
                  <span className="text-xs text-ink-soft">{levelOf(cls.level).label}</span>
                  <div className="ml-auto h-2 w-24 overflow-hidden rounded-full bg-cream"><motion.div initial={{ width: 0 }} animate={{ width: `${(n / topClasses[0].n) * 100}%` }} className="h-full bg-violet" /></div>
                  <span className="w-8 text-right text-sm font-bold">{n}</span>
                </li>
              ))}
            </ol>
          ) : <p className="flex items-center gap-2 text-sm text-ink-soft"><BookOpen size={16} /> Chưa có lượt truy cập trong khoảng này.</p>}
        </Card>
      </div>
    </div>
  );
}

function Donut({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-36 w-36 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={total ? data : [{ name: "—", value: 1, color: "#EEE" }]} dataKey="value" innerRadius={42} outerRadius={64} stroke="#1E1B3A" strokeWidth={2} paddingAngle={total ? 2 : 0}>
              {(total ? data : [{ color: "#EEE" }]).map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
            {total > 0 && <Tooltip {...tip} />}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center font-display text-2xl font-extrabold">{total}</div>
      </div>
      <ul className="space-y-1.5 text-sm">
        {data.map((d) => <li key={d.name} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm border border-ink" style={{ background: d.color }} />{d.name}<b className="ml-auto pl-3">{d.value}</b></li>)}
      </ul>
    </div>
  );
}
