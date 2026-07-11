import React, { useState, useRef } from "react";
import { Button, Tooltip, Modal } from "antd";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "react-hot-toast";
import { ActionItem } from "../../types";
import { authFetch } from "../../services/api";

export interface AIBreakdownSectionProps {
  actionItem: ActionItem;
  isAssignee: boolean;
  aiLimitedAccessEnabled: boolean;
  onBreakdownUpdate: (updated: ActionItem) => void;
}

export const AIBreakdownSection: React.FC<AIBreakdownSectionProps> = ({
  actionItem,
  aiLimitedAccessEnabled,
  onBreakdownUpdate,
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [localMarkdown, setLocalMarkdown] = useState<string | null>(
    actionItem.breakdownMarkdown ?? null,
  );
  // Keep a ref to localMarkdown so the debounced callback always captures the
  // value at the time the checkbox was toggled (for revert purposes).
  const localMarkdownRef = useRef<string | null>(localMarkdown);
  localMarkdownRef.current = localMarkdown;

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Derived state ─────────────────────────────────────────────────────────

  const generationLimitReached =
    aiLimitedAccessEnabled && (actionItem.breakdownGenerationCount ?? 0) >= 2;
  const isButtonDisabled = isGenerating || generationLimitReached;
  const buttonTooltip = generationLimitReached
    ? "Generation limit reached (2/2)"
    : undefined;

  // ─── Generation ────────────────────────────────────────────────────────────

  const doGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await authFetch(
        `/api/action-items/${actionItem.id}/breakdown`,
        { method: "POST" },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const message = (err as { message?: string }).message;
        if (res.status === 503) {
          toast.error(
            message ||
              "AI service is currently busy. Please try again in a moment.",
          );
        } else if (res.status === 504) {
          toast.error(message || "AI request timed out. Please try again.");
        } else {
          toast.error(message || "Failed to generate breakdown");
        }
        return;
      }
      const updated = (await res.json()) as ActionItem;
      setLocalMarkdown(updated.breakdownMarkdown ?? null);
      onBreakdownUpdate(updated);
    } catch {
      toast.error("Failed to generate breakdown");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = () => {
    const hasAnyMarkdown = !!(localMarkdown && localMarkdown.trim());
    const hasCheckedItems = hasAnyMarkdown && /^- \[x\] /m.test(localMarkdown!);

    if (hasAnyMarkdown && hasCheckedItems) {
      Modal.confirm({
        title: "Regenerate breakdown?",
        content:
          "This will overwrite your current breakdown, including checked items. Continue?",
        okText: "Regenerate",
        cancelText: "Cancel",
        onOk: () => doGenerate(),
      });
    } else {
      doGenerate();
    }
  };

  // ─── Checkbox toggle with debounced persistence ─────────────────────────────

  const handleCheckboxToggle = (index: number, checked: boolean) => {
    const current = localMarkdownRef.current;
    if (!current) return;

    // Toggle only the nth occurrence of a checklist marker
    let count = -1;
    const newMarkdown = current.replace(/^- \[[ x]\] /gm, (match) => {
      count++;
      if (count === index) return checked ? "- [x] " : "- [ ] ";
      return match;
    });

    setLocalMarkdown(newMarkdown);

    // Capture the pre-toggle value for revert (the closure over `current` works here)
    const previousMarkdown = current;

    // Debounce — trailing edge, 500 ms
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(async () => {
      try {
        const res = await authFetch(
          `/api/action-items/${actionItem.id}/breakdown/checkboxes`,
          {
            method: "PATCH",
            body: JSON.stringify({ breakdownMarkdown: newMarkdown }),
          },
        );
        if (!res.ok) {
          toast.error("Failed to save checkbox state");
          setLocalMarkdown(previousMarkdown); // revert on failure
        }
        // Silent success — no toast
      } catch {
        toast.error("Failed to save checkbox state");
        setLocalMarkdown(previousMarkdown);
      }
    }, 500);
  };

  // ─── Render ─────────────────────────────────────────────────────────────────

  // checkboxRenderIndex is reset before every ReactMarkdown render so the
  // custom `input` component can map each rendered checkbox to its index in
  // the markdown string.
  let checkboxRenderIndex = -1;

  return (
    <div className="bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm">
      {/* Header row: label + button */}
      <div className="flex items-center justify-between mb-2">
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Task Breakdown (AI)
        </label>
        <Tooltip title={buttonTooltip}>
          {/* Wrap in span so Tooltip works on disabled Button */}
          <span>
            <Button
              size="small"
              loading={isGenerating}
              disabled={isButtonDisabled}
              onClick={handleGenerate}
              style={
                isButtonDisabled
                  ? {}
                  : {
                      backgroundColor: "var(--color-primary)",
                      color: "#fff",
                      borderColor: "var(--color-primary)",
                    }
              }
            >
              {isGenerating
                ? "Generating…"
                : localMarkdown
                  ? "Regenerate"
                  : "Generate Breakdown"}
            </Button>
          </span>
        </Tooltip>
      </div>

      {/* Output field — only shown when there is markdown */}
      {localMarkdown && (
        <div className="prose prose-xs dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-xs mt-2">
          {(() => {
            // Reset counter before each render pass
            checkboxRenderIndex = -1;
            return (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  // Override the <input> rendered by remark-gfm for GFM task lists
                  input: ({ checked, ...props }) => {
                    checkboxRenderIndex++;
                    const idx = checkboxRenderIndex;
                    return (
                      <input
                        {...props}
                        type="checkbox"
                        checked={!!checked}
                        onChange={(e) =>
                          handleCheckboxToggle(idx, e.target.checked)
                        }
                        className="mr-1.5 cursor-pointer accent-[var(--color-primary)]"
                      />
                    );
                  },
                }}
              >
                {localMarkdown}
              </ReactMarkdown>
            );
          })()}
        </div>
      )}
    </div>
  );
};
