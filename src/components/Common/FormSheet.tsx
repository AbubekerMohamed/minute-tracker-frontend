import React from "react";
import { ChevronRight, Check } from "lucide-react";

interface StatusStep {
  id: string;
  label: string;
  isActive: boolean;
  isCompleted?: boolean;
  onClick?: () => void;
}

interface FormSheetProps {
  children: React.ReactNode;
  actions: React.ReactNode;
  secondaryActions?: React.ReactNode;
  smartButtons?: React.ReactNode;
  pipeline?: StatusStep[];
  title?: string;
}

export const FormSheet: React.FC<FormSheetProps> = ({
  children,
  actions,
  secondaryActions,
  smartButtons,
  pipeline,
  title,
}) => {
  return (
    <div className="min-h-full bg-[var(--theme-background)]  font-sans text-[14px] mt-2">
      <div className="max-w-5xl mx-auto w-full">
        {/* Control Panel / Statusbar */}
        <div className="bg-[var(--theme-surface)]/40 dark:bg-slate-800/90 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-t-[6px] px-2 py-1 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-20 shadow-sm shadow-slate-200/50 dark:shadow-none relative">
          <div className="flex items-center gap-4">
            {title && (
              <h1 className="text- text-slate-900 dark:text-white tracking-tight">
                {title}
              </h1>
            )}
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-700 pl-4">
              {actions}
              {secondaryActions}
            </div>
          </div>

          {/* Centered Smart Buttons */}
          {smartButtons && (
            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1">
              {smartButtons}
            </div>
          )}

          {pipeline && pipeline.length > 0 && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md border border-slate-200 dark:border-slate-700">
              {pipeline.map((step, idx) => (
                <React.Fragment key={step.id}>
                  <button
                    type="button"
                    onClick={step.onClick}
                    disabled={!step.onClick}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all duration-300 ${
                      step.isActive
                        ? "bg-white dark:bg-slate-700 text-[var(--color-primary)] dark:text-teal-400 shadow-sm border border-[var(--color-primary)] dark:border-teal-500"
                        : step.isCompleted
                          ? "text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-700/50"
                          : "text-slate-400 dark:text-slate-500 opacity-70 hover:bg-white/30 dark:hover:bg-slate-700/30"
                    } ${!step.onClick ? "cursor-default pointer-events-none" : "cursor-pointer"}`}
                  >
                    {step.isActive && <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]"></div>}
                    {step.isCompleted && !step.isActive && <Check className="w-3 h-3 stroke-[3]" />}
                    {step.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* The "Sheet" */}
        <div className="bg-[var(--theme-surface)] border border-t-0 border-slate-200 dark:border-slate-700 rounded-b-[6px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none overflow-y-auto max-h-[calc(100vh-80px)]">
          {children}
        </div>
      </div>
    </div>
  );
};
