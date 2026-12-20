import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { SiteContext } from "../../hooks/useSite";
import useAsync from "../../hooks/useAsync";
import { api } from "../../lib/store";
import { DEFAULT_SITE } from "../../lib/defaults";
import { scrollToId } from "../../components/SmoothScroll";
import Logo from "../../components/Logo";

function Nav({ brand }) {
  const [scrolled, setScrolled] = useState(false);
  const nav = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const go = (id) => {
    if (pathname !== "/") { nav("/"); setTimeout(() => scrollToId(id), 450); } else scrollToId(id);
  };
  const links = [["classes", "Tìm lớp"], ["journey", "Lộ trình"], ["selfstudy", "Tự học thêm"]];
  return (
    <header className={`no-print sticky top-0 z-40 border-b transition-colors ${scrolled ? "border-line bg-paper/85 backdrop-blur" : "border-transparent bg-paper"}`}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Về trang chủ">
          <Logo size={30} />
          <span className="font-display text-lg font-extrabold">{brand}</span>
        </Link>
        <div className="ml-auto flex items-center gap-1">
          {links.map(([id, label]) => (
            <button key={id} onClick={() => go(id)} className="hidden rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition hover:text-ink md:block">{label}</button>
          ))}
          <button onClick={() => go("classes")} className="btn btn-primary ml-2 py-2 text-sm md:hidden">Tìm lớp</button>
        </div>
      </nav>
    </header>
  );
}

function Footer({ site }) {
  return (
    <footer className="no-print mt-28 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-8 px-5 py-10">
        <div className="max-w-sm">
          <div className="flex items-center gap-2.5"><Logo size={28} /><span className="font-display text-lg font-extrabold">{site.brand}</span></div>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">{site.footerNote}</p>
        </div>
        <div>
          <p className="kicker !text-ink-soft">Tự học thêm</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-1.5 text-sm">
            {site.selfStudy.items.map((i) => (
              <li key={i.id}><a href={i.url} target="_blank" rel="noreferrer" className="text-ink-soft hover:text-accent">{i.title}</a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-2 border-t border-line px-5 py-4 font-mono text-xs text-ink-soft">
        <span>© {new Date().getFullYear()} {site.brand}</span><span>Thắc mắc gì, nhắn thầy trong nhóm lớp.</span>
      </div>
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
  useEffect(() => { document.title = `${ctx.site.brand} – Đề và tài liệu các lớp thầy Công`; }, [ctx.site.brand]);

  return (
    <SiteContext.Provider value={ctx}>
      <motion.div className="no-print fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-accent" style={{ scaleX: bar }} />
      <div className="relative min-h-screen overflow-x-clip">
        <Nav brand={ctx.site.brand} />
        <AnimatePresence mode="wait" initial={false}>
          <motion.main key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}>
            {outlet}
          </motion.main>
        </AnimatePresence>
        <Footer site={ctx.site} />
      </div>
    </SiteContext.Provider>
  );
}
