import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Menu, MessageSquarePlus, X } from "lucide-react";
import { AnimatePresence, motion, useScroll } from "motion/react";
import { SiteContext } from "../../hooks/useSite";
import { api } from "../../lib/store";
import { DEFAULT_SITE } from "../../lib/defaults";
import { isPreview, stopPreview } from "../../lib/preview";
import { scrollToId, scrollToTop, useSmoothScroll } from "../../components/SmoothScroll";
import Logo from "../../components/Logo";
import ThemeToggle from "../../components/ThemeToggle";
import { toast } from "../../components/Toaster";
import FeedbackModal from "../../components/FeedbackModal";
import GuideBot from "../../components/GuideBot";
import { setBaseTitle } from "../../hooks/useTitle";
import { openFeedback } from "../../lib/feedback";
import { hiddenOn } from "../../lib/guide";
import { GUIDE_PATH, SAMPLES_PATH } from "../../lib/presets";
import { isUrl } from "../../lib/text";

function Nav({ brand }) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const nav = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { setMenu(false); }, [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const go = (id) => {
    if (pathname !== "/") { nav("/"); setTimeout(() => scrollToId(id), 60); } else scrollToId(id);
  };
  // Vào lớp: về đầu trang chủ và đặt con trỏ vào ô mã lớp.
  const enter = () => {
    const f = () => { window.scrollTo({ top: 0, behavior: "smooth" }); setTimeout(() => document.getElementById("class-code")?.focus(), 250); };
    if (pathname !== "/") { nav("/"); setTimeout(f, 80); } else f();
  };
  const links = [["journey", "Lộ trình"], ["selfstudy", "Tự học thêm"]];
  const route = (to, label) => <Link to={to} className={`hidden whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition hover:text-ink md:block ${pathname.startsWith(to) ? "text-ink" : "text-ink-soft"}`}>{label}</Link>;
  return (
    <header className={`no-print sticky top-0 z-40 border-b transition-colors ${scrolled ? "border-line bg-paper/85 backdrop-blur" : "border-transparent bg-paper"}`}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Về trang chủ">
          <Logo size={30} />
          <span className="font-display text-lg font-extrabold">{brand}</span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          {links.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} className="hidden rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink lg:block">{label}</button>
          ))}
          {route("/tai-lieu", "Tài nguyên")}
          {route(GUIDE_PATH, "Làm slides")}
          {route("/hoc-thu", "Học thử")}
          {!hiddenOn(pathname) && <button type="button" onClick={openFeedback} className="hidden rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink lg:block">Góp ý</button>}
          <ThemeToggle className="ml-1 !py-2.5 max-sm:hidden" />
          <button onClick={enter} className="btn btn-primary ml-2 py-2 text-sm">Vào lớp</button>
          <button onClick={() => setMenu((m) => !m)} className="ml-1 grid h-10 w-10 place-items-center rounded-lg border border-line bg-white lg:hidden" aria-label="Menu" aria-expanded={menu}>{menu ? <X size={18} /> : <Menu size={18} />}</button>
        </div>
      </nav>
      {menu && (
        <div className="border-t border-line bg-paper px-5 pb-4 pt-2 lg:hidden" onClick={() => setMenu(false)}>
          {[["/", "Trang chủ"], ["/tai-lieu", "Tài nguyên môn học"], [GUIDE_PATH, "Làm slides"], ["/hoc-thu", "Học thử"], ["/hoc-thu/danh-gia", "Phiếu đánh giá trải nghiệm"]].map(([to, label]) => (
            <Link key={to} to={to} className={`block rounded-lg px-3 py-3 font-semibold ${pathname === to ? "bg-white text-ink" : "text-ink-soft"}`}>{label}</Link>
          ))}
          {links.map(([id, label]) => <button key={id} onClick={() => go(id)} className="block w-full rounded-lg px-3 py-3 text-left font-semibold text-ink-soft">{label}</button>)}
          {!hiddenOn(pathname) && <button type="button" onClick={openFeedback} className="block w-full rounded-lg px-3 py-3 text-left font-semibold text-ink-soft">Góp ý về trang web</button>}
          <div className="mt-2 px-1 sm:hidden" onClick={(e) => e.stopPropagation()}><ThemeToggle label /></div>
        </div>
      )}
    </header>
  );
}

