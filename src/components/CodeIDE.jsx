import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Loader2, Play, Square, Trash2, X } from "lucide-react";
import { toast } from "./Toaster";
import { runPython, warmUp } from "../lib/pyRunner";
import { cleanError } from "../lib/report";
import { loose } from "../lib/grading";

const filled = (v) => String(v ?? "").trim() !== "";
const LH = 24; // chiều cao 1 dòng (px), khớp leading-6
const isMac = typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform || "");

// Lấy dòng bị lỗi và thông báo lỗi từ kết quả chạy Python.
export function errorInfo(err) {
  if (!err) return null;
  const last = String(err).trim().split("\n").filter(Boolean).pop() || "";
  const m = last.match(/\s*\(line (\d+)\)$/) || [...String(err).matchAll(/File "<exec>", line (\d+)/g)].pop();
  const msg = last.replace(/\s*\(line \d+\)$/, "");
  return { line: m ? Number(m[1]) : null, msg, vi: cleanError(msg) };
}

/**
 * Khung code kiểu IDE: soạn code phía trên (cuộn ngang khi dòng dài), terminal phía dưới.
 * Terminal hoạt động như cửa sổ dòng lệnh thật: chương trình in tới đâu hiện tới đó, gặp input() thì con trỏ
 * nhấp nháy ngay sau dòng nhắc để gõ, Enter là chạy tiếp. Ctrl/⌘ + Enter để chạy, lỗi thì tô đỏ đúng dòng.
 * tabs: [{ id, label, code, error, state }] cho chế độ xem đáp án; cases: các trường hợp thử bấm là chạy.
 */
