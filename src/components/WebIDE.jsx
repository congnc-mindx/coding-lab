import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Lightbulb, Lock, Monitor, RotateCcw, Smartphone, Sparkles } from "lucide-react";
import Markdown from "./Markdown";
import { checkAll, previewDoc, withBase } from "../lib/webcheck";

const LH = 24;
const VOID = /^(img|br|hr|input|meta|link|source|area|base|col|embed|wbr)$/i;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const span = (c, s) => `<span class="${c}">${esc(s)}</span>`;

// Tô màu HTML và CSS (đủ dùng cho bài học, không cần thư viện).
function hlCss(css) {
  let out = ""; let i = 0;
  const re = /(\/\*[\s\S]*?(?:\*\/|$))|([^{}]+)(?=\{)|\{([^}]*)(\}?)/g;
  for (const m of css.matchAll(re)) {
    out += esc(css.slice(i, m.index)); i = m.index + m[0].length;
    if (m[1]) out += span("t-cm", m[1]);
    else if (m[2]) out += span("t-sel", m[2]);
    else {
      out += span("t-pn", "{");
      let j = 0; const body = m[3];
      for (const d of body.matchAll(/([\w-]+)(\s*:\s*)([^;]*)(;?)/g)) {
        out += esc(body.slice(j, d.index)) + span("t-prop", d[1]) + span("t-pn", d[2]) + span("t-val", d[3]) + span("t-pn", d[4]);
        j = d.index + d[0].length;
      }
      out += esc(body.slice(j)) + (m[4] ? span("t-pn", "}") : "");
    }
  }
  return out + esc(css.slice(i));
}
function hlAttrs(s) {
  let out = ""; let i = 0;
  for (const m of s.matchAll(/([^\s=]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s>]+)?/g)) {
    out += esc(s.slice(i, m.index)); i = m.index + m[0].length;
    out += span("t-attr", m[1]) + (m[2] ? span("t-pn", m[2]) : "") + (m[3] ? span(/^\s*(style)$/i.test(m[1]) ? "t-val" : "t-str", m[3]) : "");
  }
  return out + esc(s.slice(i));
}
export function highlightHtml(code) {
  let out = ""; let i = 0;
  const re = /(<!--[\s\S]*?(?:-->|$))|<style([^>]*)>([\s\S]*?)(<\/style>|$)|(<\/?)([a-zA-Z][\w-]*)([^<>]*?)(\/?>)/gi;
  for (const m of code.matchAll(re)) {
    out += esc(code.slice(i, m.index)); i = m.index + m[0].length;
    if (m[1]) out += span("t-cm", m[1]);
    else if (m[0].toLowerCase().startsWith("<style")) {
      out += span("t-pn", "<") + span("t-tag", "style") + hlAttrs(m[2]) + span("t-pn", ">") + hlCss(m[3]);
      if (m[4]) out += span("t-pn", "</") + span("t-tag", "style") + span("t-pn", ">");
    } else out += span("t-pn", m[5]) + span("t-tag", m[6]) + hlAttrs(m[7]) + span("t-pn", m[8]);
  }
  return out + esc(code.slice(i));
}

