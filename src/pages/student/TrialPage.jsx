import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Clock } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { difficultyOf, LEVELS, levelOf } from "../../lib/constants";
import { parseQuiz } from "../../lib/quiz";
import { GroupEmoji } from "../../components/Badges";
import { Segmented, Select } from "../../components/ui";
import Spinner from "../../components/Spinner";
import { stagger } from "../../components/Reveal";

const fade = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

function TrialCard({ p }) {
  const quiz = useMemo(() => parseQuiz(p.content || ""), [p.content]);
  const d = difficultyOf(p.difficulty);
  return (
    <motion.div variants={fade}>
      <Link to={`/hoc-thu/${p.examId}`} className="chunk group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-ink/40 hover:shadow-chunk-lg">
        <div className="flex items-center gap-3">
          <GroupEmoji group={p.group} size={34} />
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-wide text-ink-soft">{p.group} · {levelOf(p.level).label}</p>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft"><span className="h-2 w-2 rounded-full" style={{ background: d.color }} />Mức {d.label.toLowerCase()}</p>
          </div>
        </div>
        <h3 className="mt-4 line-clamp-2 font-display text-lg font-bold leading-snug group-hover:text-accent">{p.title}</h3>
        <div className="mt-auto flex items-center gap-3 pt-5 text-sm text-ink-soft">
          {p.durationMin ? <span className="flex items-center gap-1"><Clock size={14} />{p.durationMin} phút</span> : null}
          {quiz && <span>{quiz.questions.length} câu</span>}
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
  const list = papers
    .filter((p) => group === "all" || p.group === group)
    .filter((p) => level === "all" || p.level === level)
    .sort((a, b) => a.group.localeCompare(b.group) || LEVELS.findIndex((l) => l.id === a.level) - LEVELS.findIndex((l) => l.id === b.level) || a.title.localeCompare(b.title));

  return (
    <div className="mx-auto max-w-6xl px-5 pt-10">
      <div className="mb-8 border-b border-line pb-5">
        <p className="kicker">Học thử</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">Đề học thử theo môn</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Chọn môn và khoá phù hợp rồi làm bài. Đề học thử không cần mã lớp, chỉ cần ghi họ tên trước khi bắt đầu.</p>
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="w-52"><Select value={group} onChange={(v) => { setGroup(v); setLevel("all"); }} options={[{ value: "all", label: "Mọi môn" }, ...groups.map((g) => ({ value: g, label: g }))]} /></div>
        {levels.length > 1 && <Segmented value={level} onChange={setLevel} options={[{ id: "all", label: "Tất cả" }, ...levels]} />}
        <span className="ml-auto font-mono text-xs text-ink-soft">{list.length} đề</span>
      </div>
      {loading ? <Spinner /> : (
        <motion.div key={`${group}-${level}`} variants={stagger} initial="hidden" animate="show" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => <TrialCard key={p.examId} p={p} />)}
          {!list.length && (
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