export default function CodeIDE({ value, onChange, tabs, cases, canRun = true, filename = "bai_lam.py", onPaste, placeholder = "# Viết code ở đây" }) {
  const [tab, setTab] = useState(tabs?.[0]?.id);
  const cur = tabs ? tabs.find((t) => t.id === tab) || tabs[0] : null;
  const code = cur ? cur.code || "" : value || "";
  const file = cur?.file || filename;
  const readOnly = !!tabs || !onChange;

  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const [cmd, setCmd] = useState(null); // { label, expect }
  const inputs = useRef([]); const seed = useRef(1); const box = useRef(null); const field = useRef(null);
  useEffect(() => { if (canRun) warmUp(); }, [canRun]);
  useEffect(() => { setRes(null); setCmd(null); }, [tab]);

  const exec = async () => {
    setBusy(true);
    const t0 = performance.now();
    const r = await runPython(code, inputs.current, [], 6000, { interactive: true, seed: seed.current });
    setRes({ ...r, code, ms: Math.round(performance.now() - t0) }); setBusy(false);
    setTimeout(() => { field.current?.focus({ preventScroll: true }); if (box.current) box.current.scrollTop = box.current.scrollHeight; }, 30);
  };
  const run = (preset) => {
    if (!filled(code)) return toast.err("Viết code trước rồi chạy thử");
    inputs.current = preset ? [...preset.input] : []; seed.current = Math.floor(Math.random() * 1e6) + 1;
    setTyped(""); setRes(null); setCmd(preset || null); exec();
  };
  const send = (e) => { e.preventDefault(); inputs.current = [...inputs.current, typed]; setTyped(""); exec(); };
  const stop = () => setRes((r) => r && { ...r, needInput: false, stopped: true });
  const waiting = res?.needInput && !busy;
  const done = res && !res.needInput && !busy;

  // Lỗi đang hiển thị: lỗi lần chạy gần nhất (nếu code chưa sửa), chưa chạy thì lỗi lúc chấm.
  const err = errorInfo(res ? (res.code === code ? res.error : null) : cur?.error);
  const rows = code.split("\n");
  const nLines = Math.max(readOnly ? 1 : 10, rows.length + (readOnly ? 0 : 1));
  const width = Math.max(...rows.map((l) => l.replace(/\t/g, "    ").length), 20) + 4;
  const verdict = done && cmd?.expect?.length ? cmd.expect.every((o) => loose(res.out).includes(loose(o))) && !res.error : null;

  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); if (canRun) run(); return; }
    if (e.key !== "Tab" || readOnly) return;
    e.preventDefault();
    const el = e.currentTarget; const s = el.selectionStart;
    onChange(code.slice(0, s) + "    " + code.slice(el.selectionEnd));
    requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = s + 4; });
  };

  return (
    <div className="overflow-hidden rounded-xl border border-black/50 bg-[#14161b] text-[#e6e6e6] shadow-[0_10px_30px_-18px_rgba(0,0,0,.6)]">
      {/* Thanh trên */}
      <div className="flex items-center gap-2 border-b border-[#fff]/10 bg-[#1b1e25] px-2.5 py-2">
        {tabs ? (
          <div className="flex rounded-lg bg-black/30 p-0.5">
            {tabs.map((t) => {
              const on = t.id === cur?.id;
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold transition ${on ? "bg-[#fff] text-ink shadow" : "text-[#fff]/60 hover:text-[#fff]"}`}>
                  {t.state === "bad" && <span className="h-2 w-2 rounded-full bg-[#ff6b5e]" />}
                  {t.state === "ok" && <span className="h-2 w-2 rounded-full bg-[#1FA67A]" />}
                  {t.state === "sample" && <span className="h-2 w-2 rounded-full bg-[#7ab8ff]" />}
                  {t.label}
                </button>
              );
            })}
          </div>
        ) : (
          <span className="flex items-center gap-2 pl-1 font-mono text-xs text-[#fff]/70">
            <span className="flex gap-1"><i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></span>
            {file}
          </span>
        )}
        <span className="ml-auto hidden font-mono text-[11px] text-[#fff]/30 md:inline">{readOnly ? "chỉ xem" : `Tab = 4 dấu cách · ${isMac ? "⌘" : "Ctrl"}+Enter để chạy`}</span>
        {canRun && (waiting
          ? <button type="button" onClick={stop} className="ml-auto flex items-center gap-1.5 rounded-md bg-[#fff]/10 px-3 py-1.5 text-sm font-semibold hover:bg-[#fff]/20 md:ml-0"><Square size={12} fill="currentColor" /> Dừng</button>
          : <button type="button" onClick={() => run()} disabled={busy} className="ml-auto flex items-center gap-1.5 rounded-md bg-[#1FA67A] px-3.5 py-1.5 text-sm font-semibold text-[#fff] hover:brightness-110 disabled:opacity-60 md:ml-0">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Play size={13} fill="currentColor" />} Chạy
            </button>)}
      </div>

      {/* Code */}
      <div className="relative max-h-[460px] overflow-auto">
        <div className="relative flex min-w-full" style={{ width: `calc(${width}ch + 3.5rem)` }}>
          <div aria-hidden className="sticky left-0 z-10 select-none bg-[#14161b] py-3 pl-3 pr-3 text-right font-mono text-sm leading-6 text-[#fff]/25">
            {Array.from({ length: nLines }, (_, i) => <div key={i} className={err?.line === i + 1 ? "font-bold text-[#ff6b5e]" : ""}>{i + 1}</div>)}
          </div>
          <div className="relative flex-1">
            {err?.line && <div aria-hidden className="absolute inset-x-0 border-l-2 border-[#ff6b5e] bg-[#ff6b5e]/15" style={{ top: 12 + (err.line - 1) * LH, height: LH }} />}
            {readOnly
              ? <pre className="relative py-3 pr-4 font-mono text-sm leading-6 text-[#fff]">{code || <span className="text-[#fff]/30">(bỏ trống)</span>}</pre>
              : <textarea value={code} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} onPaste={onPaste} onDrop={(e) => e.preventDefault()}
                  spellCheck={false} autoComplete="off" autoCapitalize="off" wrap="off" rows={nLines} placeholder={placeholder}
                  className="relative block w-full resize-none overflow-hidden whitespace-pre bg-transparent py-3 pr-4 font-mono text-sm leading-6 text-[#fff] caret-sun outline-none placeholder:text-[#fff]/30" />}
          </div>
        </div>
      </div>

      {err && (
        <div className="flex items-start gap-2 border-t border-[#ff6b5e]/30 bg-[#ff6b5e]/10 px-3 py-2 text-sm">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[#ff6b5e]" />
          <p className="min-w-0"><b className="text-[#ffb3ab]">{err.line ? `Dòng ${err.line}: ` : ""}{err.vi}</b> <span className="break-words font-mono text-xs text-[#fff]/50">{err.msg}</span></p>
        </div>
      )}

      {/* Terminal */}
      {canRun && (
        <div className="border-t border-[#fff]/10 bg-[#0e1014]">
          {cases?.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#fff]/5 px-3 py-2 scrollbar-none">
              <span className="shrink-0 font-mono text-[11px] text-[#fff]/40">Chạy với dữ liệu thử:</span>
              {cases.map((c, i) => (
                <button key={i} type="button" onClick={() => run({ ...c, i })} disabled={busy}
                  className={`flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-semibold transition hover:bg-[#fff]/10 ${cmd?.i === i ? "border-[#fff]/40 bg-[#fff]/10" : "border-[#fff]/10"}`}>
                  {c.ok === true ? <Check size={11} className="text-[#1FA67A]" /> : c.ok === false ? <X size={11} className="text-[#ff6b5e]" /> : null}
                  Thử {i + 1}
                </button>
              ))}
            </div>
          )}
          <div ref={box} onClick={() => field.current?.focus({ preventScroll: true })} className="max-h-72 min-h-[110px] cursor-text overflow-auto px-3 py-2.5 font-mono text-[13px] leading-relaxed">
            {!res && !busy && <p className="text-[#fff]/35"><span className="text-[#1FA67A]">$</span> bấm <b className="text-[#fff]/60">Chạy</b> để chạy chương trình. Gặp input() thì gõ ngay tại đây.</p>}
            {(res || busy) && <p className="text-[#fff]/45"><span className="text-[#1FA67A]">$</span> python {file}{cmd ? <span className="text-[#fff]/30">  # {cmd.label || "dữ liệu thử"}</span> : null}</p>}
            {!res && busy && <p className="text-[#fff]/35">Đang khởi động Python (lần đầu mất vài giây)...</p>}
            {res && (
              <pre className="whitespace-pre-wrap break-words">{res.out}{waiting && (
                <form onSubmit={send} className="inline">
                  <input ref={field} value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.ctrlKey && e.key === "c") { e.preventDefault(); stop(); } }}
                    autoFocus spellCheck={false} autoCapitalize="off" aria-label="Nhập dữ liệu"
                    className="inline-block bg-transparent text-[#7ee2b8] caret-transparent outline-none" style={{ width: `${typed.length + 0.2}ch` }} />
                  <span className="inline-block h-[1.1em] w-[0.6ch] translate-y-[2px] animate-pulse bg-[#7ee2b8]" />
                </form>
              )}{busy && <Loader2 size={12} className="inline animate-spin text-[#fff]/50" />}</pre>
            )}
            {res?.error && <p className="mt-1 whitespace-pre-wrap break-words text-[#ff8a80]">{errorInfo(res.error)?.line ? `Dòng ${errorInfo(res.error).line} · ` : ""}{errorInfo(res.error)?.msg}</p>}
            {done && !res.error && <p className="mt-1 text-[#fff]/30">{res.stopped ? "^C đã dừng" : `[kết thúc · ${res.ms} ms]`}</p>}
            {verdict !== null && (
              <p className={`mt-2 rounded-md px-2 py-1 text-xs ${verdict ? "bg-[#1FA67A]/15 text-[#7ee2b8]" : "bg-[#ff6b5e]/15 text-[#ffb3ab]"}`}>
                {verdict ? "✓ Đúng kết quả cần in ra" : "✗ Cần in ra"}: {cmd.expect.join(" … ")}
              </p>
            )}
          </div>
          {res && !busy && <div className="flex justify-end px-3 pb-2"><button type="button" onClick={() => { setRes(null); setCmd(null); }} className="flex items-center gap-1 font-mono text-[11px] text-[#fff]/35 hover:text-[#fff]"><Trash2 size={11} /> xoá màn hình</button></div>}
        </div>
      )}
    </div>
  );
}
