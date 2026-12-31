import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { Eye, EyeOff, GripVertical, Laptop, Megaphone, MessageCircleQuestion, Plus, Presentation, RotateCcw, Rows3, Smartphone, Sparkles, Trash2, Type, UploadCloud, FolderOpen } from "lucide-react";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { SECTION_META } from "../../lib/defaults";
import { LEVELS, RESOURCE_KINDS, SUBJECT_GROUPS } from "../../lib/constants";
import { isUrl } from "../../lib/text";
import { isVisible } from "../../lib/visibility";
import { HomeView } from "../student/Home";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import AskedQuestions from "./AskedQuestions";
import { Field, Seg, Select, Toggle } from "./ui";

const TABS = [
  ["hero", "Đầu trang", Type],
  ["notice", "Thông báo", Megaphone],
  ["layout", "Bố cục", Rows3],
  ["slides", "Slides mẫu", Presentation],
  ["self", "Góc tự học", Sparkles],
  ["faq", "Hỏi đáp", MessageCircleQuestion],
  ["res", "Tài nguyên môn", FolderOpen],
];
const rid = () => Math.random().toString(36).slice(2, 9);

function Handle({ controls }) {
  return <span onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none rounded-md p-1 text-ink-soft hover:bg-cream active:cursor-grabbing"><GripVertical size={18} /></span>;
}

function SortRow({ value, children }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={value} dragListener={false} dragControls={controls} whileDrag={{ scale: 1.02, boxShadow: "6px 6px 0 #1E1B3A" }}
      className="chunk-sm flex items-start gap-2 p-2.5">
      <Handle controls={controls} />
      <div className="min-w-0 flex-1">{children}</div>
    </Reorder.Item>
  );
}

function Preview({ site, mobile }) {
  const { classes } = useAdmin();
  const { data: resources } = useAsync(() => api.listResources(), []);
  const box = useRef(null);
  const [scale, setScale] = useState(0.5);
  const W = mobile ? 390 : 1280;
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, (el.clientWidth - 2) / W)));
    ro.observe(el); return () => ro.disconnect();
  }, [W]);
  const pub = classes.filter(isVisible);
  return (
    <div ref={box} className="chunk relative h-[calc(100vh-170px)] min-h-[520px] overflow-hidden bg-paper">
      <div className="scrollbar-thin absolute inset-0 overflow-y-auto overflow-x-hidden" data-lenis-prevent>
        <div style={{ width: W, transform: `scale(${scale})`, transformOrigin: "top left", marginLeft: mobile ? `calc(50% - ${(W * scale) / 2}px)` : 0 }}>
          <div className="pointer-events-auto py-4">
            <HomeView site={site} classes={pub.length ? pub : classes.slice(0, 6)} resources={resources || []} loading={false} preview />
          </div>
        </div>
      </div>
      <span className="absolute right-3 top-3 rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-bold shadow-chunk-sm">Xem trước trực tiếp · {Math.round(scale * 100)}%</span>
    </div>
  );
}

function Resources() {
  const { data, loading, setData } = useAsync(() => api.listResources(), []);
  const [form, setForm] = useState({ title: "", url: "", group: "Python", level: "", kind: "drive" });
  const add = async () => {
    if (!form.title.trim() || !isUrl(form.url)) return toast.err("Cần tên và link https:// hợp lệ");
    const r = await api.saveResource({ ...form, title: form.title.trim(), url: form.url.trim() });
    setData((l) => [...(l || []), r]); setForm((f) => ({ ...f, title: "", url: "" })); toast.ok("Đã thêm tài nguyên");
  };
  const del = async (id) => { await api.deleteResource(id); setData((l) => l.filter((x) => x.id !== id)); };
  if (loading) return <Spinner />;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">Tài nguyên dùng chung theo môn — hiện ở trang chủ và tự gắn vào trang lớp cùng môn (lưu ngay, không cần bấm Xuất bản).</p>
      <div className="chunk-sm grid gap-3 p-3 sm:grid-cols-2">
        <Field label="Tên"><input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Bộ hình nhân vật Scratch" /></Field>
        <Field label="Link"><input className="field" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://drive.google.com/..." /></Field>
        <Field label="Môn"><Select value={form.group} onChange={(v) => setForm({ ...form, group: v })} options={SUBJECT_GROUPS.map((g) => ({ value: g, label: g }))} /></Field>
        <Field label="Khoá"><Select value={form.level} onChange={(v) => setForm({ ...form, level: v })} options={[{ value: "", label: "Mọi khoá" }, ...LEVELS.map((l) => ({ value: l.id, label: l.label }))]} /></Field>
        <div className="sm:col-span-2 flex items-center gap-3"><Seg size="sm" value={form.kind} onChange={(k) => setForm({ ...form, kind: k })} options={RESOURCE_KINDS} /><button onClick={add} className="btn btn-primary ml-auto !py-2"><Plus size={16} /> Thêm</button></div>
      </div>
      <div className="space-y-2">
        {(data || []).map((r) => (
          <div key={r.id} className="chunk-sm flex items-center gap-2 px-3 py-2 text-sm">
            <span className="rounded bg-violet-soft px-1.5 text-xs font-bold text-violet">{r.group}</span>
            <span className="flex-1 truncate font-semibold">{r.title}</span>
            <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-ink-soft hover:underline">mở</a>
            <button onClick={() => del(r.id)} className="rounded p-1 hover:bg-cream"><Trash2 size={14} /></button>
          </div>
        ))}
        {!data?.length && <p className="text-sm text-ink-soft">Chưa có tài nguyên nào.</p>}
      </div>
    </div>
  );
}

