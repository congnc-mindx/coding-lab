import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BookOpen, Check, CodeXml, Copy, Database, Download, FolderOpen, Gamepad2, GitBranch, Globe, LayoutTemplate, NotebookPen, Package, Images, Presentation, Puzzle, Rocket, Terminal } from "lucide-react";
import { useSite } from "../../hooks/useSite";
import { LEVEL_SUFFIX, LEVELS, SUBJECT_GROUPS, SUBJECT_PREFIX, RESOURCE_KINDS } from "../../lib/constants";
import { isRobotics } from "../../lib/subjects";
import { track } from "../../lib/store";
import { isUrl } from "../../lib/text";
import { toolsOf } from "../../lib/tools";
import { GUIDE_PATH, NO_PRESENTATION, SAMPLES_PATH } from "../../lib/presets";
import SubjectChips from "../../components/SubjectChips";
import { GroupEmoji } from "../../components/Badges";
import { groupStyle } from "../../lib/constants";

// href: mở trang ngoài ở tab mới; to: đi tới một trang trong web.
function Row({ href, to, icon: Icon, title, desc }) {
  if (!href && !to) return (
    <div className="flex items-center gap-3 border-t border-line px-4 py-3 text-ink-soft first:border-0">
      <Icon size={17} className="shrink-0" />
      <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span>{desc && <span className="block truncate text-xs">{desc}</span>}</span>
      <span className="shrink-0 font-mono text-xs">sắp có</span>
    </div>
  );
  const Go = to ? ArrowRight : ArrowUpRight;
  const Tag = to ? Link : "a";
  return (
    <Tag {...(to ? { to } : { href, target: "_blank", rel: "noreferrer" })} onClick={() => track("click_resource", "", "")} className="group flex items-center gap-3 border-t border-line px-4 py-3 transition first:border-0 hover:bg-paper">
      <Icon size={17} className="shrink-0 text-ink-soft" />
      <span className="min-w-0 flex-1"><span className="block font-semibold group-hover:text-accent">{title}</span>{desc && <span className="block truncate text-xs text-ink-soft">{desc}</span>}</span>
      <Go size={16} className="shrink-0 transition group-hover:text-accent" />
    </Tag>
  );
}

// Màu môn pha với màu chữ: đủ đậm ở nền sáng, đủ sáng ở nền tối.
const tint = (c) => `color-mix(in srgb, ${c} 72%, var(--color-ink))`;

// Biểu tượng theo loại phần mềm, để mục nào cũng cùng một kiểu.
const TOOL_ICONS = [
  [/chrome|edge|firefox/i, Globe], [/designer|figma|canva/i, LayoutTemplate], [/github|gitlab/i, GitBranch],
  [/firebase|sql|database/i, Database], [/colab|kaggle|notebook/i, NotebookPen], [/pyqt|thư viện/i, Package],
  [/tiện ích|live server|extension/i, Puzzle], [/visual studio|vs code/i, CodeXml], [/python|node/i, Terminal],
  [/game ?maker/i, Gamepad2], [/web/i, Globe],
];
const toolIcon = (name = "") => TOOL_ICONS.find(([re]) => re.test(name))?.[1] || Download;

// Nút chép lệnh cài.
function CopyCmd({ cmd }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(cmd); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* trình duyệt chặn chép: vẫn đọc được lệnh */ }
  };
  return (
    <button type="button" onClick={copy} aria-label={`Chép lệnh ${cmd}`} title="Bấm để chép lệnh"
      className="relative z-10 inline-flex max-w-full items-center gap-1.5 rounded-md border border-line bg-paper px-2 py-1 font-mono text-[11px] text-ink transition hover:border-ink">
      <span className="truncate">{cmd}</span>
      {done ? <Check size={12} className="shrink-0 text-mint" /> : <Copy size={12} className="shrink-0 text-ink-soft" />}
      <span className="sr-only" aria-live="polite">{done ? "Đã chép" : ""}</span>
    </button>
  );
}

// Số cột theo số mục để hàng luôn đầy, không có ô trống.
const TOOL_COLS = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4", 5: "lg:grid-cols-5", 6: "sm:grid-cols-2 lg:grid-cols-3" };