function Editor({ code, onChange, readOnly, onPaste, edRef, selRef, firstLine = 1, minLines = 14, className = "h-[340px] sm:h-[420px]" }) {
  const rows = code.split("\n");
  const nLines = Math.max(minLines, rows.length + 1);
  const width = Math.max(...rows.map((l) => l.length), 30) + 4;
  const html = useMemo(() => highlightHtml(code) + "\n", [code]);
  // Đặt con trỏ ngay sau khi code mới được vẽ (gõ nhanh cũng không lệch chỗ).
  const caret = useRef(null);
  useLayoutEffect(() => { if (caret.current !== null && edRef.current) { edRef.current.selectionStart = edRef.current.selectionEnd = caret.current; caret.current = null; } }, [code, edRef]);
  const put = (el, text, a, b, ins) => { caret.current = a + ins[1]; onChange(text.slice(0, a) + ins[0] + text.slice(b)); };
  const onKey = (e) => {
    if (readOnly) return;
    const el = e.currentTarget; const s = el.selectionStart; const t = el.selectionEnd;
    if (e.key === "Tab") { e.preventDefault(); put(el, code, s, t, ["  ", 2]); return; }
    if (e.key === "Enter") {
      // Xuống dòng giữ thụt lề; đứng giữa <tag>|</tag> thì tách thành 3 dòng.
      const line = code.slice(0, s).split("\n").pop(); const ind = line.match(/^\s*/)[0];
      const between = /<[a-z][^<>]*>$/i.test(code.slice(0, s)) && /^<\//.test(code.slice(t)) || (code[s - 1] === "{" && code[t] === "}");
      e.preventDefault();
      if (between) put(el, code, s, t, [`\n${ind}  \n${ind}`, ind.length + 3]);
      else put(el, code, s, t, [`\n${ind}`, ind.length + 1]);
      return;
    }
    if (e.key === ">") {
      // Gõ xong thẻ mở thì tự thêm thẻ đóng.
      const m = code.slice(0, s).match(/<([a-zA-Z][\w-]*)(\s[^<>]*)?$/);
      if (m && !VOID.test(m[1]) && !/\/$/.test(m[2] || "")) { e.preventDefault(); put(el, code, s, t, [`></${m[1]}>`, 1]); }
      return;
    }
    if (e.key === "{") { e.preventDefault(); put(el, code, s, t, ["{}", 1]); return; }
    // Gõ dấu đóng khi ngay sau đã có sẵn dấu đó thì chỉ nhảy qua.
    if (e.key === "}" && s === t && code[s] === "}") { e.preventDefault(); el.selectionStart = el.selectionEnd = s + 1; }
  };
  return (
    <div className={`relative overflow-auto ${className}`}>
      <div className="relative flex min-w-full" style={{ width: `calc(${width}ch + 3.5rem)`, minHeight: "100%" }}>
        <div aria-hidden className="sticky left-0 z-10 select-none bg-[#14161b] py-3 pl-3 pr-3 text-right font-mono text-[13px] leading-6 text-[#fff]/25">
          {Array.from({ length: nLines }, (_, i) => <div key={i}>{i + firstLine}</div>)}
        </div>
        <div className="relative flex-1">
          <pre aria-hidden style={{ fontVariantLigatures: "none" }} className="web-hl pointer-events-none absolute inset-0 m-0 whitespace-pre py-3 pr-4 font-mono text-[13px] leading-6 text-[#e6e6e6]" dangerouslySetInnerHTML={{ __html: html }} />
          <textarea ref={edRef} value={code} readOnly={readOnly} onChange={(e) => onChange?.(e.target.value)} onKeyDown={onKey} onPaste={onPaste} onDrop={(e) => e.preventDefault()}
            onSelect={(e) => { if (selRef) selRef.current = [e.currentTarget.selectionStart, e.currentTarget.selectionEnd]; }}
            spellCheck={false} autoComplete="off" autoCapitalize="off" wrap="off" rows={nLines} aria-label="Code HTML"
            className="relative block w-full resize-none overflow-hidden whitespace-pre bg-transparent py-3 pr-4 font-mono text-[13px] leading-6 text-transparent caret-sun outline-none selection:bg-[#fff]/20" style={{ minHeight: nLines * LH + 24, fontVariantLigatures: "none" }} />
        </div>
      </div>
    </div>
  );
}

