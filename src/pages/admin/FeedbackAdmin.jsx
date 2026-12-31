import { useState } from "react";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import useLive from "../../hooks/useLive";
import { api } from "../../lib/store";
import { FEEDBACK_KINDS } from "../../lib/constants";
import Spinner from "../../components/Spinner";
import { toast } from "../../components/Toaster";
import { useAdmin } from "./AdminApp";
import { Seg, confirmBox } from "./ui";

// Đổi đường dẫn trang học sinh đang xem khi gửi thành tên dễ đọc.
function pageName(path = "", classes) {
  const id = path.match(/^\/lop\/([^/]+)/)?.[1];
  if (id) { let key = id; try { key = decodeURIComponent(id); } catch { key = id; } const c = classes.find((x) => x.id === key); return c ? `Trang lớp ${c.code}` : "Trang lớp"; }
  if (path === "/") return "Trang chủ";
  if (path.startsWith("/tai-lieu")) return "Tài nguyên môn học";
  if (path.startsWith("/hoc-thu")) return "Học thử";
  if (path.startsWith("/huong-dan-slides")) return "Hướng dẫn làm slides";
  return path;
}

export default function FeedbackAdmin() {
  const { classes } = useAdmin();
  const { data, error } = useLive((cb, err) => api.watchFeedback(cb, err), []);
  const [tab, setTab] = useState("open");
  const list = data || [];
  const shown = list.filter((f) => (tab === "open") === (f.status === "open"));
  const nOpen = list.filter((f) => f.status === "open").length;
  const run = async (fn, ok) => { try { await fn(); toast.ok(ok); } catch (e) { toast.err(e.message); } };
  const mark = (f) => run(() => api.setFeedbackStatus(f.id, f.status === "open" ? "done" : "open"), f.status === "open" ? "Đã chuyển sang Đã xem" : "Đã chuyển về Mới");
  const remove = async (f) => { if (await confirmBox("Xoá góp ý này? Không lấy lại được.", { ok: "Xoá" })) run(() => api.deleteFeedback(f.id), "Đã xoá góp ý"); };
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold">Góp ý về web</h1>
      <p className="text-sm text-ink-soft">Học sinh gửi từ cuối trang hoặc từ nút Trợ giúp, không ghi tên.</p>
      <div className="mt-5"><Seg value={tab} onChange={setTab} options={[{ id: "open", label: `Mới${nOpen ? ` (${nOpen})` : ""}` }, { id: "done", label: "Đã xem" }]} /></div>
      <div className="mt-4 space-y-3">
        {error && !data ? <p className="chunk p-10 text-center text-sm text-ink-soft">{error.code === "permission-denied" ? "Chưa có quyền đọc góp ý. Dán và Publish bản Firestore Rules mới rồi tải lại trang." : `Chưa tải được góp ý: ${error.message}`}</p>
          : !data ? <Spinner />
          : shown.length ? shown.map((f) => {
            const k = FEEDBACK_KINDS.find((x) => x.id === f.kind) || FEEDBACK_KINDS[0];
            return (
              <section key={f.id} className="chunk flex flex-wrap items-start gap-x-4 gap-y-3 p-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-soft"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: k.color }} /><b className="text-ink">{k.label}</b><span>{pageName(f.page, classes)}</span><span className="font-mono text-xs">{new Date(f.at).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}</span></p>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-6">{f.text}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => mark(f)} className="btn btn-ghost !px-3 !py-1.5 !text-sm">{f.status === "open" ? <><Check size={15} /> Đã xem</> : <><RotateCcw size={15} /> Chuyển về Mới</>}</button>
                  <button type="button" onClick={() => remove(f)} aria-label="Xoá góp ý" title="Xoá góp ý" className="btn btn-ghost !px-2.5 !py-1.5"><Trash2 size={15} /></button>
                </div>
              </section>
            );
          }) : <p className="chunk p-10 text-center text-sm text-ink-soft">{tab === "open" ? "Chưa có góp ý mới." : "Chưa có góp ý nào đã xem."}</p>}
      </div>
    </div>
  );
}
