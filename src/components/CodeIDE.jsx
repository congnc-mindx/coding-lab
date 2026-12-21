import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Play, Square, Terminal, Trash2 } from "lucide-react";
import { toast } from "./Toaster";
import { runPython, warmUp } from "../lib/pyRunner";
import { cleanError } from "../lib/report";

const filled = (v) => String(v ?? "").trim() !== "";
const LH = 24; // chiều cao 1 dòng (px), khớp leading-6

// Lấy dòng bị lỗi và thông báo lỗi từ traceback của Python.
export function errorInfo(err) {
  if (!err) return null;
  const last = String(err).trim().split("\n").filter(Boolean).pop() || "";
  const m = last.match(/\s*\(line (\d+)\)$/) || [...String(err).matchAll(/File "<exec>", line (\d+)/g)].pop();
  const msg = last.replace(/\s*\(line \d+\)$/, "");
  return { line: m ? Number(m[1]) : null, msg, vi: cleanError(msg) };
}

/**
 * Khung viết & chạy code kiểu IDE: soạn code phía trên (cuộn ngang khi dòng dài), terminal phía dưới,
 * gặp input() thì gõ ngay trong terminal. Chạy lỗi thì tô đỏ dòng bị lỗi.
 * tabs: [{ id, label, code, error }] cho chế độ chỉ xem (xem đáp án); value/onChange cho chế độ làm bài.
 */
