import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Navigate, NavLink, Route, Routes, Link } from "react-router-dom";
import { motion } from "motion/react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { BarChart3, ClipboardCheck, DoorOpen, Eye, FileText, Flag, Layers, LayoutTemplate, Lightbulb, LogOut, MessageSquareText, RefreshCw, School, Menu, Table2, X } from "lucide-react";
import SubmissionsAdmin from "./SubmissionsAdmin";
import ComplaintsAdmin from "./ComplaintsAdmin";
import FeedbackAdmin from "./FeedbackAdmin";
import RoomsAdmin, { useRooms } from "./RoomsAdmin";
import ThemeToggle from "../../components/ThemeToggle";
import { Modal } from "../../components/ui";
import { startPreview } from "../../lib/preview";
import { planAssignments } from "../../lib/assign";
import { isActive } from "../../lib/visibility";
import PresetsAdmin from "./PresetsAdmin";
import InheritModal from "./InheritModal";
import { HAS_SALARY, IS_DEMO, isAdminUser } from "../../lib/firebase";
import { auth, getSalary } from "../../lib/firebaseAuth";
import { api } from "../../lib/store";
import GuideBot from "../../components/GuideBot";
import Logo from "../../components/Logo";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import Dashboard from "./Dashboard";
import ClassesAdmin from "./ClassesAdmin";
import ExamsAdmin from "./ExamsAdmin";
import BuilderAdmin from "./BuilderAdmin";
import GradebookAdmin from "./GradebookAdmin";
import MessagesAdmin from "./MessagesAdmin";

const AdminCtx = createContext(null);
export const useAdmin = () => useContext(AdminCtx);

function Login({ onDemo }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pw);
      // Cùng email/mật khẩu thì đăng nhập luôn Salary Tracker (chỉ dùng khi đồng bộ).
      const sal = getSalary();
      if (sal) await signInWithEmailAndPassword(sal.auth, email.trim(), pw).catch(() => {});
    }
    catch (er) { setErr(er.code === "auth/too-many-requests" ? "Thử quá nhiều lần, đợi một lúc nhé." : "Email hoặc mật khẩu chưa đúng."); }
    setBusy(false);
  };
  return (
    <div className="dots-bg grid min-h-screen place-items-center px-5">
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="chunk w-full max-w-sm p-7 shadow-chunk-lg">
        <div className="flex items-center gap-2"><Logo size={40} /><span className="font-display text-3xl font-extrabold">Quản trị</span></div>
        <p className="mt-1 text-sm text-ink-soft">Chỉ tài khoản được chỉ định mới vào được.</p>
        {IS_DEMO ? (
          <>
            <div className="mt-5 rounded-xl border border-line bg-sun px-3 py-2 text-sm font-semibold">Chưa cấu hình Firebase (.env.local) → đang chạy chế độ demo, dữ liệu lưu trong trình duyệt.</div>
            <button type="button" onClick={onDemo} className="btn btn-primary mt-5 w-full">Vào thử chế độ demo</button>
          </>
        ) : (
          <>
            <div className="mt-5 space-y-3">
              <input className="field" type="email" autoComplete="username" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input className="field" type="password" autoComplete="current-password" placeholder="Mật khẩu" value={pw} onChange={(e) => setPw(e.target.value)} required />
            </div>
            {err && <p className="mt-3 text-sm font-semibold text-coral">{err}</p>}
            <button disabled={busy} className="btn btn-primary mt-5 w-full">{busy ? "Đang vào..." : "Đăng nhập"}</button>
          </>
        )}
        <Link to="/" className="mt-4 block text-center text-sm font-semibold text-ink-soft hover:text-violet">← Về trang học sinh</Link>
      </motion.form>
    </div>
  );
}

// Số buổi kiểm tra hôm nay (hiện cạnh mục Phòng thi).
function RoomBadge() {
  const n = useRooms().length;
  return n ? <span className="relative ml-auto rounded-full bg-mint px-1.5 font-mono text-[11px] font-bold text-white">{n}</span> : null;
}

