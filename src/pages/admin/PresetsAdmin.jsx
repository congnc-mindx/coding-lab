import { useMemo, useState } from "react";
import { Check, ExternalLink, Search } from "lucide-react";
import { api } from "../../lib/store";
import { isRobotics } from "../../lib/subjects";
import { LINK_KEYS, SHOWDOWN_URL, hasPresentation, presetKey } from "../../lib/presets";
import { Toggle } from "./ui";
import { isActive } from "../../lib/visibility";
import { normalize, isUrl } from "../../lib/text";
import { GroupEmoji } from "../../components/Badges";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import { SearchInput } from "../../components/ui";

const CODES = [
  ["Scratch", ["SB", "SA", "SI"]], ["Game Maker", ["GB", "GA", "GI"]], ["Python", ["PTB", "PTA", "PTI"]],
  ["JavaScript", ["JSB", "JSA", "JSI"]], ["Computer Science", ["CSB", "CSA", "CSI"]], ["PRE", ["PREB", "PREA", "PREI"]], ["ARM", ["ARM"]],
];
const LABELS = { slidesUrl: "Sách bài học", productUrl: "Sản phẩm tham khảo", resourceUrl: "Tài nguyên môn học" };

export default function PresetsAdmin() {
  const { classes, presets, setPresets } = useAdmin();
  const [draft, setDraft] = useState(presets);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(presets);

  const rows = useMemo(() => {
    const known = CODES.flatMap(([g, codes]) => codes.map((code) => ({ code, group: g })));
    const extra = [...new Set(classes.map(presetKey))].filter((k) => k && !known.some((r) => r.code === k)).map((code) => ({ code, group: classes.find((c) => presetKey(c) === code)?.group || "Khác" }));
    return [...known, ...extra].map((r) => ({ ...r, active: classes.filter((c) => isActive(c) && presetKey(c) === r.code) }));
  }, [classes]);
  const list = rows.filter((r) => !q || normalize(`${r.code} ${r.group}`).includes(normalize(q)));

  const set = (code, k, v) => setDraft((d) => ({ ...d, [code]: { ...(d[code] || {}), [k]: v } }));
  const save = async () => {
    const bad = Object.values(draft).flatMap((p) => LINK_KEYS.map((k) => p[k])).filter((u) => u && !isUrl(u));
    if (bad.length) return toast.err("Có link chưa đúng (cần bắt đầu bằng https://)");
    const clean = Object.fromEntries(Object.entries(draft).map(([c, p]) => [c, { ...Object.fromEntries(LINK_KEYS.filter((k) => p[k]?.trim()).map((k) => [k, p[k].trim()])), ...(typeof p.presentation === "boolean" ? { presentation: p.presentation } : {}) }]).filter(([, p]) => Object.keys(p).length));
    setBusy(true);
    try { await api.savePresets(clean); setPresets(clean); setDraft(clean); toast.ok("Đã lưu mẫu"); } catch (e) { toast.err(e.message); }
    setBusy(false);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <h1 className="font-display text-3xl font-extrabold">Mẫu theo mã lớp</h1>
          <p className="text-sm text-ink-soft">Link mặc định cho mọi lớp cùng mã (ví dụ GB). Lớp nào có link riêng thì dùng link riêng.</p>
        </div>
        <button onClick={() => setDraft(presets)} disabled={!dirty} className="btn btn-ghost">Hoàn tác</button>
        <button onClick={save} disabled={!dirty || busy} className="btn btn-primary"><Check size={16} /> {busy ? "Đang lưu..." : "Lưu mẫu"}</button>
      </div>
      <SearchInput className="mt-5 max-w-sm" placeholder="Tìm mã (GB, PTB...)" value={q} onChange={setQ} />
      <div className="mt-4 space-y-3">
        {list.map((r) => {
          const p = draft[r.code] || {};
          const own = r.active.filter((c) => LINK_KEYS.some((k) => c[k]));
          const robot = r.active.some(isRobotics) || isRobotics({ code: r.code });
          const keys = robot ? ["resourceUrl"] : LINK_KEYS;
          return (
            <section key={r.code} className="chunk p-4">
              <div className="flex flex-wrap items-center gap-3">
                <GroupEmoji group={r.group} size={34} />
                <span className="font-mono text-lg font-semibold">{r.code}</span>
                <span className="text-sm text-ink-soft">{r.group}</span>
                <span className="font-mono text-xs text-ink-soft">{r.active.length} lớp đang học{own.length ? ` · ${own.length} lớp có link riêng` : ""}</span>
                {robot ? <span className="ml-auto text-xs text-ink-soft">Môn robot · không có sách bài học, cuối khoá chia nhóm</span> : <span className="ml-auto"><Toggle small checked={hasPresentation({ code: r.code }, draft)} onChange={(v) => setDraft((d) => ({ ...d, [r.code]: { ...(d[r.code] || {}), presentation: v } }))}
                  label={hasPresentation({ code: r.code }, draft) ? "Thuyết trình cuối khoá" : <span>Không thuyết trình · <a href={SHOWDOWN_URL} target="_blank" rel="noreferrer" className="text-accent hover:underline" onClick={(e) => e.stopPropagation()}>Coding Showdown</a></span>} /></span>}
              </div>
              <div className={`mt-3 grid gap-2 ${robot ? "" : "md:grid-cols-3"}`}>
                {keys.map((k) => (
                  <label key={k} className="block">
                    <span className="label">{LABELS[k]}</span>
                    <div className="flex gap-1.5">
                      <input className={`field !py-2 text-sm ${p[k] && !isUrl(p[k]) ? "!border-coral" : ""}`} placeholder="https://" value={p[k] || ""} onChange={(e) => set(r.code, k, e.target.value)} />
                      {isUrl(p[k]) && <a href={p[k]} target="_blank" rel="noreferrer" className="btn btn-ghost !px-2.5 !py-2" title="Mở thử"><ExternalLink size={15} /></a>}
                    </div>
                  </label>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
