import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// ---------------------------------------------------------------------------
// Mermaid diagram block
// Lazily loads mermaid so it doesn't bloat the main bundle.
// ---------------------------------------------------------------------------
const MermaidBlock: React.FC<{ code: string }> = ({ code }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState<string>("");
  const [err, setErr] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, theme: "neutral" });
        const id = `mermaid-${Math.random().toString(36).slice(2)}`;
        const { svg: rendered } = await mermaid.render(id, code);
        if (!cancelled) setSvg(rendered);
      } catch (e: unknown) {
        if (!cancelled) setErr(e instanceof Error ? e.message : "Render error");
      }
    })();
    return () => { cancelled = true; };
  }, [code]);

  if (err) {
    return (
      <pre className="text-red-500 bg-red-50 border border-red-200 rounded p-3 text-sm overflow-auto">
        Mermaid error: {err}
      </pre>
    );
  }
  if (!svg) {
    return (
      <div className="flex items-center justify-center h-24 bg-gray-50 rounded border border-gray-200 animate-pulse text-gray-400 text-sm">
        Rendering diagram…
      </div>
    );
  }
  return (
    <div
      ref={ref}
      className="my-4 flex justify-center overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
};

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------
interface MarkdownViewerProps {
  filePath: string;
}

const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ filePath }) => {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(filePath)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then(setContent)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [filePath]);

  if (loading) {
    return (
      <div className="flex flex-col gap-3 p-6 animate-pulse">
        <div className="h-5 bg-gray-200 rounded w-1/3" />
        <div className="h-4 bg-gray-100 rounded w-2/3" />
        <div className="h-4 bg-gray-100 rounded w-1/2" />
        <div className="h-28 bg-gray-100 rounded mt-2" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-red-500 bg-red-50 rounded border border-red-200">
        Error: {error}
      </div>
    );
  }

  return (
    <div className="md-viewer px-6 py-5 text-[var(--theme-text,#1f2937)] max-w-4xl mx-auto">
      <style>{`
        .md-viewer h1 { font-size:1.75rem; font-weight:700; margin:1.5rem 0 1rem; line-height:1.3; border-bottom:2px solid #e5e7eb; padding-bottom:.5rem; }
        .md-viewer h2 { font-size:1.35rem; font-weight:700; margin:1.4rem 0 .75rem; color:#1d4ed8; }
        .md-viewer h3 { font-size:1.1rem;  font-weight:600; margin:1.2rem 0 .5rem;  color:#374151; }
        .md-viewer h4 { font-size:1rem;    font-weight:600; margin:1rem 0 .4rem; }
        .md-viewer p  { margin:.6rem 0; line-height:1.7; }
        .md-viewer ul { list-style:disc;    padding-left:1.5rem; margin:.5rem 0; }
        .md-viewer ol { list-style:decimal; padding-left:1.5rem; margin:.5rem 0; }
        .md-viewer li { margin:.25rem 0; line-height:1.6; }
        .md-viewer li input[type=checkbox] { margin-right:.4rem; }
        .md-viewer a  { color:#2563eb; text-decoration:underline; }
        .md-viewer a:hover { color:#1d4ed8; }
        .md-viewer hr { border:none; border-top:1px solid #e5e7eb; margin:1.5rem 0; }
        .md-viewer blockquote { border-left:4px solid #d1d5db; padding:.5rem 1rem; color:#6b7280; margin:.75rem 0; background:#f9fafb; border-radius:0 .375rem .375rem 0; }
        .md-viewer code:not(pre code) { background:#f3f4f6; color:#ef4444; padding:.1em .35em; border-radius:.25rem; font-size:.875em; font-family:monospace; }
        .md-viewer pre { background:#1e293b; color:#e2e8f0; padding:1rem 1.25rem; border-radius:.5rem; overflow-x:auto; margin:.75rem 0; font-size:.85rem; line-height:1.6; }
        .md-viewer pre code { background:none; color:inherit; padding:0; font-size:inherit; }
        .md-viewer strong { font-weight:700; }
        .md-viewer em     { font-style:italic; }
        /* Tables */
        .md-viewer table { width:100%; border-collapse:collapse; margin:1rem 0; font-size:.9rem; }
        .md-viewer thead { background:#dbeafe; }
        .md-viewer th { border:1px solid #bfdbfe; padding:.5rem .75rem; text-align:left; font-weight:600; color:#1e40af; }
        .md-viewer td { border:1px solid #e5e7eb; padding:.45rem .75rem; vertical-align:top; }
        .md-viewer tbody tr:nth-child(even) { background:#f8faff; }
        .md-viewer tbody tr:hover { background:#eff6ff; transition:background .15s; }
      `}</style>

      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Intercept fenced code blocks — render Mermaid blocks specially
          code({ className, children, ...props }) {
            const lang = /language-(\w+)/.exec(className ?? "")?.[1] ?? "";
            const codeStr = String(children).replace(/\n$/, "");
            if (lang === "mermaid") {
              return <MermaidBlock code={codeStr} />;
            }
            // Detect inline vs block by presence of newlines
            const isBlock = codeStr.includes("\n");
            if (isBlock) {
              return (
                <pre>
                  <code className={className} {...props}>
                    {children}
                  </code>
                </pre>
              );
            }
            return (
              <code className={className} {...props}>
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownViewer;
