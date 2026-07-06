import React from "react";
import { ActionItem } from "../../types";

interface PivotViewProps {
  tasks: ActionItem[];
}

export const PivotView: React.FC<PivotViewProps> = ({ tasks }) => {
  const statuses = ["not-started", "in-progress", "completed", "overdue"];
  const priorities = ["low", "medium", "high", "critical"];

  // Initialize matrix
  const matrix: Record<string, Record<string, number>> = {};
  priorities.forEach(p => {
    matrix[p] = {};
    statuses.forEach(s => {
      matrix[p][s] = 0;
    });
  });

  // Populate matrix
  tasks.forEach(task => {
    if (matrix[task.priority] && matrix[task.priority][task.status] !== undefined) {
      matrix[task.priority][task.status]++;
    }
  });

  // Calculate totals
  const rowTotals = priorities.map(p => 
    statuses.reduce((sum, s) => sum + matrix[p][s], 0)
  );
  const colTotals = statuses.map(s => 
    priorities.reduce((sum, p) => sum + matrix[p][s], 0)
  );
  const grandTotal = colTotals.reduce((sum, t) => sum + t, 0);

  return (
    <div className="bg-slate-50 dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="p-4 border-b border-gray-100 dark:border-gray-800 bg-[#FAF9F5] dark:bg-gray-800/50">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wider">Task Pivot Analysis</h3>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead>
            <tr className="bg-[#F0EEE6] dark:bg-gray-800">
              <th className="p-4 border-b border-r border-gray-100 dark:border-gray-800 font-bold text-gray-500 uppercase text-[10px]">Priority / Status</th>
              {statuses.map(s => (
                <th key={s} className="p-4 border-b border-gray-100 dark:border-gray-800 font-bold text-gray-500 uppercase text-[10px] text-center">
                  {s.replace("-", " ")}
                </th>
              ))}
              <th className="p-4 border-b border-gray-100 dark:border-gray-800 font-bold text-gray-500 uppercase text-[10px] text-center bg-blue-50/30 dark:bg-blue-900/10">Total</th>
            </tr>
          </thead>
          <tbody>
            {priorities.map((p, i) => (
              <tr key={p} className="hover:bg-[#FAF9F5]/50 dark:hover:bg-gray-800/30 transition-colors">
                <td className="p-4 border-b border-r border-gray-100 dark:border-gray-800 font-medium capitalize">{p}</td>
                {statuses.map(s => (
                  <td key={s} className="p-4 border-b border-gray-100 dark:border-gray-800 text-center font-mono">
                    {matrix[p][s] > 0 ? (
                      <span className="text-[var(--color-primary)] font-bold">{matrix[p][s]}</span>
                    ) : (
                      <span className="text-gray-300 dark:text-gray-600">0</span>
                    )}
                  </td>
                ))}
                <td className="p-4 border-b border-gray-100 dark:border-gray-800 text-center font-bold bg-blue-50/30 dark:bg-blue-900/10">
                  {rowTotals[i]}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-[#F0EEE6] dark:bg-gray-800/50 font-bold">
              <td className="p-4 border-r border-gray-100 dark:border-gray-800 uppercase text-[10px]">Total</td>
              {colTotals.map((t, i) => (
                <td key={i} className="p-4 text-center">{t}</td>
              ))}
              <td className="p-4 text-center text-[var(--color-primary)] text-lg">{grandTotal}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      
      <div className="p-6 bg-[#FAF9F5]/50 dark:bg-gray-800/20 border-t border-gray-100 dark:border-gray-800">
        <p className="text-[11px] text-gray-500 italic">
          * This matrix shows the distribution of tasks across different priority levels and current execution statuses.
        </p>
      </div>
    </div>
  );
};
