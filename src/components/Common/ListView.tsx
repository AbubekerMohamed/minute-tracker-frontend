import React from "react";
import { Check } from "lucide-react";

export interface Column<T> {
  header: string;
  key: keyof T | string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

interface ListViewProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T) => void;
  selectedIds?: string[];
  onSelect?: (id: string) => void;
  onSelectAll?: () => void;
  loading?: boolean;
}

export const ListView = <T extends { id: string }>({
  data,
  columns,
  onRowClick,
  selectedIds = [],
  onSelect,
  onSelectAll,
  loading = false,
}: ListViewProps<T>) => {
  const allSelected = data.length > 0 && selectedIds.length === data.length;

  return (
    <div className="bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-180px)] custom-scrollbar">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead className="sticky top-0 z-10 bg-[var(--form-bg)]/90 dark:bg-slate-900/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700">
            <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="px-4 py-2.5 w-10">
                <Checkbox 
                  checked={allSelected} 
                  onChange={() => onSelectAll?.()} 
                />
              </th>
              {columns.map((col, i) => (
                <th key={i} className={`px-4 py-2.5 ${col.className || ""}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {loading ? (
              [...Array(10)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 w-4 bg-slate-100 dark:bg-slate-700 rounded" /></td>
                  {columns.map((_, j) => (
                    <td key={j} className="px-4 py-3">
                      <div className="h-4 bg-slate-100 dark:bg-slate-700 rounded w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length > 0 ? (
              data.map((item) => (
                <tr 
                  key={item.id}
                  onClick={() => onRowClick?.(item)}
                  className="group hover:bg-[var(--color-primary)]/[0.03] dark:hover:bg-[var(--color-primary)]/[0.05] transition-colors cursor-pointer text-[13px] text-slate-700 dark:text-slate-300"
                >
                  <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <Checkbox 
                      checked={selectedIds.includes(item.id)} 
                      onChange={() => onSelect?.(item.id)} 
                    />
                  </td>
                  {columns.map((col, j) => (
                    <td key={j} className={`px-4 py-2.5 ${col.className || ""}`}>
                      {col.render ? col.render(item) : (item as any)[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-slate-400 font-medium">
                  No records found in this view.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const Checkbox: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
  <div 
    onClick={(e) => { e.stopPropagation(); onChange(); }}
    className={`w-4 h-4 rounded-[3px] border transition-all flex items-center justify-center cursor-pointer ${
      checked 
        ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-sm" 
        : "border-slate-300 dark:border-slate-600 bg-[var(--theme-surface)] dark:bg-slate-800 hover:border-[var(--color-primary)]"
    }`}
  >
    {checked && <Check className="h-3 w-3 stroke-[4px]" />}
  </div>
);

export const StatusPill: React.FC<{ label: string; type?: "primary" | "success" | "warning" | "danger" | "neutral" }> = ({ 
  label, 
  type = "primary" 
}) => {
  const styles = {
    primary: "bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/20",
    success: "bg-emerald-50 text-emerald-600 border-emerald-100",
    warning: "bg-amber-50 text-amber-600 border-amber-100",
    danger: "bg-rose-50 text-rose-600 border-rose-100",
    neutral: "bg-slate-50 text-slate-600 border-slate-100",
  };

  return (
    <span className={`px-2 py-0.5 rounded-[4px] text-[11px] font-medium uppercase tracking-tight border ${styles[type]}`}>
      {label}
    </span>
  );
};