// Phiếu đánh giá có thanh nút dính đáy màn hình nên đặt các nút nổi cao hơn.
const cornerBottom = (pathname, up = 0) => `calc(${(pathname === "/hoc-thu/danh-gia" ? 5.5 : 1.25) + up}rem + env(safe-area-inset-bottom))`;

// Nút lên đầu trang: nổi ở góc dưới bên phải, chỉ hiện khi đã cuộn xuống.
function BackToTop() {
  const { pathname } = useLocation();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 400);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // Nằm trên nút Trợ giúp (trang làm bài không có nút đó).
  const bottom = cornerBottom(pathname, hiddenOn(pathname) ? 0 : 3.5);
  return (
    <AnimatePresence>
      {show && (
        <motion.button type="button" onClick={scrollToTop} aria-label="Lên đầu trang" title="Lên đầu trang"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.2 }} style={{ bottom }}
          className="no-print fixed right-4 z-30 grid h-11 w-11 place-items-center rounded-lg border border-line bg-white text-ink-soft shadow-chunk-lg transition-colors hover:border-ink hover:text-ink sm:right-5"><ArrowUp size={18} /></motion.button>
      )}
    </AnimatePresence>
  );
}

// Dải mời góp ý ngay trên chân trang, có ở mọi trang trừ lúc làm bài.
function FeedbackStrip() {
  const { pathname } = useLocation();
  if (hiddenOn(pathname)) return null;
  return (
    <section className="no-print mx-auto mt-20 max-w-6xl px-5 sm:mt-24">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl border border-line bg-accent-soft p-5">
        <div className="min-w-0 flex-1 basis-72">
          <h2 className="font-display text-xl font-bold">Trang web có gì cần sửa không?</h2>
          <p className="mt-1 text-ink-soft">Thấy lỗi, muốn thêm gì hoặc thích phần nào thì viết vài dòng. Không cần ghi tên.</p>
        </div>
        <button type="button" onClick={openFeedback} className="btn btn-primary"><MessageSquarePlus size={16} /> Gửi góp ý</button>
      </div>
    </section>
  );
}

// Chân trang: thương hiệu + 3 cột liên kết + dòng ghi công. Trên điện thoại xếp 2 cột gọn.
function Footer({ site }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const go = (id) => { if (pathname !== "/") { nav("/"); setTimeout(() => scrollToId(id), 80); } else scrollToId(id); };
  const explore = [
    ["Tài nguyên môn học", () => nav("/tai-lieu")],
    ["Hướng dẫn làm slides", () => nav(GUIDE_PATH)],
    ...(isUrl(site.slides?.samplesUrl) ? [["Slides mẫu của học sinh", () => nav(SAMPLES_PATH)]] : []),
    ["Lộ trình checkpoint", () => go("journey")],
    ["Làm bài học thử", () => nav("/hoc-thu")],
    ["Phiếu đánh giá trải nghiệm", () => nav("/hoc-thu/danh-gia")],
    ["Hỏi nhanh – đáp gọn", () => go("faq")],
  ];
  const contact = (site.maker?.links || []).filter((l) => l.url);
  const Col = ({ title, children }) => (
    <div className="min-w-0">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">{title}</p>
      <ul className="mt-3 space-y-2 text-[15px]">{children}</ul>
    </div>
  );
  const item = "group inline-flex max-w-full items-center gap-1.5 text-ink/80 transition hover:text-accent";
  return (
    <footer className="no-print relative mt-16 overflow-hidden border-t border-line bg-white">
      {/* vệt sáng chạy dọc mép trên */}
      <motion.div aria-hidden className="absolute inset-x-0 top-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #2F7DE1, #7A4FE0, #E8590C, transparent)", backgroundSize: "200% 100%" }}
        animate={{ backgroundPositionX: ["0%", "200%"] }} transition={{ repeat: Infinity, duration: 6, ease: "linear" }} />
      <div aria-hidden className="grid-bg pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_top,black,transparent_70%)]" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-9 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-10">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5"><Logo size={32} /><span className="font-display text-xl font-extrabold">{site.brand}</span></div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">{site.footerNote}</p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-paper px-3 py-2 font-mono text-xs text-ink-soft">
            <span className="text-mint">$</span> echo <span className="text-ink">"học thật, làm thật"</span><span className="h-3.5 w-1.5 animate-pulse bg-accent" />
          </div>
        </div>
        <Col title="Khám phá">
          {explore.map(([t, f]) => <li key={t}><button type="button" onClick={f} className={`${item} text-left`}>{t}</button></li>)}
        </Col>
        <Col title="Tự học thêm">
          {site.selfStudy.items.map((i) => (
            <li key={i.id}><a href={i.url} target="_blank" rel="noreferrer" className={item}><span className="truncate">{i.title}</span><ArrowUpRight size={13} className="shrink-0 opacity-0 transition group-hover:opacity-100" /></a></li>
          ))}
        </Col>
        <Col title="Liên hệ">
          {contact.map((l) => (
            <li key={l.url}><a href={l.url} target={l.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" className={item}><span className="truncate">{l.label}</span><ArrowUpRight size={13} className="shrink-0 opacity-0 transition group-hover:opacity-100" /></a></li>
          ))}
          <li><button type="button" onClick={() => document.getElementById("class-code") ? document.getElementById("class-code").focus() : nav("/")} className={`${item} text-left`}>Vào lớp bằng mã lớp</button></li>
          {!hiddenOn(pathname) && <li><button type="button" onClick={openFeedback} className={`${item} text-left`}>Góp ý về trang web</button></li>}
        </Col>
      </div>
      <div className="relative border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 py-4 pl-5 pr-20 font-mono text-xs text-ink-soft sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.brand} · dự án hỗ trợ học tập, không thương mại</span>
          <span>Một sản phẩm phù phép bởi <a href="https://congnc-mindx.github.io/ong-ban-chi-code/" target="_blank" rel="noreferrer" className="font-semibold text-ink hover:text-accent">Chí Công</a></span>
        </div>
      </div>
    </footer>
  );
}