// Phần code có sẵn của đề: chỉ xem, không sửa được. Mặc định thu gọn.
function lockedLabel(src) {
  const parts = [];
  if (/<style/i.test(src)) parts.push("CSS trang trí");
  if (/<script/i.test(src)) parts.push("JavaScript");
  if (/<(div|img|section|main|header)\b/i.test(src.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ""))) parts.push("khung trang");
  return parts.join(", ") || "code";
}
function Locked({ code, firstLine }) {
  const [open, setOpen] = useState(false);
  const n = code.split("\n").length;
  const html = useMemo(() => highlightHtml(code), [code]);
  if (!code.trim()) return null;
  return (
    <div className="border-y border-[#febc2e]/15 bg-[#101216]">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left font-mono text-[11px] text-[#fff]/50 transition hover:bg-[#fff]/5 hover:text-[#fff]/80">
        <Lock size={11} className="text-[#febc2e]" />
        <span className="min-w-0 flex-1 truncate">Đã khoá · {lockedLabel(code)} · {n} dòng</span>
        <span className="flex shrink-0 items-center gap-1">{open ? "Thu gọn" : "Xem"}<ChevronDown size={12} className={`transition ${open ? "rotate-180" : ""}`} /></span>
      </button>
      {open && (
        <div className="max-h-44 overflow-auto opacity-70 sm:max-h-56">
          <div className="flex min-w-max">
            <div aria-hidden className="sticky left-0 select-none bg-[#101216] py-1 pl-3 pr-3 text-right font-mono text-[13px] leading-6 text-[#fff]/20">
              {Array.from({ length: n }, (_, i) => <div key={i}>{i + firstLine}</div>)}
            </div>
            <pre className="web-hl m-0 py-1 pr-4 font-mono text-[13px] leading-6 text-[#e6e6e6]" style={{ fontVariantLigatures: "none" }} dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </div>
      )}
    </div>
  );
}

function Preview({ code }) {
  const [doc, setDoc] = useState(() => previewDoc(code));
  const [phone, setPhone] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDoc(previewDoc(code)), 250); return () => clearTimeout(t); }, [code]);
  return (
    <div className="flex h-full min-h-[300px] flex-col bg-[#E9EBEF]">
      <div className="flex items-center gap-2 border-b border-black/10 bg-[#F6F7F9] px-3 py-2">
        <span className="flex gap-1"><i className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><i className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><i className="h-2.5 w-2.5 rounded-full bg-[#28c840]" /></span>
        <span className="min-w-0 flex-1 truncate rounded-md bg-[#fff] px-2.5 py-1 font-mono text-[11px] text-[#5E626B] shadow-[inset_0_0_0_1px_rgba(0,0,0,.06)]">🔒 trang-web-cua-em.html</span>
        <div className="flex rounded-md bg-black/5 p-0.5">
          <button type="button" onClick={() => setPhone(false)} title="Xem trên máy tính" className={`rounded p-1 ${!phone ? "bg-[#fff] text-[#16181D] shadow-sm" : "text-[#5E626B]"}`}><Monitor size={14} /></button>
          <button type="button" onClick={() => setPhone(true)} title="Xem trên điện thoại" className={`rounded p-1 ${phone ? "bg-[#fff] text-[#16181D] shadow-sm" : "text-[#5E626B]"}`}><Smartphone size={14} /></button>
        </div>
      </div>
      <div className="relative flex flex-1 justify-center overflow-hidden">
        <motion.div layout transition={{ type: "spring", stiffness: 260, damping: 30 }} className={`h-full bg-[#fff] ${phone ? "my-3 w-[300px] overflow-hidden rounded-[22px] border-[6px] border-[#16181D] shadow-xl" : "w-full"}`}>
          <iframe title="Trang web của em" srcDoc={doc} sandbox="allow-scripts allow-modals" className="h-full min-h-[300px] w-full border-0 bg-[#fff]" />
        </motion.div>
      </div>
    </div>
  );
}

