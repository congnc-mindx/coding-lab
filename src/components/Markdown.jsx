import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Markdown({ children, className = "" }) {
  return (
    <div className={`prose-exam ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: (p) => <a {...p} target="_blank" rel="noreferrer" />, img: ({ node, ...p }) => <img {...p} alt={p.alt || ""} loading="lazy" className="my-2 inline-block max-h-80 max-w-full rounded-md border border-line" /> }}>
        {children || ""}
      </ReactMarkdown>
    </div>
  );
}
