import React from "react";
import { ActionItem, TaskDependency } from "../../types";
import { ArrowRight, GitBranch } from "lucide-react";

interface DependencyGraphProps {
  actionItem: ActionItem;
  onTaskClick?: (taskId: string) => void;
}

export const DependencyGraph: React.FC<DependencyGraphProps> = ({
  actionItem,
  onTaskClick,
}) => {
  const dependencies = actionItem.dependencies || [];
  const dependedOnBy = actionItem.dependedOnBy || [];

  if (dependencies.length === 0 && dependedOnBy.length === 0) {
    return (
      <div className="text-xs text-slate-400 italic p-4 text-center">
        No dependencies configured for this task
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tasks this task depends on */}
      {dependencies.length > 0 && (
        <div>
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <ArrowRight className="w-3 h-3" />
            Depends On ({dependencies.length})
          </h4>
          <div className="space-y-2">
            {dependencies.map((dep) => (
              <div
                key={dep.id}
                className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-100 dark:border-slate-800"
              >
                <GitBranch className="w-3 h-3 text-slate-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                    {dep.fromTask?.description || "Unknown task"}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Type: <span className="font-semibold">{dep.type}</span>
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                    dep.fromTask?.status === "completed"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                  }`}
                >
                  {dep.fromTask?.status || "unknown"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tasks that depend on this task */}
      {dependedOnBy.length > 0 && (
        <div>
          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <ArrowRight className="w-3 h-3 rotate-180" />
            Required By ({dependedOnBy.length})
          </h4>
          <div className="space-y-2">
            {dependedOnBy.map((dep) => (
              <div
                key={dep.id}
                className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-900/50 rounded border border-slate-100 dark:border-slate-800"
              >
                <GitBranch className="w-3 h-3 text-slate-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                    {dep.toTask?.description || "Unknown task"}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Type: <span className="font-semibold">{dep.type}</span>
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                    dep.toTask?.status === "completed"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                  }`}
                >
                  {dep.toTask?.status || "unknown"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="text-[10px] text-slate-500">
          <span className="font-semibold">Dependency Types:</span>
          <span className="ml-2">FS=Finish-Start, SS=Start-Start, FF=Finish-Finish, SF=Start-Finish</span>
        </div>
      </div>
    </div>
  );
};
