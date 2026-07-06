import React from "react";
import { LayoutGrid, List as ListIcon } from "lucide-react";

type ViewMode = "grid" | "list";

export interface ViewToggleProps {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
  gridLabel?: string;
  listLabel?: string;
}

export const ViewToggle: React.FC<ViewToggleProps> = ({
  value,
  onChange,
  gridLabel = "Grid",
  listLabel = "List",
}) => {
  const isGrid = value === "grid";

  return (
    <div className="inline-flex rounded-md border border-gray-300 overflow-hidden dark:border-gray-700">
      <button
        type="button"
        aria-label={gridLabel}
        onClick={() => onChange("grid")}
        className={
          "px-2.5 py-2 inline-flex items-center gap-1 text-sm " +
          (isGrid
            ? "bg-teal-600 text-white"
            : "bg-[var(--theme-surface)] text-gray-700 hover:bg-[#FAF9F5] dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-900")
        }
      >
        <LayoutGrid className="h-4 w-4" />
        <span className="hidden sm:inline">{gridLabel}</span>
      </button>
      <button
        type="button"
        aria-label={listLabel}
        onClick={() => onChange("list")}
        className={
          "px-2.5 py-2 inline-flex items-center gap-1 text-sm border-l border-gray-300 dark:border-gray-700 " +
          (!isGrid
            ? "bg-teal-600 text-white"
            : "bg-[var(--theme-surface)] text-gray-700 hover:bg-[#FAF9F5] dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-900")
        }
      >
        <ListIcon className="h-4 w-4" />
        <span className="hidden sm:inline">{listLabel}</span>
      </button>
    </div>
  );
};

export default ViewToggle;