export default function BuilderAdmin() {
  const { data: saved, loading, setData: setSaved } = useAsync(() => api.getSite(), []);
  const [site, setSite] = useState(null);
  const [tab, setTab] = useState("hero");
  const [mobile, setMobile] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (saved && !site) setSite(saved); }, [saved, site]);
  if (loading || !site) return <Spinner />;

  const dirty = JSON.stringify(site) !== JSON.stringify(saved);
  const set = (k, v) => setSite((s) => ({ ...s, [k]: v }));
  const setIn = (k, sub, v) => setSite((s) => ({ ...s, [k]: { ...s[k], [sub]: v } }));
  const publish = async () => { setBusy(true); try { await api.saveSite(site); setSaved(site); toast.ok("Đã xuất bản giao diện"); } catch (e) { toast.err(e.message); } setBusy(false); };
  const items = site.selfStudy.items;
  const setItems = (v) => setIn("selfStudy", "items", v);
  const updItem = (id, k, v) => setItems(items.map((i) => (i.id === id ? { ...i, [k]: v } : i)));
  const updFaq = (id, k, v) => set("faq", site.faq.map((i) => (i.id === id ? { ...i, [k]: v } : i)));

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1"><h1 className="font-display text-3xl font-extrabold">Giao diện trang</h1><p className="text-sm text-ink-soft">Sửa chữ, bật tắt, kéo thả thứ tự — bên phải đổi theo ngay. Bấm Xuất bản để học sinh thấy.</p></div>
        <Seg value={mobile ? "m" : "d"} onChange={(v) => setMobile(v === "m")} options={[{ id: "d", label: <span className="flex items-center gap-1"><Laptop size={14} />Máy tính</span> }, { id: "m", label: <span className="flex items-center gap-1"><Smartphone size={14} />Điện thoại</span> }]} />
        <button onClick={() => setSite(saved)} disabled={!dirty} className="btn btn-ghost"><RotateCcw size={16} /> Hoàn tác</button>
        <button onClick={publish} disabled={!dirty || busy} className="btn btn-primary"><UploadCloud size={16} /> {busy ? "Đang lưu..." : dirty ? "Xuất bản" : "Đã xuất bản"}</button>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[420px_1fr]">
        <div className="chunk p-3">
          <div className="flex flex-wrap gap-1 border-b border-ink/10 pb-3">
            {TABS.map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)} className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition ${tab === id ? "bg-ink text-white" : "text-ink-soft hover:bg-cream"}`}><Icon size={15} />{label}</button>
            ))}
          </div>
          <div className="scrollbar-thin max-h-[calc(100vh-250px)] space-y-4 overflow-y-auto p-1 pt-4" data-lenis-prevent>
            {tab === "hero" && <>
              <Field label="Tên trang"><input className="field" value={site.brand} onChange={(e) => set("brand", e.target.value)} /></Field>
              <Field label="Nhãn nhỏ phía trên"><input className="field" value={site.heroBadge} onChange={(e) => set("heroBadge", e.target.value)} /></Field>
              <Field label="Tiêu đề lớn" hint="Chữ đầu tiên được gạch chân màu vàng"><textarea className="field min-h-20" value={site.heroTitle} onChange={(e) => set("heroTitle", e.target.value)} /></Field>
              <Field label="Mô tả"><textarea className="field min-h-24" value={site.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} /></Field>
              <Field label="Dòng chân trang"><textarea className="field min-h-20" value={site.footerNote} onChange={(e) => set("footerNote", e.target.value)} /></Field>
            </>}
            {tab === "notice" && <>
              <Toggle checked={site.announcement.enabled} onChange={(v) => setIn("announcement", "enabled", v)} label="Hiện lưu ý dưới ô tìm lớp" />
              <Field label="Nội dung"><textarea className="field min-h-24" value={site.announcement.text} onChange={(e) => setIn("announcement", "text", e.target.value)} /></Field>
              <div><span className="label">Màu</span><Seg value={site.announcement.tone} onChange={(v) => setIn("announcement", "tone", v)} options={[{ id: "sun", label: "Vàng", color: "#FFC83D" }, { id: "mint", label: "Xanh lá", color: "#2BD9A6" }, { id: "sky", label: "Xanh dương", color: "#3DB4FF" }, { id: "coral", label: "Đỏ", color: "#FF6B6B" }]} /></div>
            </>}
            {tab === "layout" && <>
              <p className="text-sm text-ink-soft">Kéo biểu tượng ⋮⋮ để đổi thứ tự các mục trên trang chủ.</p>
              <Reorder.Group axis="y" values={site.sections} onReorder={(v) => set("sections", v)} className="space-y-2">
                {site.sections.map((s) => (
                  <SortRow key={s.id} value={s}>
                    <div className="flex items-center gap-2 py-1">
                      <span className={`flex-1 font-semibold ${s.visible ? "" : "text-ink-soft line-through"}`}>{SECTION_META[s.id].label}</span>
                      <button onClick={() => set("sections", site.sections.map((x) => (x.id === s.id ? { ...x, visible: !x.visible } : x)))} className="rounded-lg p-1.5 hover:bg-cream" title={s.visible ? "Ẩn" : "Hiện"}>{s.visible ? <Eye size={17} /> : <EyeOff size={17} />}</button>
                    </div>
                  </SortRow>
                ))}
              </Reorder.Group>
            </>}
            {tab === "slides" && <>
              <Field label="Link thư mục slides mẫu"><input className={`field ${site.slides.samplesUrl && !isUrl(site.slides.samplesUrl) ? "!border-coral" : ""}`} value={site.slides.samplesUrl} onChange={(e) => setIn("slides", "samplesUrl", e.target.value.trim())} placeholder="https://drive.google.com/drive/folders/..." /></Field>
              <p className="text-sm text-ink-soft">Dùng chung cho mọi môn. Thêm hoặc xoá file ngay trong thư mục Drive, web tự cập nhật. Thư mục cần chia sẻ ở mức Bất kỳ ai có đường liên kết, quyền Người xem. Để trống thì web ẩn phần slides mẫu.</p>
            </>}
            {tab === "self" && <>
              <Field label="Tiêu đề mục"><input className="field" value={site.selfStudy.title} onChange={(e) => setIn("selfStudy", "title", e.target.value)} /></Field>
              <Field label="Mô tả mục"><textarea className="field min-h-16" value={site.selfStudy.subtitle} onChange={(e) => setIn("selfStudy", "subtitle", e.target.value)} /></Field>
              <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-2">
                {items.map((it) => (
                  <SortRow key={it.id} value={it}>
                    <div className="grid gap-1.5">
                      <div className="flex gap-1.5"><input className="field !py-1.5 font-semibold" value={it.title} onChange={(e) => updItem(it.id, "title", e.target.value)} placeholder="Tên" /><input className="field !w-28 !py-1.5" value={it.tag} onChange={(e) => updItem(it.id, "tag", e.target.value)} placeholder="Nhãn" /></div>
                      <input className="field !py-1.5 text-sm" value={it.desc} onChange={(e) => updItem(it.id, "desc", e.target.value)} placeholder="Mô tả ngắn" />
                      <div className="flex gap-1.5"><input className={`field !py-1.5 text-sm ${it.url && !isUrl(it.url) ? "!border-coral" : ""}`} value={it.url} onChange={(e) => updItem(it.id, "url", e.target.value)} placeholder="https://" />
                        <button onClick={() => setItems(items.filter((x) => x.id !== it.id))} className="rounded-lg px-2 hover:bg-cream"><Trash2 size={15} /></button></div>
                    </div>
                  </SortRow>
                ))}
              </Reorder.Group>
              <button onClick={() => setItems([...items, { id: rid(), title: "Trang mới", tag: "Gợi ý", desc: "", url: "https://" }])} className="btn btn-ghost w-full !text-sm"><Plus size={15} /> Thêm gợi ý</button>
            </>}
            {tab === "faq" && <>
              <AskedQuestions onAdd={(q) => set("faq", [...site.faq, { id: rid(), q, a: "" }])} />
              <Reorder.Group axis="y" values={site.faq} onReorder={(v) => set("faq", v)} className="space-y-2">
                {site.faq.map((f) => (
                  <SortRow key={f.id} value={f}>
                    <div className="grid gap-1.5">
                      <div className="flex gap-1.5"><input className="field !py-1.5 font-semibold" value={f.q} onChange={(e) => updFaq(f.id, "q", e.target.value)} /><button onClick={() => set("faq", site.faq.filter((x) => x.id !== f.id))} className="rounded-lg px-2 hover:bg-cream"><Trash2 size={15} /></button></div>
                      <textarea className="field min-h-16 !py-1.5 text-sm" value={f.a} onChange={(e) => updFaq(f.id, "a", e.target.value)} />
                    </div>
                  </SortRow>
                ))}
              </Reorder.Group>
              <button onClick={() => set("faq", [...site.faq, { id: rid(), q: "Câu hỏi mới?", a: "" }])} className="btn btn-ghost w-full !text-sm"><Plus size={15} /> Thêm câu hỏi</button>
            </>}
            {tab === "res" && <Resources />}
          </div>
        </div>
        <Preview site={site} mobile={mobile} />
      </div>
    </div>
  );
}
