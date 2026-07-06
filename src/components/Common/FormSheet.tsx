import React from "react";
import { ChevronRight, Check } from "lucide-react";

interface StatusStep {
  id: string;
  label: string;
  isActive: boolean;
  isCompleted?: boolean;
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
              <h1 className="text-[18px] text-slate-900 dark:text-white tracking-tight">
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
            <div className="flex items-center bg-slate-50 dark:bg-slate-900/50 p-0.5 rounded-[4px] border border-slate-100 dark:border-slate-800">
              {pipeline.map((step, idx) => (
                <React.Fragment key={step.id}>
                  <div
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-[3px] text-[11px] font-black uppercase tracking-wider transition-all duration-300 ${step.isActive
                      ? "bg-[var(--theme-primary)] text-white shadow-sm"
                      : step.isCompleted
                        ? "text-[var(--theme-primary)] hover:bg-[var(--theme-primary)]/5"
                        : "text-slate-400 opacity-60"
                      }`}
                  >
                    {step.isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                    {step.label}
                  </div>
                  {idx < pipeline.length - 1 && (
                    <div className="px-0.5 opacity-20">
                      <ChevronRight className="h-3 w-3" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* The "Sheet" */}
        <div className="bg-[var(--theme-surface)] border border-t-0 border-slate-200 dark:border-slate-700 rounded-b-[6px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none">
          {children}
        </div>
      </div>
    </div>
  );
};
