import React from "react";
import { FolderOpen, LucideIcon } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: LucideIcon;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon: Icon = FolderOpen,
  actionLabel,
  onAction,
  actionIcon: ActionIcon,
}) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[6px] shadow-sm max-w-md mx-auto my-8 animate-in fade-in zoom-in duration-300">
      <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-full text-slate-400 dark:text-slate-500 mb-4">
        <Icon className="h-12 w-12 stroke-[1.5]" />
      </div>
      <h3 className="text-[16px] font-bold text-slate-800 dark:text-white mb-2 uppercase tracking-wide">
        {title}
      </h3>
      <p className="text-[13px] text-slate-500 dark:text-slate-400 mb-6 max-w-xs leading-normal">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-black hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all active:scale-95"
        >
          {ActionIcon && <ActionIcon className="h-4 w-4" />}
          {actionLabel.toUpperCase()}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
