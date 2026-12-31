import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, MessageCircleQuestion, RotateCcw, Send, X } from "lucide-react";
import { getRecent } from "../hooks/usePrefs";
import { useSite } from "../hooks/useSite";
import { ADMIN_TOPICS, TOPICS, answerText, classAnswer, codeIn, findTopic, hiddenOn, suggestionsFor, topicById } from "../lib/guide";
import { HAS_AI, askAi, scrub } from "../lib/askAi";
import { openFeedback } from "../lib/feedback";
import { api, track } from "../lib/store";
import { scrollToId } from "./SmoothScroll";

const HELLO = { from: "bot", text: "Chào bạn, mình hướng dẫn cách dùng CodingLab. Chọn một câu hoặc gõ câu hỏi, gõ mã lớp để vào lớp." };

const HELLO_ADMIN = { from: "bot", text: "Chào bạn, mình hướng dẫn cách dùng trang quản trị. Chọn một câu hoặc gõ câu hỏi, gõ mã lớp để mở lớp." };

/** Trợ giúp dùng web: nút nổi góc phải, trả lời từ bộ câu hỏi soạn sẵn và mục Hỏi đáp. admin: hướng dẫn trang quản trị. */
export default function GuideBot({ bottom, admin = false }) {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { site } = useSite();
  const hello = admin ? HELLO_ADMIN : HELLO;
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState([hello]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(""); // đang chờ mã lớp để trả lời câu về lịch
  const last = useRef(null); // lớp vừa nhắc tới trong cuộc trò chuyện
  const list = useRef(null); const input = useRef(null); const opener = useRef(null);
  const faq = admin ? [] : site.faq;
  const hidden = hiddenOn(pathname);

  useEffect(() => { if (hidden) setOpen(false); }, [hidden]);
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [log, open, busy]);
  // Máy tính thì đặt con trỏ vào ô gõ; điện thoại thì không, để bàn phím không che câu gợi ý.
  useEffect(() => { if (open && window.matchMedia("(pointer: fine)").matches) input.current?.focus(); }, [open]);
  if (hidden) return null;

  const close = () => { setOpen(false); opener.current?.focus(); };
  const say = (m) => setLog((l) => [...l.slice(-40), { from: "bot", ...m }]);
  const classGo = (c) => [{ label: `Mở lớp ${c.code}`, to: admin ? `/admin/lop?edit=${encodeURIComponent(c.id)}` : `/lop/${c.id}` }];

  // Lớp đang xem, không có thì lớp vào gần nhất trên máy này.
  const currentClass = async () => {
    const here = pathname.match(/^\/lop\/([^/]+)/)?.[1];
    if (!here && last.current) return last.current;
    if (admin) return null; // quản trị có nhiều lớp: luôn hỏi mã lớp
    const id = here || getRecent()[0]?.id;
    return id ? api.resolveClass(decodeURIComponent(id)) : null;
  };
  const reply = async (topic, cls) => {
    if (topic.need !== "class") return say({ text: answerText(topic, faq), go: topic.go });
    const c = cls || await currentClass();
    if (!c) { setWait(topic.id); return say({ text: admin ? "Lớp nào? Gõ mã lớp, ví dụ PTB17." : "Bạn học lớp nào? Gõ mã lớp, ví dụ PTB17." }); }
    say({ text: classAnswer(topic.kind || topic.id, c), go: pathname === `/lop/${c.id}` ? undefined : classGo(c) });
  };
  const run = async (question, fn) => {
    setLog((l) => [...l, { from: "me", text: question }]); setText(""); setBusy(true);
    try { await fn(); } catch { say({ text: "Chưa kết nối được máy chủ. Kiểm tra mạng rồi hỏi lại." }); }
    setBusy(false);
  };
  const pick = (topic) => { setWait(""); run(topic.q, () => reply(topic)); };
  const ask = (e) => {
    e.preventDefault();
    const q = text.trim(); if (!q || busy) return;
    run(q, async () => {
      const code = codeIn(q) || (wait && /^[a-z0-9-]{3,20}$/i.test(q) && /\d/.test(q) ? q.toUpperCase() : "");
      const { hit, near } = findTopic(q, faq, admin ? ADMIN_TOPICS : TOPICS);
      const pending = wait; setWait("");
      if (code) {
        const cls = await api.findClassByCode(code);
        if (cls) {
          last.current = cls;
          if (!admin) track("search", cls.id);
          const about = hit?.need ? hit : pending ? topicById(pending) : null;
          return about ? reply(about, cls) : say({ text: `Lớp ${cls.code} · ${cls.group}.\n${classAnswer("next", cls)}`, go: classGo(cls) });
        }
        if (!hit) return say({ text: admin ? `Chưa thấy lớp ${code}. Lớp có thể đang ẩn hoặc chưa đồng bộ.` : `Chưa thấy lớp ${code}. Kiểm tra lại mã lớp trong nhóm lớp.`, go: admin ? [{ label: "Mở Lớp học", to: "/admin/lop" }] : undefined });
      }
      if (hit) return reply(hit);
      // Không có câu soạn sẵn: hỏi AI (nếu đã bật), rồi ghi lại câu hỏi để quản trị bổ sung.
      const ai = await askAi(q, admin);
      if (!admin) api.logAsk(scrub(q), !!ai);
      if (ai) return say({ text: ai, ai: true });
      say({ text: near.length ? "Ý bạn là câu nào dưới đây?" : `Mình chưa có câu trả lời cho câu này. ${admin ? "Thử hỏi ngắn hơn, hoặc chọn một câu dưới đây." : "Thử hỏi ngắn hơn, hoặc nhắn vào nhóm lớp để hỏi giáo viên."}`, ask: near.length ? near : (admin ? ["a-room", "a-students", "a-grade"] : ["enter", "exam", "docs"]).map(topicById) });
    });
  };
  const act = (g) => {
    if (window.innerWidth < 640 || g.act) setOpen(false);
    if (g.to) return nav(g.to);
    if (g.act === "feedback") return openFeedback();
    const go = () => (g.act === "code" ? (window.scrollTo({ top: 0 }), document.getElementById("class-code")?.focus()) : scrollToId(g.act));
    if (pathname !== "/") { nav("/"); setTimeout(go, 150); } else go();
  };

  return (
    <>
      {!open && (
        <button ref={opener} type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" style={{ bottom }}
          className="no-print fixed right-4 z-30 flex h-11 items-center gap-2 rounded-lg bg-ink px-3.5 text-sm font-semibold text-white shadow-chunk-lg transition-colors hover:bg-accent sm:right-5">
          <MessageCircleQuestion size={18} /> Trợ giúp
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.section role="dialog" aria-label={admin ? "Trợ lý quản trị" : "Trợ giúp dùng web"} onKeyDown={(e) => e.key === "Escape" && close()}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.18 }}
            className="no-print fixed inset-x-2 bottom-2 z-40 flex h-[min(560px,78dvh)] flex-col overflow-hidden rounded-xl border border-line bg-white shadow-chunk-lg sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[380px]">
            <header className="flex items-center gap-1 border-b border-line px-4 py-2.5">
              <h2 className="flex-1 font-display text-lg font-bold">{admin ? "Trợ lý quản trị" : "Trợ giúp"}</h2>
              {!admin && <button type="button" onClick={() => act({ act: "feedback" })} className="rounded-md px-2 py-1.5 text-sm font-semibold text-accent hover:bg-cream">Góp ý</button>}
              <button type="button" onClick={() => { setLog([hello]); setWait(""); last.current = null; }} disabled={log.length < 2} className="rounded-md p-2 text-ink-soft hover:bg-cream hover:text-ink disabled:opacity-35" aria-label="Hỏi lại từ đầu" title="Hỏi lại từ đầu"><RotateCcw size={16} /></button>
              <button type="button" onClick={close} className="rounded-md p-2 text-ink-soft hover:bg-cream hover:text-ink" aria-label="Đóng trợ giúp"><X size={18} /></button>
            </header>
            <div ref={list} data-lenis-prevent role="log" aria-live="polite" className="scrollbar-thin flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper p-4">
              {log.map((m, i) => (
                <div key={i} className={m.from === "me" ? "flex justify-end" : ""}>
                  <div className={`max-w-[88%] whitespace-pre-line break-words rounded-lg px-3 py-2 text-[15px] leading-6 ${m.from === "me" ? "bg-ink text-white" : "w-fit border border-line bg-white"}`}>{m.text}</div>
                  {m.ai && <p className="mt-1 text-xs text-ink-soft">AI trả lời, có thể sai.{!admin && " Chưa chắc thì hỏi giáo viên."}</p>}
                  {m.go && <div className="mt-2 flex flex-wrap gap-2">{m.go.map((g) => <button key={g.label} type="button" onClick={() => act(g)} className="btn btn-primary !px-3 !py-1.5 !text-sm">{g.label} <ArrowRight size={14} /></button>)}</div>}
                  {m.ask && <div className="mt-2 flex flex-col items-start gap-1.5">{m.ask.map((t) => <button key={t.id} type="button" disabled={busy} onClick={() => pick(t)} className="rounded-lg border border-line bg-white px-3 py-1.5 text-left text-sm font-semibold hover:border-ink">{t.q}</button>)}</div>}
                </div>
              ))}
              {busy && <p className="text-sm text-ink-soft">Đang tìm...</p>}
            </div>
            <div data-lenis-prevent className="scrollbar-none flex gap-1.5 overflow-x-auto border-t border-line px-3 pt-2.5">
              {suggestionsFor(pathname).map(topicById).map((t) => <button key={t.id} type="button" disabled={busy} onClick={() => pick(t)} className="shrink-0 rounded-md border border-line bg-paper px-2.5 py-1.5 text-xs font-semibold hover:border-ink">{t.q}</button>)}
            </div>
            <form onSubmit={ask} className={`flex gap-2 p-3 ${HAS_AI ? "pb-1.5" : ""}`}>
              <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder="Gõ câu hỏi hoặc mã lớp" aria-label="Câu hỏi" className="field !py-2 !text-base" />
              <button disabled={!text.trim() || busy} className="btn btn-primary !px-3" aria-label="Gửi câu hỏi"><Send size={16} /></button>
            </form>
            {HAS_AI && <p className="px-3 pb-2.5 text-xs text-ink-soft">Câu lạ sẽ do AI trả lời. Đừng gõ họ tên, số điện thoại, địa chỉ.</p>}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