function Steps({ steps, results, editable }) {
  const [open, setOpen] = useState(null);
  const done = results.filter((r) => r.ok).length;
  const all = steps.length > 0 && done === steps.length;
  return (
    <div className="border-t border-line bg-white p-3 sm:p-4">
      <div className="flex items-center gap-3">
        <p className="font-display text-base font-bold">Các bước</p>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream">
          <motion.div className="h-full rounded-full bg-gradient-to-r from-[#2F7DE1] via-[#7A4FE0] to-[#1FA67A]" animate={{ width: `${steps.length ? (done / steps.length) * 100 : 0}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
        </div>
        <span className="font-mono text-sm font-semibold">{done}/{steps.length}</span>
      </div>
      <AnimatePresence>
        {all && editable && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-3 flex items-center gap-2 rounded-lg bg-mint/15 px-3 py-2 text-sm font-semibold text-[#167a5c]">
            <Sparkles size={16} /> Tuyệt vời! Trang web của em đã xong, có thể trang trí thêm theo ý thích.
          </motion.p>
        )}
      </AnimatePresence>
      <ol className="mt-3 grid gap-2 md:grid-cols-2">
        {steps.map((s, i) => {
          const ok = results[i]?.ok; const next = !ok && results.slice(0, i).every((r) => r.ok);
          return (
            <li key={i} className={`rounded-lg border px-3 py-2 transition ${ok ? "border-mint/50 bg-mint/10" : next && editable ? "border-[#2F7DE1]/50 bg-[#2F7DE1]/5" : "border-line"}`}>
              <div className="flex items-start gap-2.5">
                <motion.span key={ok ? "ok" : "no"} initial={ok ? { scale: 0.4, rotate: -45 } : false} animate={{ scale: 1, rotate: 0 }}
                  className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-xs font-bold ${ok ? "bg-mint text-[#fff]" : next && editable ? "bg-[#2F7DE1] text-[#fff]" : "bg-cream text-ink-soft"}`}>
                  {ok ? <Check size={14} strokeWidth={3} /> : i + 1}
                </motion.span>
                <div className="min-w-0 flex-1 text-sm [&_p]:!m-0"><Markdown>{s.label}</Markdown></div>
                {s.hint && (
                  <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-ink-soft hover:bg-paper hover:text-ink">
                    <Lightbulb size={13} /> Gợi ý <ChevronDown size={12} className={`transition ${open === i ? "rotate-180" : ""}`} />
                  </button>
                )}
              </div>
              <AnimatePresence>
                {open === i && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="mt-2 rounded-md bg-paper px-2.5 py-1.5 text-[13px] [&_p]:!m-0"><Markdown>{s.hint}</Markdown></div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Khung làm trang web: soạn HTML (CSS trong thẻ <style>) bên trái, trang hiện ngay bên phải, các bước tự tích khi làm đúng.
 * tabs: [{ id, label, code }] để xem lại bài (chỉ xem).
 */
export default function WebIDE({ value, onChange, starter = "", chips = [], steps = [], tests = [], base = "", tabs, onPaste }) {
  const [tab, setTab] = useState(tabs?.[0]?.id);
  const cur = tabs ? tabs.find((t) => t.id === tab) || tabs[0] : null;
  const readOnly = !!tabs || !onChange;
  const code = cur ? cur.code || "" : value === undefined || value === null || value === "" ? starter : String(value);
  const [checked, setChecked] = useState(() => checkAll(code, tests, base));
  useEffect(() => { const t = setTimeout(() => setChecked(checkAll(code, tests, base)), 200); return () => clearTimeout(t); }, [code, tests, base]);
  // Code có sẵn bị khoá: phần trên và phần dưới chỗ học sinh viết.
  const [top, bottom] = base ? (base.includes("{{code}}") ? base.split("{{code}}") : [base, ""]) : ["", ""];
  const topLines = top ? top.split("\n").length - 1 : 0;
  const allDone = tests.length > 0 && checked.every((r) => r.ok);
  const fired = useRef(false);
  useEffect(() => {
    if (!allDone || readOnly || fired.current) return;
    fired.current = true;
    import("canvas-confetti").then((m) => m.default({ particleCount: 110, spread: 75, origin: { y: 0.7 }, colors: ["#2F7DE1", "#7A4FE0", "#1FA67A", "#E8590C", "#F2B705"] }));
  }, [allDone, readOnly]);
  const ed = useRef(null); const sel = useRef([code.length, code.length]);
  const insert = (chip) => {
    const at = chip.indexOf("|"); const text = chip.replace("|", "");
    const [a, b] = ed.current && document.activeElement === ed.current ? [ed.current.selectionStart, ed.current.selectionEnd] : sel.current;
    onChange(code.slice(0, a) + text + code.slice(b));
    const pos = a + (at >= 0 ? at : text.length);
    requestAnimationFrame(() => { if (!ed.current) return; ed.current.focus({ preventScroll: true }); ed.current.selectionStart = ed.current.selectionEnd = pos; sel.current = [pos, pos]; });
  };
  return (
    <div className="overflow-hidden rounded-xl border border-line shadow-[0_18px_40px_-28px_rgba(20,22,27,.55)]">
      <div className="grid lg:grid-cols-2">
        <div className="min-w-0 bg-[#14161b] text-[#e6e6e6]">
          <div className="flex items-center gap-2 border-b border-[#fff]/10 bg-[#1b1e25] px-2.5 py-2">
            {tabs ? (
              <div className="flex rounded-lg bg-black/30 p-0.5">
                {tabs.map((t) => (
                  <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`rounded-md px-3 py-1.5 text-[13px] font-semibold transition ${t.id === cur?.id ? "bg-[#fff] text-[#16181D] shadow" : "text-[#fff]/60 hover:text-[#fff]"}`}>{t.label}</button>
                ))}
              </div>
            ) : (
              <span className="flex items-center gap-2 pl-1 font-mono text-xs text-[#fff]/70">
                <span className="grid h-5 w-5 place-items-center rounded bg-[#E34F26] text-[9px] font-bold text-[#fff]">5</span>index.html
              </span>
            )}
            {!readOnly && starter && (
              <button type="button" onClick={() => { if (window.confirm("Xoá bài đang làm và bắt đầu lại từ code ban đầu?")) onChange(""); }} title="Bắt đầu lại"
                className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#fff]/50 hover:bg-[#fff]/10 hover:text-[#fff]"><RotateCcw size={12} /> Làm lại</button>
            )}
          </div>
          {!readOnly && chips.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#fff]/5 px-2.5 py-2 scrollbar-none">
              <span className="shrink-0 font-mono text-[11px] text-[#fff]/40">Chèn nhanh</span>
              {chips.map((c) => (
                <button key={c} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(c)}
                  className="shrink-0 rounded-md border border-[#fff]/10 bg-[#fff]/5 px-2 py-1 font-mono text-[11px] text-[#7ee2b8] transition hover:-translate-y-px hover:border-[#7ee2b8]/50">{c.replace("|", "")}</button>
              ))}
            </div>
          )}
          {base ? (
            <div className="flex flex-col">
              <Locked code={top.replace(/[ \t]*$/, "").replace(/\n$/, "")} firstLine={1} />
              <div className="relative h-[300px] sm:h-[380px]">
                {!readOnly && <span className="pointer-events-none absolute bottom-2 right-2 z-20 rounded bg-[#1FA67A]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#7ee2b8]">phần của em</span>}
                <Editor code={code} onChange={readOnly ? null : onChange} readOnly={readOnly} onPaste={onPaste} edRef={ed} selRef={sel} firstLine={topLines + 1} minLines={8} className="h-full" />
              </div>
              <Locked code={bottom.replace(/^[ \t]*\n/, "")} firstLine={topLines + code.split("\n").length + 1} />
            </div>
          ) : <Editor code={code} onChange={readOnly ? null : onChange} readOnly={readOnly} onPaste={onPaste} edRef={ed} selRef={sel} />}
        </div>
        <div className="min-w-0 border-t border-line lg:border-l lg:border-t-0"><Preview code={withBase(code, base)} /></div>
      </div>
      {steps.length > 0 && <Steps steps={steps} results={checked} editable={!readOnly} />}
    </div>
  );
}
