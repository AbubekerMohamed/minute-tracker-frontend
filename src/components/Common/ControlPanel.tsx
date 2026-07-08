import React, { useState, KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  X,
  ChevronDown,
  Filter,
  Users,
  Star,
  List as ListIcon,
  LayoutGrid,
  Calendar as CalendarIcon,
  Activity as ActivityIcon,
  BarChart3,
  Map as MapIcon,
  Trello,
} from "lucide-react";

export type ViewMode =
  | "list"
  | "kanban"
  | "calendar"
  | "activity"
  | "gantt"
  | "pivot"
  | "map";

interface ControlPanelProps {
  title?: string;
  breadcrumbs?: { label: string; href?: string }[];
  activeView?: ViewMode;
  onViewChange?: (view: ViewMode) => void;
  onSearch?: (chips: string[]) => void;
  placeholder?: string;
  leftActions?: React.ReactNode;
  rightActions?: React.ReactNode;
  showViewToggle?: boolean;
  availableFilters?: string[];
  availableGroupBy?: string[];
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  title,
  breadcrumbs = [],
  activeView,
  onViewChange,
  onSearch,
  placeholder = "Search...",
  leftActions,
  rightActions,
  showViewToggle = true,
  availableFilters = ["My Records", "Favorites"],
  availableGroupBy = ["Status", "Created At"],
}) => {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState("");
  const [chips, setChips] = useState<string[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && inputValue.trim()) {
      const newChips = [...chips, inputValue.trim()];
      setChips(newChips);
      setInputValue("");
      onSearch?.(newChips);
    } else if (e.key === "Backspace" && !inputValue && chips.length > 0) {
      const newChips = chips.slice(0, -1);
      setChips(newChips);
      onSearch?.(newChips);
    }
  };

  const removeChip = (index: number) => {
    const newChips = chips.filter((_, i) => i !== index);
    setChips(newChips);
    onSearch?.(newChips);
  };

  return (
    <div className="sticky top-0 z-30 bg-[var(--form-bg)] dark:bg-slate-800/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 px-2 py-1 flex items-center justify-between gap-4 shadow-sm min-h-[52px]">
      {/* Left: Breadcrumbs & Left Actions */}
      <div className="flex-1 basis-0 flex items-center gap-3 justify-start min-w-0">
        {breadcrumbs.length > 0 && (
          <div
            className="flex items-center gap-1.5 text-[10px] font-medium min-w-0"
            style={{ fontSize: "10px" }}
          >
            {breadcrumbs.map((bc, i) => (
              <React.Fragment key={i}>
                <span
                  onClick={() => bc.href && navigate(bc.href)}
                  className={`transition-colors ${
                    i === breadcrumbs.length - 1
                      ? "text-slate-800 dark:text-white truncate max-w-[150px] sm:max-w-[240px]"
                      : "text-slate-400 hover:text-[var(--color-primary)] cursor-pointer flex-shrink-0"
                  }`}
                  style={{ fontSize: "10px" }}
                >
                  {bc.label}
                </span>
                {i < breadcrumbs.length - 1 && (
                  <span
                    className="text-slate-300 dark:text-slate-700 flex-shrink-0"
                    style={{ fontSize: "10px" }}
                  >
                    /
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
        {leftActions && (
          <div
            className={`flex items-center gap-2 ${breadcrumbs.length > 0 ? "border-l border-slate-200 dark:border-slate-700 pl-3" : ""}`}
          >
            {leftActions}
          </div>
        )}
      </div>

      {/* Center: Search */}
      <div className="flex-[2] flex justify-center max-w-2xl w-full">
        {onSearch && (
          <div className="relative w-full group" data-tour="control-search">
            <div className="flex flex-wrap items-center gap-1.5 pl-5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[4px] focus-within:border-[var(--color-primary)] focus-within:ring-1 focus-within:ring-[var(--color-primary)]/20 transition-all min-h-[36px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-[var(--color-primary)]" />

              {chips.map((chip, i) => (
                <span
                  key={i}
                  className="flex items-center gap-1 px-2 py-0.5 bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-[11px] font-medium rounded-[3px] border border-[var(--color-primary)]/20 animate-in fade-in zoom-in duration-200"
                >
                  {chip}
                  <X
                    className="h-3 w-3 cursor-pointer hover:text-red-500 transition-colors"
                    onClick={() => removeChip(i)}
                  />
                </span>
              ))}

              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                placeholder={chips.length === 0 ? placeholder : ""}
                className="flex-1 bg-transparent outline-none text-[13px] text-slate-700 dark:text-slate-200 placeholder:text-slate-400 min-w-[120px]"
              />
            </div>

            {/* Odoo Style Search Dropdown */}
            {isSearchFocused && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl rounded-[4px] p-2 flex justify-between z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex-1 px-2 border-r border-slate-100 dark:border-slate-700">
                  <h3 className="text-[12px] font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1">
                    <Filter className="h-3.5 w-3.5" /> Filters
                  </h3>
                  <div className="space-y-1">
                    {availableFilters.map((f) => (
                      <div
                        key={f}
                        className="text-[13px] text-slate-600 dark:text-slate-400 py-1 px-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 rounded transition-colors"
                        onClick={() => {
                          if (!chips.includes(f)) {
                            const newChips = [...chips, f];
                            setChips(newChips);
                            onSearch?.(newChips);
                          }
                        }}
                      >
                        {f}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex-1 px-2 border-r border-slate-100 dark:border-slate-700">
                  <h3 className="text-[12px] font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> Group By
                  </h3>
                  <div className="space-y-1">
                    {availableGroupBy.map((g) => (
                      <div
                        key={g}
                        className="text-[13px] text-slate-600 dark:text-slate-400 py-1 px-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 rounded transition-colors"
                        onClick={() => {
                          const chip = `Group by: ${g}`;
                          if (!chips.includes(chip)) {
                            const newChips = [...chips, chip];
                            setChips(newChips);
                            onSearch?.(newChips);
                          }
                        }}
                      >
                        {g}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex-1 px-2">
                  <h3 className="text-[12px] font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1">
                    <Star className="h-3.5 w-3.5" /> Favorites
                  </h3>
                  <div className="space-y-1">
                    <div
                      className="text-[13px] text-slate-600 dark:text-slate-400 py-1 px-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 rounded transition-colors font-bold text-[var(--color-primary)]"
                      onClick={() => {
                        if (chips.length > 0) {
                          alert(`Search saved: ${chips.join(", ")}`);
                        }
                      }}
                    >
                      Save current search
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Section: View Toggles & Right Actions */}
      <div className="flex-1 basis-0 flex items-center justify-end gap-3 min-w-0">
        {rightActions && (
          <div className="flex items-center gap-2">{rightActions}</div>
        )}

        {showViewToggle && activeView && onViewChange && (
          <div
            className="flex #F0EEE6 dark:bg-slate-700 p-0.5 rounded-[6px] shadow-inner ml-1"
            data-tour="control-views"
          >
            <ViewButton
              active={activeView === "list"}
              onClick={() => onViewChange("list")}
              icon={ListIcon}
              title="List View"
            />
            <ViewButton
              active={activeView === "kanban"}
              onClick={() => onViewChange("kanban")}
              icon={LayoutGrid}
              title="Kanban View"
            />
            <ViewButton
              active={activeView === "calendar"}
              onClick={() => onViewChange("calendar")}
              icon={CalendarIcon}
              title="Calendar View"
            />
            <ViewButton
              active={activeView === "activity"}
              onClick={() => onViewChange("activity")}
              icon={ActivityIcon}
              title="Activity View"
            />
            <ViewButton
              active={activeView === "gantt"}
              onClick={() => onViewChange("gantt")}
              icon={Trello}
              title="Gantt View"
            />
            <ViewButton
              active={activeView === "pivot"}
              onClick={() => onViewChange("pivot")}
              icon={BarChart3}
              title="Pivot View"
            />
            <ViewButton
              active={activeView === "map"}
              onClick={() => onViewChange("map")}
              icon={MapIcon}
              title="Map View"
            />
          </div>
        )}
      </div>
    </div>
  );
};

const Dropdown: React.FC<{ label: string; icon: any }> = ({
  label,
  icon: Icon,
}) => (
  <button className="flex items-center gap-1.5 px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:#F0EEE6 dark:hover:bg-slate-700 rounded-[4px] text-[13px] font-semibold transition-colors">
    <Icon className="h-4 w-4" />
    {label}
    <ChevronDown className="h-3 w-3 opacity-50" />
  </button>
);

const ViewButton: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: any;
  title: string;
}> = ({ active, onClick, icon: Icon, title }) => (
  <button
    onClick={onClick}
    title={title}
    className={`p-1.5 rounded-[4px] transition-all duration-200 ${
      active
        ? "bg-gray-300 dark:bg-slate-600 text-[var(--color-primary)] shadow-sm"
        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
    }`}
  >
    <Icon className="h-4 w-4" />
  </button>
);
