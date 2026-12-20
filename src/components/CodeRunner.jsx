import { useEffect, useRef, useState } from "react";
import { Loader2, Play } from "lucide-react";
import { toast } from "./Toaster";
import { runPython, warmUp } from "../lib/pyRunner";

const filled = (v) => String(v ?? "").trim() !== "";

// Cửa sổ chạy thử kiểu terminal: gặp input() thì hiện ô nhập ngay tại dòng đó, Enter để chạy tiếp.
export default function Runner({ code, label = "Chạy thử" }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const inputs = useRef([]); const seed = useRef(1); const box = useRef(null); const field = useRef(null);
  useEffect(() => { warmUp(); }, []);
  const exec = async () => {
    setBusy(true);
    const r = await runPython(code, inputs.current, [], 6000, { interactive: true, seed: seed.current });
    setRes(r); setBusy(false);
    setTimeout(() => { field.current?.focus(); if (box.current) box.current.scrollTop = box.current.scrollHeight; }, 30);
  };
  const run = () => {
    if (!filled(code)) return toast.err("Viết code trước rồi chạy thử");
    inputs.current = []; seed.current = Math.floor(Math.random() * 1e6) + 1; setTyped(""); setRes(null); exec();
  };
  const send = (e) => { e.preventDefault(); inputs.current = [...inputs.current, typed]; setTyped(""); exec(); };
  const stop = () => { setRes((r) => r && { ...r, needInput: false, stopped: true }); };
  const waiting = res?.needInput && !busy;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <button type="button" onClick={run} disabled={busy} className="btn btn-primary flex-1">{busy && !res ? <><Loader2 size={15} className="animate-spin" /> Đang chạy...</> : <><Play size={15} /> {res ? "Chạy lại" : label}</>}</button>
        {waiting && <button type="button" onClick={stop} className="btn btn-ghost">Dừng</button>}
      </div>
      <div ref={box} onClick={() => field.current?.focus()} className="min-h-[160px] max-h-80 flex-1 overflow-auto rounded-lg bg-[#16181d] p-3 font-mono text-[13px] leading-relaxed text-[#e6e6e6]">
        {!res && !busy && <span className="text-white/40">// bấm Chạy thử. Gặp lệnh input() thì gõ ngay tại đây rồi Enter (lần đầu cần vài giây để tải Python)</span>}
        {!res && busy && <span className="text-white/40">Đang tải Python...</span>}
        {res && (
          <pre className="whitespace-pre-wrap break-words">{res.out}{waiting && (
            <form onSubmit={send} className="inline">
              <input ref={field} value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus spellCheck={false} aria-label="Nhập dữ liệu"
                className="inline-block min-w-[6ch] bg-transparent text-[#7ee2b8] caret-[#7ee2b8] outline-none" style={{ width: `${Math.max(6, typed.length + 1)}ch` }} />
            </form>
          )}{busy && <Loader2 size={12} className="inline animate-spin text-white/50" />}</pre>
        )}
        {res?.error && <pre className="mt-1 whitespace-pre-wrap break-words font-semibold text-[#ff8a80]">{res.error}</pre>}
        {res && !res.needInput && !busy && !res.error && <p className="mt-2 text-white/40">{res.stopped ? "— đã dừng —" : res.out ? "— chương trình kết thúc —" : "(chương trình không in gì)"}</p>}
        {waiting && <p className="mt-2 text-[11px] text-white/35">đang chờ nhập · gõ rồi bấm Enter</p>}
      </div>
    </div>
  );
}