// Phần mềm cần cài của môn đang chọn: một khung chung, các ô cao bằng nhau, cùng kiểu với thẻ khoá bên dưới.
function Tools({ group, items, color }) {
  const n = items.length;
  if (!n) return null;
  // Từ 3 mục trở lên, trên máy tính mỗi ô xếp dọc; ít mục hoặc trên điện thoại thì xếp ngang thành dòng.
  const tall = n >= 3;
  return (
    <section className="chunk mb-4 overflow-hidden" aria-labelledby="tools-title">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3" style={{ background: `${color}14` }}>
        <h2 id="tools-title" className="font-display text-xl font-bold">Cần cài đặt</h2>
        <span className="font-mono text-xs text-ink-soft">{n} mục</span>
      </div>
      <div className="overflow-hidden">
        <div className={`-mb-px -mr-px grid ${TOOL_COLS[n] ?? "sm:grid-cols-2 lg:grid-cols-4"}`}>
          {items.map((t, i) => {
            const Icon = toolIcon(t.name);
            return (
              <div key={`${t.url}-${i}`} className={`group relative flex gap-3 border-b border-r border-line px-4 py-3 transition hover:bg-paper ${tall ? "items-start lg:flex-col lg:py-4" : "items-center"}`}>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: `${color}1f`, color: tint(color) }}><Icon size={18} /></span>
                <div className={`min-w-0 flex-1 pr-6 ${tall ? "lg:pr-0" : ""}`}>
                  <a href={t.url} target="_blank" rel="noreferrer" onClick={() => track("click_resource", "", "")} className="block font-semibold leading-snug after:absolute after:inset-0 group-hover:text-accent">{t.name}</a>
                  {t.note && <p className="mt-1 text-xs leading-relaxed text-ink-soft">{t.note}</p>}
                  {t.cmd && <div className="mt-2"><CopyCmd cmd={t.cmd} /></div>}
                </div>
                <ArrowUpRight size={16} className={`pointer-events-none absolute right-4 text-ink-soft transition group-hover:text-accent ${tall ? "top-4" : "top-1/2 -translate-y-1/2"}`} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// Hướng dẫn làm slides: một mục chung cho cả môn. Khoá không thuyết trình thì ghi rõ.
// Computer Science chưa chốt cách thuyết trình nên tạm chưa hiện.
const NO_GUIDE = ["Computer Science"];
function SlidesGuide({ group }) {
  const { site } = useSite();
  const prefix = SUBJECT_PREFIX[group];
  if (isRobotics({ code: prefix }) || NO_GUIDE.includes(group)) return null;
  const skip = LEVELS.filter((l) => NO_PRESENTATION.includes(`${prefix}${LEVEL_SUFFIX[l.id]}`)).map((l) => l.label);
  return (
    <section className="chunk mt-4 overflow-hidden">
      <Row to={GUIDE_PATH} icon={Presentation} title="Hướng dẫn làm slides" desc={`Thuyết trình buổi 14, ${skip.length ? `trừ khoá ${skip.join(", ")}` : "dùng cho mọi khoá"}`} />
      {isUrl(site.slides?.samplesUrl) && <Row to={SAMPLES_PATH} icon={Images} title="Slides mẫu của học sinh" desc="Bài thuyết trình của các bạn khoá trước" />}
    </section>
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
        <p className="mt-2 max-w-2xl text-ink-soft">Chọn môn để lấy phần mềm cần cài, sách bài học, sản phẩm tham khảo, hình ảnh và file làm bài của từng khoá.</p>
      </div>
      <div className="mb-6"><SubjectChips value={group} onChange={(v) => setParams({ mon: v }, { replace: true })} options={SUBJECT_GROUPS} /></div>
      <Tools group={group} items={toolsOf(group, presets)} color={g.color} />
      <div className="grid gap-4 md:grid-cols-3">
        {LEVELS.map((l) => {
          const code = `${SUBJECT_PREFIX[group]}${LEVEL_SUFFIX[l.id]}`;
          const p = presets?.[code] || (group === "ARM" ? presets?.ARM : null) || {};
          const extra = (resources || []).filter((r) => r.group === group && (!r.level || r.level === l.id));
          return (
            <section key={l.id} id={`khoa-${l.id}`} className={`chunk overflow-hidden scroll-mt-24 transition ${khoa === l.id ? "ring-2 ring-offset-2 ring-offset-paper" : ""}`} style={khoa === l.id ? { "--tw-ring-color": l.hex } : undefined}>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3" style={{ borderTop: `4px solid ${l.hex}`, background: `${g.color}14` }}>
                <h2 className="font-display text-xl font-bold">{l.label}</h2>
                <span className="flex min-w-0 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-xs font-semibold" style={{ color: tint(g.color), borderColor: `${g.color}66`, background: `${g.color}1f` }}>
                  <GroupEmoji group={group} size={20} /><span className="truncate">{group}</span>
                </span>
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
      <SlidesGuide group={group} />
    </div>
  );
}