export default function CodeIDE({ value, onChange, tabs, canRun = true, filename = "bai_lam.py", onPaste, placeholder = "# Viết code ở đây" }) {
  const [tab, setTab] = useState(tabs?.[0]?.id);
  const cur = tabs ? tabs.find((t) => t.id === tab) || tabs[0] : null;
  const code = cur ? cur.code || "" : value || "";
  const readOnly = !!tabs || !onChange;

  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const inputs = useRef([]); const seed = useRef(1); const box = useRef(null); const field = useRef(null);
  useEffect(() => { if (canRun) warmUp(); }, [canRun]);
  useEffect(() => { setRes(null); }, [tab]);

  const exec = async () => {
    setBusy(true);
    const r = await runPython(code, inputs.current, [], 6000, { interactive: true, seed: seed.current });
    setRes({ ...r, code }); setBusy(false);
    setTimeout(() => { field.current?.focus(); if (box.current) box.current.scrollTop = box.current.scrollHeight; }, 30);
  };
  const run = () => {
    if (!filled(code)) return toast.err("Viết code trước rồi chạy thử");
    inputs.current = []; seed.current = Math.floor(Math.random() * 1e6) + 1; setTyped(""); setRes(null); exec();
  };
  const send = (e) => { e.preventDefault(); inputs.current = [...inputs.current, typed]; setTyped(""); exec(); };
  const stop = () => setRes((r) => r && { ...r, needInput: false, stopped: true });
  const waiting = res?.needInput && !busy;

  // Lỗi đang hiển thị: lỗi lần chạy gần nhất, nếu chưa chạy thì lỗi lúc chấm (xem đáp án).
  const err = errorInfo(res ? (res.code === code ? res.error : null) : cur?.error);
  const rows = code.split("\n");
  const nLines = Math.max(readOnly ? 1 : 10, rows.length + (readOnly ? 0 : 1));
  const width = Math.max(...rows.map((l) => l.replace(/\t/g, "    ").length), 20) + 4;

  const onKey = (e) => {
    if (e.key !== "Tab" || readOnly) return;
    e.preventDefault();
    const el = e.currentTarget; const s = el.selectionStart;
    onChange(code.slice(0, s) + "    " + code.slice(el.selectionEnd));
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 4; });
  };

  return (
    <div className="overflow-hidden rounded-xl border border-black/40 bg-[#16181d] text-[#e6e6e6] shadow-sm">
      {/* Thanh trên: tên file / tab + nút chạy */}
      <div className="flex items-center gap-1 border-b border-white/10 bg-[#1d2027] px-2 py-1.5">
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto scrollbar-none">
          {(tabs || [{ id: "f", label: filename }]).map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} disabled={!tabs}
              className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-xs ${(!tabs || t.id === cur?.id) ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>
              {t.label}{t.error && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#ff6b5e] align-middle" />}
            </button>
          ))}
          {!readOnly && <span className="hidden self-center pl-2 font-mono text-[11px] text-white/35 sm:inline">Tab = 4 dấu cách</span>}
        </div>
        {canRun && (waiting
          ? <button type="button" onClick={stop} className="flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20"><Square size={13} /> Dừng</button>
          : <button type="button" onClick={run} disabled={busy} className="flex items-center gap-1.5 rounded-md bg-[#1FA67A] px-3.5 py-1.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} fill="currentColor" />} {res ? "Chạy lại" : "Chạy"}
            </button>)}
      </div>

      {/* Vùng code: cuộn cả 2 chiều, số dòng cố định bên trái */}
      <div className="relative max-h-[460px] overflow-auto">
        <div className="relative flex min-w-full" style={{ width: `calc(${width}ch + 3.5rem)` }}>
          <div aria-hidden className="sticky left-0 z-10 select-none bg-[#16181d] py-3 pl-3 pr-3 text-right font-mono text-sm leading-6 text-white/25">
            {Array.from({ length: nLines }, (_, i) => <div key={i} className={err?.line === i + 1 ? "font-bold text-[#ff6b5e]" : ""}>{i + 1}</div>)}
          </div>
          <div className="relative flex-1">
            {err?.line && <div aria-hidden className="absolute inset-x-0 border-l-2 border-[#ff6b5e] bg-[#ff6b5e]/15" style={{ top: 12 + (err.line - 1) * LH, height: LH }} />}
            {readOnly
              ? <pre className="relative py-3 pr-4 font-mono text-sm leading-6 text-white">{code || <span className="text-white/30">(bỏ trống)</span>}</pre>
              : <textarea value={code} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} onPaste={onPaste} onDrop={(e) => e.preventDefault()}
                  spellCheck={false} autoComplete="off" wrap="off" rows={nLines} placeholder={placeholder}
                  className="relative block w-full resize-none overflow-hidden whitespace-pre bg-transparent py-3 pr-4 font-mono text-sm leading-6 text-white caret-sun outline-none placeholder:text-white/30" />}
          </div>
        </div>
      </div>

      {err && (
        <div className="flex items-start gap-2 border-t border-[#ff6b5e]/30 bg-[#ff6b5e]/10 px-3 py-2 text-sm">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#ff6b5e]" />
          <p className="min-w-0"><b className="text-[#ffb3ab]">{err.line ? `Dòng ${err.line}: ` : ""}{err.vi}</b> <span className="break-words font-mono text-xs text-white/60">{err.msg}</span></p>
        </div>
      )}

      {/* Terminal */}
      {canRun && (
        <div className="border-t border-white/10">
          <div className="flex items-center gap-2 px-3 pt-2 font-mono text-[11px] uppercase tracking-wide text-white/40">
            <Terminal size={12} /> Terminal
            {res && !busy && <button type="button" onClick={() => setRes(null)} className="ml-auto flex items-center gap-1 normal-case tracking-normal hover:text-white"><Trash2 size={12} /> Xoá</button>}
          </div>
          <div ref={box} onClick={() => field.current?.focus()} className="max-h-64 min-h-[96px] overflow-auto px-3 pb-3 pt-1.5 font-mono text-[13px] leading-relaxed">
            {!res && !busy && <span className="text-white/35">Bấm Chạy để chạy code. Gặp input() thì gõ ngay tại đây rồi Enter.</span>}
            {!res && busy && <span className="text-white/40">Đang tải Python (lần đầu mất vài giây)...</span>}
            {res && (
              <pre className="whitespace-pre-wrap break-words">{res.out}{waiting && (
                <form onSubmit={send} className="inline">
                  <input ref={field} value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus spellCheck={false} aria-label="Nhập dữ liệu"
                    className="inline-block min-w-[6ch] bg-transparent text-[#7ee2b8] caret-[#7ee2b8] outline-none" style={{ width: `${Math.max(6, typed.length + 1)}ch` }} />
                </form>
              )}{busy && <Loader2 size={12} className="inline animate-spin text-white/50" />}</pre>
            )}
            {res && !res.needInput && !busy && !res.error && <p className="mt-1 text-white/35">{res.stopped ? "— đã dừng —" : res.out ? "— chương trình kết thúc —" : "(chương trình không in gì)"}</p>}
            {waiting && <p className="mt-1 text-[11px] text-white/35">đang chờ nhập · gõ rồi bấm Enter</p>}
          </div>
        </div>
      )}
    </div>
  );
}
