import React, { useEffect, useState } from "react";

interface MarkdownViewerProps {
  filePath: string;
}

const MarkdownViewer: React.FC<MarkdownViewerProps> = ({ filePath }) => {
  const [content, setContent] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMarkdown = async () => {
      try {
        const response = await fetch(filePath);
        if (!response.ok) {
          throw new Error(`Failed to load markdown file: ${response.status}`);
        }
        const text = await response.text();
        setContent(text);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load content");
      } finally {
        setLoading(false);
      }
    };

    fetchMarkdown();
  }, [filePath]);

  if (loading) {
    return <div className="p-4">Loading guidelines...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  return (
    <div className="prose max-w-none p-4">
      {content.split("\n").map((line, index) => {
        if (line.startsWith("# ")) {
          return (
            <h1 key={index} className="text-2xl font-bold mt-6 mb-4">
              {line.substring(2)}
            </h1>
          );
        } else if (line.startsWith("## ")) {
          return (
            <h2 key={index} className="text-xl font-bold mt-5 mb-3">
              {line.substring(3)}
            </h2>
          );
        } else if (line.startsWith("### ")) {
          return (
            <h3 key={index} className="text-lg font-bold mt-4 mb-2">
              {line.substring(4)}
            </h3>
          );
        } else if (line.startsWith("- ")) {
          return (
            <li key={index} className="ml-6 list-disc">
              {line.substring(2)}
            </li>
          );
        } else if (line.trim() === "") {
          return <br key={index} />;
        } else {
          return (
            <p key={index} className="mb-3">
              {line}
            </p>
          );
        }
      })}
    </div>
  );
};

export default MarkdownViewer;
