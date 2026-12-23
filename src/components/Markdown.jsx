import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ScratchBlocks from "./ScratchBlocks";

// ```scratch ... ``` → khối lệnh Scratch; `sb:khối lệnh` trong dòng → một khối Scratch nhỏ.
const components = {
  a: (p) => <a {...p} target="_blank" rel="noreferrer" />,
  img: ({ node, ...p }) => <img {...p} alt={p.alt || ""} loading="lazy" className="my-2 inline-block max-h-80 max-w-full rounded-md border border-line" />,
  pre: ({ node, children, ...p }) => {
    const c = node?.children?.[0];
    if (c?.tagName === "code" && (c.properties?.className || []).includes("language-scratch")) return <ScratchBlocks code={String(c.children?.[0]?.value || "").replace(/\n$/, "")} />;
    return <pre {...p}>{children}</pre>;
  },
  code: ({ node, className, children, ...p }) => {
    const text = String(children ?? "");
    if (!className && /^sb:/.test(text)) return <ScratchBlocks inline code={text.slice(3).trim()} />;
    return <code className={className} {...p}>{children}</code>;
  },
};

export default function Markdown({ children, className = "" }) {
  return (
    <div className={`prose-exam ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children || ""}
      </ReactMarkdown>
    </div>
  );
}