const NAV = [
  ["/admin", "Báo cáo", BarChart3],
  ["/admin/phong-thi", "Phòng thi", DoorOpen],
  ["/admin/lop", "Lớp học & giao đề", School],
  ["/admin/bai-nop", "Bài nộp & điểm", ClipboardCheck],
  ["/admin/so-diem", "Sổ điểm", Table2],
  ["/admin/khieu-nai", "Khiếu nại", Flag],
  ["/admin/gop-y", "Góp ý về web", Lightbulb],
  ["/admin/tin-nhan", "Mẫu tin nhắn", MessageSquareText],
  ["/admin/de", "Ngân hàng đề", FileText],
  ["/admin/mau", "Mẫu theo mã lớp", Layers],
  ["/admin/giao-dien", "Giao diện trang", LayoutTemplate],
];

function SalaryLogin({ onDone, onClose }) {
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { await signInWithEmailAndPassword(getSalary().auth, email.trim(), pw); onDone(); }
    catch { setErr("Email hoặc mật khẩu Salary Tracker chưa đúng."); }
    setBusy(false);
  };
  return (
    <Modal open onClose={onClose} title="Đăng nhập Salary Tracker">
      <form id="salary-login" onSubmit={submit}>
        <p>Chỉ dùng để đọc danh sách lớp khi đồng bộ. Trình duyệt sẽ nhớ cho các lần sau.</p>
        <div className="mt-4 space-y-3">
          <input className="field" type="email" autoComplete="username" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="field" type="password" autoComplete="current-password" placeholder="Mật khẩu" value={pw} onChange={(e) => setPw(e.target.value)} required />
        </div>
        {err && <p className="mt-3 font-semibold text-coral">{err}</p>}
        <div className="mt-5 flex gap-2"><button type="button" onClick={onClose} className="btn btn-ghost flex-1">Huỷ</button><button disabled={busy} className="btn btn-primary flex-1">{busy ? "Đang vào..." : "Đăng nhập"}</button></div>
      </form>
    </Modal>
  );
}

