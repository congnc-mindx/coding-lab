import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, FolderOpen, KeyRound, Rocket } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { LEVEL_SUFFIX, LEVELS, SUBJECT_GROUPS, SUBJECT_PREFIX, RESOURCE_KINDS } from "../../lib/constants";
import { isRobotics } from "../../lib/subjects";
import { track } from "../../lib/store";
import SubjectChips from "../../components/SubjectChips";
import { GroupEmoji } from "../../components/Badges";
import { groupStyle } from "../../lib/constants";

function Row({ href, icon: Icon, title, desc }) {
  if (!href) return (
    <div className="flex items-center gap-3 border-t border-line px-4 py-3 text-ink-soft first:border-0">
      <Icon size={17} className="shrink-0" /><span className="font-semibold">{title}</span><span className="ml-auto font-mono text-xs">sắp có</span>
    </div>
  );
  return (
    <a href={href} target="_blank" rel="noreferrer" onClick={() => track("click_resource", "", "")} className="group flex items-center gap-3 border-t border-line px-4 py-3 transition first:border-0 hover:bg-paper">
      <Icon size={17} className="shrink-0 text-ink-soft" />
      <span className="min-w-0 flex-1"><span className="block font-semibold group-hover:text-accent">{title}</span>{desc && <span className="block truncate text-xs text-ink-soft">{desc}</span>}</span>
      <ArrowUpRight size={16} className="shrink-0 transition group-hover:text-accent" />
    </a>
  );
}

// Tài nguyên môn học (công khai): tài liệu của từng môn, mỗi môn 3 khoá Basic / Advanced / Intensive.
export default function LibraryPage() {
  const { presets, resources } = useSite();
  const [params, setParams] = useSearchParams();
  const group = SUBJECT_GROUPS.includes(params.get("mon")) ? params.get("mon") : SUBJECT_GROUPS[0];
  const robot = isRobotics({ code: SUBJECT_PREFIX[group] });
  const khoa = params.get("khoa");
  const g = groupStyle(group);
  // Đi từ thẻ khoá ở trang chủ: cuộn tới đúng khoá và làm nổi khối đó.
  useEffect(() => { if (khoa) setTimeout(() => document.getElementById(`khoa-${khoa}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 150); }, [khoa, group]);
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 sm:pt-10">
      <div className="mb-8 border-b border-line pb-5">
        <p className="kicker">Tài nguyên</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Tài nguyên môn học</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Chọn môn để lấy sách bài học, sản phẩm tham khảo, hình ảnh và file làm bài của từng khoá.</p>
      </div>
      <div className="mb-6"><SubjectChips value={group} onChange={(v) => setParams({ mon: v }, { replace: true })} options={SUBJECT_GROUPS} /></div>
      <div className="grid gap-4 md:grid-cols-3">
        {LEVELS.map((l) => {
          const code = `${SUBJECT_PREFIX[group]}${LEVEL_SUFFIX[l.id]}`;
          const p = presets?.[code] || (group === "ARM" ? presets?.ARM : null) || {};
          const extra = (resources || []).filter((r) => r.group === group && (!r.level || r.level === l.id));
          return (
            <section key={l.id} id={`khoa-${l.id}`} className={`chunk overflow-hidden scroll-mt-24 transition ${khoa === l.id ? "ring-2 ring-offset-2 ring-offset-paper" : ""}`} style={khoa === l.id ? { "--tw-ring-color": l.hex } : undefined}>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3" style={{ borderTop: `4px solid ${l.hex}`, background: `${g.color}14` }}>
                <h2 className="font-display text-xl font-bold">{l.label}</h2>
                <span className="flex min-w-0 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-xs font-semibold" style={{ color: g.color, borderColor: `${g.color}66`, background: `${g.color}1f` }}>
                  <GroupEmoji group={group} size={20} /><span className="truncate">{group}</span>
                </span>
              </div>
              <div>
                {!robot && <Row href={p.slidesUrl} icon={BookOpen} title="Sách bài học" desc="Nội dung các buổi học" />}
                <Row href={p.productUrl} icon={Rocket} title="Sản phẩm tham khảo" desc="Bài của các khoá trước" />
                <Row href={p.resourceUrl} icon={FolderOpen} title="Tài nguyên môn học" desc="Hình ảnh, âm thanh, file mẫu" />
                <Row href={p.solutionUrl} icon={KeyRound} title="Giải bài" desc="Lời giải bài tập và đề đã làm" />
                {extra.map((r) => <Row key={r.id} href={r.url} icon={FolderOpen} title={r.title} desc={RESOURCE_KINDS.find((k) => k.id === r.kind)?.label} />)}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
