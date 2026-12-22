import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, ClipboardCheck, Clock } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { DIFFICULTIES } from "../../lib/constants";
import { GroupEmoji } from "../../components/Badges";
import SubjectChips from "../../components/SubjectChips";
import Spinner from "../../components/Spinner";
import Tilt from "../../components/Tilt";
import { stagger } from "../../components/Reveal";

const fade = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

const TRIAL_DESC = {
  Scratch: "Kéo thả khối lệnh, làm nhân vật chuyển động và tương tác.",
  "Game Maker": "Làm quen đối tượng, sự kiện và luật chơi của một trò chơi nhỏ.",
  Python: "Trắc nghiệm kiến thức nền và viết vài dòng code Python đầu tiên.",
  JavaScript: "Biến, điều kiện và thao tác với trang web bằng JavaScript.",
  "Computer Science": "Tư duy thuật toán và lập trình giải bài toán nhỏ.",
  PRE: "Lắp ráp và lập trình robot cơ bản.",
  ARM: "Lắp ráp, điều khiển cánh tay robot bằng lệnh.",
};

// Mỗi thẻ là một môn, chọn ngay mức Dễ / Vừa / Khó (đề học thử không chia theo khoá).
function TrialCard({ set }) {
  const pick = (d) => set.papers.find((p) => (p.difficulty || "medium") === d.id);
  const mins = [...new Set(set.papers.map((p) => p.durationMin).filter(Boolean))].sort((a, b) => a - b);
  return (
    <motion.div variants={fade} className="h-full"><Tilt max={6} glare={false} className="chunk group flex h-full flex-col p-5 transition hover:border-ink/40 hover:shadow-chunk-lg">
      <div className="flex items-center gap-3">
        <GroupEmoji group={set.group} size={40} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-xl font-bold">{set.group}</h3>
          {mins.length > 0 && <p className="flex items-center gap-1 font-mono text-[11px] text-ink-soft"><Clock size={12} />{mins.length > 1 ? `${mins[0]}–${mins[mins.length - 1]}` : mins[0]} phút</p>}
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-ink-soft">{TRIAL_DESC[set.group] || "Bài làm ngắn để thử sức trước khi vào khoá học."}</p>
      <div className="mt-auto grid grid-cols-3 gap-2 pt-5">
        {DIFFICULTIES.map((d) => {
          const p = pick(d);
          return p ? (
            <Link key={d.id} to={`/hoc-thu/${p.examId}`} className="group/d flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow-md" style={{ background: `${d.color}2e`, borderColor: d.color }}>
              {d.label}<ArrowRight size={13} className="transition group-hover/d:translate-x-0.5" />
            </Link>
          ) : <span key={d.id} title="Chưa có đề mức này" className="flex cursor-not-allowed items-center justify-center rounded-lg border border-dashed border-line px-2 py-2 text-sm text-ink-soft/50">{d.label}</span>;
        })}
      </div>
    </Tilt></motion.div>
  );
}

export default function TrialPage() {
  const { data, loading } = useAsync(() => api.listTrialPapers(), []);
  const [params] = useSearchParams();
  const [group, setGroup] = useState(params.get("mon") || "all");
  const papers = data || [];
  const groups = [...new Set(papers.map((p) => p.group).filter(Boolean))].sort();
  const sets = Object.values(papers
    .filter((p) => group === "all" || p.group === group)
    .reduce((m, p) => { (m[p.group] ||= { key: p.group, group: p.group, papers: [] }).papers.push(p); return m; }, {}))
    .sort((a, b) => a.group.localeCompare(b.group));

  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 sm:pt-10">
      <div className="mb-8 border-b border-line pb-5">
        <p className="kicker">Học thử</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Đề học thử theo môn</h1>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end">
          <p className="max-w-2xl flex-1 text-ink-soft">Chọn môn rồi chọn mức Dễ, Vừa hoặc Khó. Không cần mã lớp.</p>
          <Link to="/hoc-thu/danh-gia" className="btn btn-ghost"><ClipboardCheck size={16} /> Phiếu đánh giá trải nghiệm</Link>
        </div>
      </div>
      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1"><SubjectChips value={group} onChange={setGroup} options={groups} all="Tất cả" /></div>
          <span className="font-mono text-xs text-ink-soft">{sets.length} môn</span>
        </div>
      </div>
      {loading ? <Spinner /> : (
        <motion.div key={group} variants={stagger} initial="hidden" animate="show" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