const CACHE = "lm-public-v2";
const readCache = () => { if (isPreview()) return null; try { return JSON.parse(localStorage.getItem(CACHE)); } catch { return null; } };

function PreviewBar() {
  return (
    <div className="no-print sticky top-0 z-50 flex items-center justify-center gap-3 bg-ink px-4 py-2 font-mono text-xs text-white">
      <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
      XEM THỬ: thấy thêm lớp đang ẩn và đề chưa mở. Học sinh không thấy các mục này.
      <button onClick={() => { stopPreview(); localStorage.removeItem(CACHE); window.location.reload(); }} className="rounded border border-white/30 px-2 py-0.5 hover:bg-white/10">Thoát</button>
    </div>
  );
}

export default function StudentLayout() {
  useSmoothScroll();
  const outlet = useOutlet();
  const { pathname } = useLocation();
  const { scrollYProgress } = useScroll();
  // Hiện ngay dữ liệu lần trước (nếu có), rồi lặng lẽ cập nhật bản mới.
  const [data, setData] = useState(readCache);
  const [loading, setLoading] = useState(!data);
  useEffect(() => {
    // Theo dõi trực tiếp: giáo viên sửa trong quản trị thì trang đổi theo, không cần tải lại.
    const stop = api.watchPublic((next) => {
      setData((d) => ({ ...d, ...next })); setLoading(false);
      if (!isPreview()) try { localStorage.setItem(CACHE, JSON.stringify({ ...next, classes: [] })); } catch { /* đầy */ }
    }, () => setLoading(false));
    // Không tải danh sách lớp cho học sinh (mỗi bạn chỉ vào lớp của mình bằng mã lớp). Xem thử thì có.
    let alive = true;
    if (isPreview()) api.listPublicClasses().then((classes) => alive && setData((d) => ({ ...d, classes }))).catch(() => toast.err("Chưa tải được danh sách lớp để xem thử"));
    return () => { alive = false; stop(); };
  }, []);
  const ctx = { site: data?.site || DEFAULT_SITE, classes: data?.classes || [], resources: data?.resources || [], presets: data?.presets || {}, loading };
  useEffect(() => setBaseTitle(`${ctx.site.brand} – Đề và tài liệu các lớp lập trình`), [ctx.site.brand]);

  return (
    <SiteContext.Provider value={ctx}>
      <motion.div className="no-print fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-accent" style={{ scaleX: scrollYProgress }} />
      {isPreview() && <PreviewBar />}
      <div className="relative min-h-screen overflow-x-clip">
        <Nav brand={ctx.site.brand} />
        <main>{outlet}</main>
        <FeedbackStrip />
        <Footer site={ctx.site} />
      </div>
      <BackToTop />
      <GuideBot bottom={cornerBottom(pathname)} />
      <FeedbackModal />
    </SiteContext.Provider>
  );
}