function Shell({ user, onLogout }) {
  const [classes, setClasses] = useState([]);
  const [exams, setExams] = useState([]);
  const [presets, setPresets] = useState({});
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [menu, setMenu] = useState(false);
  const [openComplaints, setOpenComplaints] = useState(0);
  const [openFeedback, setOpenFeedback] = useState(0);
  useEffect(() => (user ? api.watchFeedback((l) => setOpenFeedback(l.filter((f) => f.status === "open").length), () => {}) : undefined), [user]);
  useEffect(() => (user ? api.watchComplaints((l) => setOpenComplaints(l.filter((c) => c.status === "open").length), () => {}) : undefined), [user]);
  const [askSalary, setAskSalary] = useState(false);

  // Đồng bộ đề đã giao của một lớp với lực học, ngân hàng đề và lịch buổi học.
  const examsRef = useRef([]);
  const reconcile = useCallback(async (cls, ex = examsRef.current) => {
    const plan = planAssignments(cls, ex);
    if (!plan.length) return cls;
    const next = { ...cls, assignments: { ...(cls.assignments || {}) } };
    for (const p of plan) {
      await api.setAssignment(cls.id, p.cp, p.exam, p.meta?.open, p.meta || { mode: p.mode });
      if (p.meta) next.assignments[p.cp] = p.meta; else if (p.mode === "none") next.assignments[p.cp] = { mode: "none" }; else delete next.assignments[p.cp];
    }
    return next;
  }, []);
  const reconcileAll = useCallback(async (list, ex) => {
    const out = [];
    for (const c of list) out.push(isActive(c) ? await reconcile(c, ex) : c);
    setClasses(out); return out;
  }, [reconcile]);
  useEffect(() => { examsRef.current = exams; }, [exams]);

  const reload = useCallback(async () => {
    let list = null;
    try {
      const [c, e, pr] = await Promise.all([api.listAllClasses(), api.listExams(), api.getPresets()]);
      setPresets(pr);
      // Lớp cũ chưa có trường "hidden": cho về chế độ tự hiện theo ngày khai giảng.
      const legacy = c.filter((x) => typeof x.hidden !== "boolean").map((x) => x.id);
      if (legacy.length) await api.bulkUpdateClasses(legacy, { hidden: false });
      // Bộ đề có sẵn trong mã nguồn: thêm vào ngân hàng đề nếu còn thiếu.
      const { BUNDLED_EXAMS } = await import("../../lib/bundledExams");
      const byId = new Map(e.map((x) => [x.id, x]));
      // thiếu thì thêm; bản trong mã nguồn mới hơn (bundleVersion) thì cập nhật
      const missing = BUNDLED_EXAMS.filter((x) => !byId.has(x.id) || (byId.get(x.id).bundleVersion || 1) < (x.bundleVersion || 1));
      const added = [];
      for (const ex of missing) added.push(await api.saveExam(ex, c));
      if (added.length) toast.ok(`Đã cập nhật ${added.length} đề có sẵn trong ngân hàng đề`);
      added.forEach((x) => byId.set(x.id, x));
      const allExams = [...byId.values()];
      examsRef.current = allExams; setExams(allExams);
      list = await reconcileAll(c.map((x) => (typeof x.hidden === "boolean" ? x : { ...x, hidden: false })), allExams);
    } catch (er) { toast.err(er.code === "permission-denied" ? `Firestore CodingLab từ chối — UID trong Rules phải là ${auth?.currentUser?.uid || ""}` : er.message); }
    setLoading(false);
    return list;
  }, []);
  useEffect(() => { reload(); }, [reload]);

  const [salaryOk, setSalaryOk] = useState(null);
  useEffect(() => {
    // Đăng nhập Salary Tracker được lưu trong trình duyệt; còn phiên thì tự đồng bộ mỗi lần mở trang quản trị.
    if (IS_DEMO || !HAS_SALARY) return;
    const sal = getSalary();
    sal.auth.authStateReady().then(() => {
      const ok = !!sal.auth.currentUser;
      setSalaryOk(ok);
      if (ok && !sessionStorage.getItem("lm-autosync")) { sessionStorage.setItem("lm-autosync", "1"); sync(true); }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lớp mới còn thiếu học sinh so với lớp cũ (tìm thấy khi đồng bộ): chờ quản trị xem và chọn.
  const [roster, setRoster] = useState({ review: [], errors: [] });
  const [queue, setQueue] = useState(null); // { items, i } khi đang xem lần lượt từng lớp
  const openReview = (items = roster.review) => items.length && setQueue({ items, i: 0 });
  const nextReview = () => setQueue((s) => (s && s.i + 1 < s.items.length ? { ...s, i: s.i + 1 } : null));
  const reviewDone = (item, r) => {
    setClasses((l) => l.map((c) => (c.id === item.to ? { ...c, ...r.patch } : c)));
    setRoster((s) => ({ ...s, review: s.review.filter((x) => x !== item) }));
    nextReview();
  };
  // Vừa kế thừa ở trang sửa lớp thì lớp đó không còn chờ xem.
  const clearReview = (id) => setRoster((s) => ({ ...s, review: s.review.filter((x) => x.to !== id) }));

  const sync = async (quiet = false) => {
    setSyncing(true);
    try {
      const r = await api.syncFromSalary();
      setSalaryOk(true);
      if (!quiet || r.added) toast.ok(`Đồng bộ xong: ${r.added} lớp mới, ${r.updated} lớp cập nhật`);
      const list = await reload();
      const code = (id) => list?.find((c) => c.id === id)?.code || id;
      const { copied, review, errors } = r.inherit;
      setRoster({ review, errors: errors.map((x) => ({ ...x, code: code(x.to) })) });
      if (copied.length === 1) toast.ok(`Đã chép ${copied[0].count} học sinh từ ${code(copied[0].from)} sang ${code(copied[0].to)}`);
      else if (copied.length) toast.ok(`Đã chép danh sách học sinh cho ${copied.length} lớp: ${copied.map((x) => code(x.to)).join(", ")}`);
      if (errors.length) toast.err(`Chưa kế thừa được học sinh cho ${errors.map((x) => code(x.to)).join(", ")}. ${errors[0].message}`);
      if (!quiet) openReview(review);
    } catch (er) {
      if (er.code === "salary/login") { setSalaryOk(false); if (!quiet) setAskSalary(true); }
      else if (er.code === "salary/denied") toast.err("Salary Tracker từ chối đọc lớp — kiểm tra VITE_SALARY_OWNER_UID và Rules bên salary-tracker");
      else if (er.code === "hub/denied") toast.err(`Firestore CodingLab từ chối — UID trong Rules phải là ${user.uid}`);
      else toast.err(er.message);
    }
    setSyncing(false);
  };

  const ctx = { classes, setClasses, exams, setExams, presets, setPresets, reload, loading, user, reconcile, reconcileAll, roster, openReview, clearReview };
  // Đồng bộ và sáng/tối: nằm cùng dòng chữ Quản trị (máy tính ở thanh bên, điện thoại ở thanh trên).
  const tools = <><button type="button" onClick={() => sync()} disabled={syncing} aria-label={syncing ? "Đang đồng bộ" : "Đồng bộ từ Salary Tracker"} title={syncing ? "Đang đồng bộ..." : "Đồng bộ từ Salary Tracker"} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-white text-ink-soft transition hover:border-ink hover:text-ink disabled:opacity-60"><RefreshCw size={16} className={syncing ? "animate-spin" : ""} /></button><ThemeToggle className="h-9 w-9 justify-center !p-0" /></>;
  return (
    <AdminCtx.Provider value={ctx}>
      <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[250px_1fr]">
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col border-r border-line bg-white p-4 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${menu ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center gap-2 px-1"><Logo size={28} /><span className="font-display text-lg font-extrabold">Quản trị</span>
            <span className="ml-auto hidden items-center gap-1.5 lg:flex">{tools}</span>
            <button className="ml-auto lg:hidden" onClick={() => setMenu(false)} aria-label="Đóng menu"><X /></button></div>
          {IS_DEMO && <div className="mt-3 rounded-lg bg-sun px-2 py-1 text-center text-xs font-bold">CHẾ ĐỘ DEMO</div>}
          <nav className="scrollbar-thin mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto">
            {NAV.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} end onClick={() => setMenu(false)} className={({ isActive }) => `relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? "text-ink" : "text-ink-soft hover:bg-cream"}`}>
                {({ isActive }) => (<>
                  {isActive && <motion.span layoutId="adm-nav" className="absolute inset-0 rounded-lg bg-paper ring-1 ring-line" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <Icon size={18} className="relative" /><span className="relative">{label}</span>{to === "/admin/khieu-nai" && openComplaints > 0 && <span className="relative ml-auto rounded-full bg-coral px-1.5 font-mono text-[11px] font-bold text-white">{openComplaints}</span>}{to === "/admin/gop-y" && openFeedback > 0 && <span className="relative ml-auto rounded-full bg-coral px-1.5 font-mono text-[11px] font-bold text-white">{openFeedback}</span>}{to === "/admin/phong-thi" && <RoomBadge />}
                </>)}
              </NavLink>
            ))}
          </nav>
          <div className="shrink-0 space-y-2 border-t border-line pt-3">
            {HAS_SALARY && salaryOk !== null && (
              <button type="button" onClick={() => !salaryOk && setAskSalary(true)} className="flex w-full items-center gap-2 px-1 text-left font-mono text-[11px] text-ink-soft">
                <span className={`h-1.5 w-1.5 rounded-full ${salaryOk ? "bg-mint" : "bg-coral"}`} />
                {salaryOk ? "Salary Tracker: đã kết nối" : "Salary Tracker: chưa kết nối"}
              </button>
            )}
            <button onClick={() => { startPreview(); window.open("#/", "_blank"); }} className="btn btn-ghost w-full !text-sm" title="Xem trang học sinh, thấy cả lớp ẩn và đề chưa mở"><Eye size={16} /> Xem thử trang học sinh</button>
            <div className="flex items-center gap-2 px-1 pt-1 text-xs text-ink-soft">
              <span className="min-w-0 flex-1"><span className="block truncate">{user.email || "demo"}</span><button type="button" onClick={() => { navigator.clipboard?.writeText(user.uid); toast.ok("Đã sao chép UID"); }} className="block max-w-full truncate font-mono text-[10px] hover:text-ink" title="Bấm để sao chép UID">UID: {user.uid}</button></span>
              <button onClick={onLogout} className="rounded-lg p-1.5 hover:bg-cream" title="Đăng xuất"><LogOut size={16} /></button>
            </div>
          </div>
        </aside>
        {askSalary && HAS_SALARY && <SalaryLogin onClose={() => setAskSalary(false)} onDone={() => { setAskSalary(false); setSalaryOk(true); sync(); }} />}
        {queue && (() => {
          const item = queue.items[queue.i]; const target = classes.find((c) => c.id === item.to);
          return target && <InheritModal key={item.to} review target={target} sourceId={item.from} classes={classes} kicker={queue.items.length > 1 ? `Lớp ${queue.i + 1}/${queue.items.length}` : ""} onDone={(r) => reviewDone(item, r)} onClose={nextReview} />;
        })()}
        {menu && <div className="fixed inset-0 z-40 bg-ink/30 lg:hidden" onClick={() => setMenu(false)} />}
        <main className="min-w-0">
          <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-white px-4 py-2 lg:hidden">
            <button onClick={() => setMenu(true)} className="rounded-lg p-1.5 hover:bg-cream"><Menu /></button>
            <span className="font-display text-xl font-extrabold">Quản trị</span>
            <span className="ml-auto flex items-center gap-1.5">{tools}</span>
          </div>
          {loading ? <div className="py-24"><Spinner /></div> : (
            <div className="mx-auto max-w-7xl p-4 pb-24 sm:p-6 sm:pb-24">
              <Routes>
                <Route index element={<Dashboard onSync={() => sync()} syncing={syncing} />} />
                <Route path="lop" element={<ClassesAdmin onSync={() => sync()} syncing={syncing} />} />
                <Route path="de" element={<ExamsAdmin />} />
                <Route path="giao-dien" element={<BuilderAdmin />} />
                <Route path="mau" element={<PresetsAdmin />} />
                <Route path="bai-nop" element={<SubmissionsAdmin />} />
                <Route path="khieu-nai" element={<ComplaintsAdmin />} />
                <Route path="gop-y" element={<FeedbackAdmin />} />
                <Route path="so-diem" element={<GradebookAdmin />} />
                <Route path="tin-nhan" element={<MessagesAdmin />} />
                <Route path="phong-thi" element={<RoomsAdmin />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </div>
          )}
        </main>
        <GuideBot admin bottom="1.25rem" />
      </div>
    </AdminCtx.Provider>
  );
}

export default function AdminApp() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    document.title = "Quản trị – CodingLab";
    if (IS_DEMO) { setUser(sessionStorage.getItem("lm-demo-admin") ? { uid: "demo", email: "demo@local" } : null); return; }
    return onAuthStateChanged(auth, (u) => setUser(u || null));
  }, []);
  if (user === undefined) return <div className="grid h-screen place-items-center"><Spinner /></div>;
  const logout = async () => {
    if (IS_DEMO) { sessionStorage.removeItem("lm-demo-admin"); setUser(null); return; }
    const sal = getSalary();
    if (sal?.auth.currentUser) await signOut(sal.auth);
    await signOut(auth);
  };
  if (!user) return <Login onDemo={() => { sessionStorage.setItem("lm-demo-admin", "1"); setUser({ uid: "demo", email: "demo@local" }); }} />;
  if (!isAdminUser(user)) return (
    <div className="grid min-h-screen place-items-center px-5 text-center">
      <div className="chunk max-w-sm p-7">
                <h1 className="mt-2 font-display text-3xl font-extrabold">Không có quyền</h1>
        <p className="mt-1 text-sm text-ink-soft">Tài khoản {user.email} không có trong danh sách quản trị.</p>
        <button onClick={logout} className="btn btn-ghost mt-5">Đăng xuất</button>
      </div>
    </div>
  );
  return <Shell user={user} onLogout={logout} />;
}
