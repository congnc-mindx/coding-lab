import { lazy, Suspense, useEffect } from "react";
import { HashRouter, Route, Routes, useLocation, useParams } from "react-router-dom";
import { MotionConfig } from "motion/react";
import Toaster from "./components/Toaster";
import { DialogHost } from "./components/ui";
import Spinner from "./components/Spinner";
import UpdateNotice from "./components/UpdateNotice";
import StudentLayout from "./pages/student/StudentLayout";
import Home from "./pages/student/Home";
import ClassPage from "./pages/student/ClassPage";
import NotFound from "./pages/student/NotFound";

// Tách nhỏ: trang làm đề (Markdown) và trang quản trị chỉ tải khi cần.
const ExamPage = lazy(() => import("./pages/student/ExamPage"));
// Đổi đề (khác đường dẫn) thì dựng lại trang làm bài từ đầu, không mang theo trạng thái đề trước.
// Đổi lớp thì dựng lại trang, để dữ liệu lớp trước không bị hiểu là lớp vừa lên khoá.
const KeyedClass = () => <ClassPage key={useParams().id} />;
function KeyedExam() { const { pathname } = useLocation(); return <ExamPage key={pathname} />; }
const LibraryPage = lazy(() => import("./pages/student/LibraryPage"));
const SlidesGuidePage = lazy(() => import("./pages/student/SlidesGuidePage"));
const EvaluationPage = lazy(() => import("./pages/student/EvaluationPage"));
const TrialPage = lazy(() => import("./pages/student/TrialPage"));
const AdminApp = lazy(() => import("./pages/admin/AdminApp"));
const load = <div className="py-24"><Spinner /></div>;

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <ScrollTop />
        <UpdateNotice />
        <Routes>
          <Route element={<StudentLayout />}>
            <Route index element={<Home />} />
            <Route path="lop/:id" element={<KeyedClass />} />
            <Route path="lop/:id/de/:cp" element={<Suspense fallback={load}><KeyedExam /></Suspense>} />
            <Route path="tai-lieu" element={<Suspense fallback={load}><LibraryPage /></Suspense>} />
            <Route path="huong-dan-slides" element={<Suspense fallback={load}><SlidesGuidePage /></Suspense>} />
            <Route path="hoc-thu" element={<Suspense fallback={load}><TrialPage /></Suspense>} />
            <Route path="hoc-thu/danh-gia" element={<Suspense fallback={load}><EvaluationPage /></Suspense>} />
            <Route path="hoc-thu/:trialId" element={<Suspense fallback={load}><KeyedExam /></Suspense>} />
            <Route path="thu-de/:examId" element={<Suspense fallback={load}><KeyedExam /></Suspense>} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="admin/*" element={<Suspense fallback={load}><AdminApp /></Suspense>} />
        </Routes>
      </HashRouter>
      <Toaster />
      <DialogHost />
    </MotionConfig>
  );
}
