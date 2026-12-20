import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Clock } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { DIFFICULTIES, LEVELS, levelOf } from "../../lib/constants";
import { GroupEmoji } from "../../components/Badges";
import { Segmented, Select } from "../../components/ui";
import Spinner from "../../components/Spinner";
import { stagger } from "../../components/Reveal";

const fade = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

// Mỗi thẻ là một môn + một khoá; mức Dễ / Vừa / Khó chọn khi điền tên.
function TrialCard({ set }) {
  const order = { easy: 0, medium: 1, hard: 2 };
  const list = [...set.papers].sort((a, b) => (order[a.difficulty] ?? 1) - (order[b.difficulty] ?? 1));
  const first = list.find((p) => p.difficulty === "easy") || list[0];
  const mins = [...new Set(list.map((p) => p.durationMin).filter(Boolean))].sort((a, b) => a - b);
  return (
    <motion.div variants={fade}>
      <Link to={`/hoc-thu/${first.examId}`} className="chunk group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-chunk-lg">
        <div className="flex items-center gap-3">
          <GroupEmoji group={set.group} size={40} />
          <div className="min-w-0">
            <h3 className="truncate font-display text-xl font-bold group-hover:text-accent">{set.group}</h3>
            <p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">Khoá {levelOf(set.level).label}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-1.5">
          {DIFFICULTIES.map((d) => {
            const has = list.some((p) => p.difficulty === d.id);
            return <span key={d.id} className={`flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${has ? "border-line" : "border-dashed border-line text-ink-soft/50"}`}><span className="h-2 w-2 rounded-full" style={{ background: has ? d.color : "#d6d3cc" }} />{d.label}</span>;
          })}
        </div>
        <div className="mt-auto flex items-center gap-3 pt-5 text-sm text-ink-soft">
          {mins.length > 0 && <span className="flex items-center gap-1"><Clock size={14} />{mins.length > 1 ? `${mins[0]}–${mins[mins.length - 1]}` : mins[0]} phút</span>}
          <span className="ml-auto flex items-center gap-1 font-semibold text-ink group-hover:text-accent">Làm bài <ArrowRight size={15} /></span>
        </div>
      </Link>
    </motion.div>
  );
}

export default function TrialPage() {
  const { data, loading } = useAsync(() => api.listTrialPapers(), []);
  const [params] = useSearchParams();
  const [group, setGroup] = useState(params.get("mon") || "all");
  const [level, setLevel] = useState("all");
  const papers = data || [];
  const groups = [...new Set(papers.map((p) => p.group).filter(Boolean))].sort();
  const levels = LEVELS.filter((l) => papers.some((p) => p.level === l.id && (group === "all" || p.group === group)));
  const sets = Object.values(papers
    .filter((p) => group === "all" || p.group === group)
    .filter((p) => level === "all" || p.level === level)
    .reduce((m, p) => { const k = `${p.group}|${p.level || ""}`; (m[k] ||= { key: k, group: p.group, level: p.level || "", papers: [] }).papers.push(p); return m; }, {}))
    .sort((a, b) => a.group.localeCompare(b.group) || LEVELS.findIndex((l) => l.id === a.level) - LEVELS.findIndex((l) => l.id === b.level));

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10">
      <div className="mb-8 border-b border-line pb-5">
        <p className="kicker">Học thử</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">Đề học thử theo môn</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Chọn môn và khoá, rồi chọn mức Dễ, Vừa hoặc Khó khi ghi tên. Không cần mã lớp.</p>
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="w-52"><Select value={group} onChange={(v) => { setGroup(v); setLevel("all"); }} options={[{ value: "all", label: "Mọi môn" }, ...groups.map((g) => ({ value: g, label: g }))]} /></div>
        {levels.length > 1 && <Segmented value={level} onChange={setLevel} options={[{ id: "all", label: "Tất cả" }, ...levels]} />}
        <span className="ml-auto font-mono text-xs text-ink-soft">{sets.length} bộ đề</span>
      </div>
      {loading ? <Spinner /> : (
        <motion.div key={`${group}-${level}`} variants={stagger} initial="hidden" animate="show" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((x) => <TrialCard key={x.key} set={x} />)}
          {!sets.length && (
            <div className="col-span-full rounded-xl border border-dashed border-line px-6 py-12 text-center">
              <p className="font-display text-xl font-bold">Chưa có đề học thử ở mục này</p>
              <p className="mt-1 text-sm text-ink-soft">Thử chọn môn khác.</p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
