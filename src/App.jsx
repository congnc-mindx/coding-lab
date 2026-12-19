import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import SmoothScroll from "./components/SmoothScroll";
import Toaster from "./components/Toaster";
import Spinner from "./components/Spinner";
import StudentLayout from "./pages/student/StudentLayout";
import Home from "./pages/student/Home";
import ClassPage from "./pages/student/ClassPage";
import ExamPage from "./pages/student/ExamPage";
import NotFound from "./pages/student/NotFound";

const AdminApp = lazy(() => import("./pages/admin/AdminApp"));

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  return (
    <>
      <ScrollTop />
      {!isAdmin && <SmoothScroll />}
      <Routes>
          <Route element={<StudentLayout />}>
            <Route index element={<Home />} />
            <Route path="lop/:id" element={<ClassPage />} />
            <Route path="lop/:id/de/:cp" element={<ExamPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin/*" element={<Suspense fallback={<div className="grid h-screen place-items-center"><Spinner /></div>}><AdminApp /></Suspense>} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <AnimatedRoutes />
      </HashRouter>
      <Toaster />
    </MotionConfig>
  );
}
