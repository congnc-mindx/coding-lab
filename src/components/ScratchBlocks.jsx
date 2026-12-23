import { useEffect, useRef, useState } from "react";

// Vẽ khối lệnh Scratch thật (giống trong Scratch 3) từ chữ, ví dụ:
//   khi bấm vào lá cờ xanh
//   di chuyển (10) bước
// Thư viện chỉ tải khi trang có khối Scratch.
let loader = null;
function loadSB() {
  loader ||= Promise.all([import("scratchblocks/browser.es.js"), import("scratchblocks/locales/vi.json")]).then(([m, vi]) => {
    const sb = m.default;
    sb.loadLanguages({ vi: vi.default || vi });
    return sb;
  });
  return loader;
}

// Cách viết thân thiện: "lá cờ xanh" → biểu tượng cờ, "xoay phải/trái" → mũi tên xoay.
const prep = (code) => String(code || "")
  .replace(/lá cờ xanh|@greenFlag|cờ xanh/gi, "@greenFlag")
  .replace(/xoay phải/gi, "xoay @turnRight").replace(/xoay trái/gi, "xoay @turnLeft");

export default function ScratchBlocks({ code, inline = false, scale }) {
  const box = useRef(null);
  const [fail, setFail] = useState(false);
  useEffect(() => {
    let on = true;
    loadSB().then((sb) => {
      if (!on || !box.current) return;
      const doc = sb.parse(prep(code), { languages: ["vi", "en"], inline });
      const svg = sb.render(doc, { style: "scratch3", scale: scale || (inline ? 0.78 : 0.9) });
      svg.style.maxWidth = "100%"; svg.style.height = "auto"; if (inline) svg.style.verticalAlign = "middle";
      box.current.replaceChildren(svg);
    }).catch(() => on && setFail(true));
    return () => { on = false; };
  }, [code, inline, scale]);
  if (fail) return inline ? <code>{code}</code> : <pre>{code}</pre>;
  return inline
    ? <span ref={box} className="sb-inline inline-block align-middle" aria-label={code} />
    : <div ref={box} className="sb-block my-3 w-fit max-w-full overflow-x-auto rounded-lg border border-line bg-[#F9F9FB] p-3 dark:bg-[#1A1E26]" aria-label={code} />;
}
