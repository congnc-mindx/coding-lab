import { useSearchParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, FolderOpen, Rocket } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { LEVEL_SUFFIX, LEVELS, SUBJECT_GROUPS, SUBJECT_PREFIX, RESOURCE_KINDS } from "../../lib/constants";
import { isRobotics } from "../../lib/subjects";
import { track } from "../../lib/store";
import { GroupEmoji } from "../../components/Badges";
import { Select } from "../../components/ui";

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

// Thư viện công khai: tài liệu của từng môn, mỗi môn 3 khoá Basic / Advanced / Intensive.
export default function LibraryPage() {
  const { presets, resources } = useSite();
  const [params, setParams] = useSearchParams();
  const group = SUBJECT_GROUPS.includes(params.get("mon")) ? params.get("mon") : SUBJECT_GROUPS[0];
  const robot = isRobotics({ code: SUBJECT_PREFIX[group] });
  return (
    <div className="mx-auto max-w-6xl px-5 pt-10">
      <div className="mb-8 border-b border-line pb-5">
        <p className="kicker">Tài liệu</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">Thư viện theo môn</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">Chọn môn để lấy sách bài học, sản phẩm tham khảo và tài nguyên của từng khoá.</p>
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <GroupEmoji group={group} size={40} />
        <div className="w-60"><Select value={group} onChange={(v) => setParams({ mon: v }, { replace: true })} options={SUBJECT_GROUPS.map((g) => ({ value: g, label: g }))} /></div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {LEVELS.map((l) => {
          const code = `${SUBJECT_PREFIX[group]}${LEVEL_SUFFIX[l.id]}`;
          const p = presets?.[code] || (group === "ARM" ? presets?.ARM : null) || {};
          const extra = (resources || []).filter((r) => r.group === group && (!r.level || r.level === l.id));
          return (
            <section key={l.id} className="chunk overflow-hidden">
              <div className="flex items-baseline justify-between border-b border-line px-4 py-3" style={{ borderTop: `4px solid ${l.hex}` }}>
                <h2 className="font-display text-xl font-bold">{l.label}</h2>
                <span className="font-mono text-xs text-ink-soft">{code}</span>
              </div>
              <div>
                {!robot && <Row href={p.slidesUrl} icon={BookOpen} title="Sách bài học" desc="Nội dung các buổi học" />}
                <Row href={p.productUrl} icon={Rocket} title="Sản phẩm tham khảo" desc="Bài của các khoá trước" />
                <Row href={p.resourceUrl} icon={FolderOpen} title="Tài nguyên môn học" desc="Hình ảnh, âm thanh, file mẫu" />
                {extra.map((r) => <Row key={r.id} href={r.url} icon={FolderOpen} title={r.title} desc={RESOURCE_KINDS.find((k) => k.id === r.kind)?.label} />)}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
