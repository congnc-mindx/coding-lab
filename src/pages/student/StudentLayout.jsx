import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { BookOpenCheck, Compass, Sparkles, Type } from "lucide-react";
import { SiteContext } from "../../hooks/useSite";
import { useBigText } from "../../hooks/usePrefs";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { DEFAULT_SITE } from "../../lib/defaults";
import { scrollToId } from "../../components/SmoothScroll";
import Logo from "../../components/Logo";

function Nav({ brand }) {
  const [big, setBig] = useBigText();
  const [scrolled, setScrolled] = useState(false);
  const nav = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const go = (id) => {
    if (pathname !== "/") { nav("/"); setTimeout(() => scrollToId(id), 450); } else scrollToId(id);
  };
  const links = [["classes", "Tìm lớp", Compass], ["journey", "Lộ trình", BookOpenCheck], ["selfstudy", "Tự học", Sparkles]];
  return (
    <header className="no-print sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <motion.nav initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 22 }}
        className={`mx-auto flex max-w-6xl items-center gap-2 rounded-2xl border-2 px-3 py-2 transition-all duration-300 ${scrolled ? "border-ink bg-white/90 shadow-chunk backdrop-blur" : "border-transparent bg-transparent"}`}>
        <Link to="/" className="flex items-center gap-2 pr-2" aria-label="Về trang chủ">
          <Logo size={36} />
          <span className="font-display text-2xl font-extrabold leading-none tracking-tight">{brand}</span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          {links.map(([id, label, Icon]) => (
            <button key={id} onClick={() => go(id)} className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-ink-soft transition hover:bg-violet-soft hover:text-violet md:flex">
              <Icon size={16} /> {label}
            </button>
          ))}
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => setBig(!big)} title="Phóng to / thu nhỏ chữ" aria-pressed={big}
            className={`ml-1 flex h-10 items-center gap-1 rounded-xl border-2 border-ink px-3 font-display text-lg font-extrabold shadow-chunk-sm ${big ? "bg-sun" : "bg-white"}`}>
            <Type size={16} /> Aa
          </motion.button>
          <button onClick={() => go("classes")} className="btn btn-primary ml-1 !py-2 md:hidden">Tìm lớp</button>
        </div>
      </motion.nav>
    </header>
  );
}

function Footer({ site }) {
  return (
    <footer className="no-print mt-24 border-t-2 border-ink bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2"><Logo size={34} /><span className="font-display text-2xl font-extrabold">{site.brand}</span></div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/70">{site.footerNote}</p>
        </div>
        <div>
          <h4 className="font-display text-lg font-bold text-sun">Trên trang có gì</h4>
          <ul className="mt-2 space-y-1.5 text-sm text-white/75">
            <li>Đề checkpoint buổi 5 · 9 · 14 · Trial</li><li>Slide bài học của lớp</li><li>Sản phẩm cuối khoá</li><li>Tài nguyên môn học</li>
          </ul>
        </div>
        <div>
          <h4 className="font-display text-lg font-bold text-mint">Tự học thêm</h4>
          <ul className="mt-2 space-y-1.5 text-sm text-white/75">
            {site.selfStudy.items.slice(0, 4).map((i) => (
              <li key={i.id}><a href={i.url} target="_blank" rel="noreferrer" className="hover:text-white hover:underline">{i.title}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">© {new Date().getFullYear()} {site.brand} · Học vui – code chạy</div>
    </footer>
  );
}

export default function StudentLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const { data, loading } = useAsync(async () => {
    const [site, classes, resources] = await Promise.all([api.getSite(), api.listPublicClasses(), api.listResources()]);
    return { site, classes, resources };
  }, []);
  const ctx = { site: data?.site || DEFAULT_SITE, classes: data?.classes || [], resources: data?.resources || [], loading };
  useEffect(() => { document.title = `${ctx.site.brand} – Góc học tập của lớp lập trình`; }, [ctx.site.brand]);

  return (
    <SiteContext.Provider value={ctx}>
      <motion.div className="no-print fixed inset-x-0 top-0 z-50 h-1.5 origin-left bg-gradient-to-r from-violet via-pink to-sun" style={{ scaleX: bar }} />
      <div className="relative min-h-screen overflow-x-clip">
        <Nav brand={ctx.site.brand} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.main key={location.pathname} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
            {outlet}
          </motion.main>
        </AnimatePresence>
        <Footer site={ctx.site} />
      </div>
    </SiteContext.Provider>
  );
}
