import React from "react";
import { ArrowLeft } from "lucide-react";

interface DigestPreviewPanelProps {
  html: string;
  onClose: () => void;
}

const DigestPreviewPanel: React.FC<DigestPreviewPanelProps> = ({
  html,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-white dark:bg-slate-900">
      {/* Sticky top bar */}
      <div
        className="sticky top-0 z-10 flex items-center gap-3 px-4 bg-[var(--theme-surface)] dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 shadow-sm"
        style={{ height: "56px" }}
      >
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-[var(--color-primary)] dark:hover:text-[var(--color-primary)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Form
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

        <h2 className="text-sm font-semibold text-slate-800 dark:text-white">
          Email Preview
        </h2>
      </div>

      {/* Sandboxed iframe — read-only, no scripts allowed */}
      <iframe
        srcDoc={html}
        sandbox="allow-same-origin"
        title="Email Preview"
        style={{ width: "100%", height: "calc(100vh - 56px)", border: "none" }}
      />
    </div>
  );
};

export { DigestPreviewPanel };
export default DigestPreviewPanel;
