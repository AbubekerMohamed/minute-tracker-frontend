import React, { useEffect, useRef } from "react";
import Gantt from "frappe-gantt";
import "../../assets/frappe-gantt.css";
import { ActionItem } from "../../types";

interface GanttViewProps {
  tasks: ActionItem[];
  viewMode?: "Day" | "Week" | "Month";
  onTaskClick?: (task: ActionItem) => void;
}

export const GanttView: React.FC<GanttViewProps> = ({ 
  tasks, 
  viewMode = "Day",
  onTaskClick 
}) => {
  const ganttRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!ganttRef.current || tasks.length === 0) return;

    const ganttTasks = tasks.map(task => ({
      id: task.id,
      name: task.description,
      start: task.startDate || task.createdAt,
      end: task.deadline,
      progress: task.progress,
      dependencies: task.dependencies?.map(d => d.fromId).join(", ") || "",
      custom_class: `gantt-task-${task.priority}`
    }));

    const gantt = new Gantt(ganttRef.current, ganttTasks, {
      on_click: (t: any) => {
        const originalTask = tasks.find(ot => ot.id === t.id);
        if (originalTask && onTaskClick) onTaskClick(originalTask);
      },
      view_mode: viewMode,
      language: "en",
      custom_popup_html: (t: any) => {
        return `
          <div class="p-2 min-w-[200px]">
            <h5 class="font-semibold text-sm mb-1">${t.name}</h5>
            <p class="text-[10px] text-gray-500">Progress: ${t.progress}%</p>
            <p class="text-[10px] text-gray-500">End: ${new Date(t.end).toLocaleDateString()}</p>
          </div>
        `;
      }
    });

    return () => {
      // Cleanup if needed (Frappe-gantt doesn't have a destroy method in some versions)
    };
  }, [tasks, viewMode, onTaskClick]);

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <p>No tasks with dates found to display in Gantt chart.</p>
      </div>
    );
  }

  return (
    <div className="gantt-container overflow-x-auto bg-slate-50 dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 dark:border-slate-800">
      <svg ref={ganttRef} />
      
      <style dangerouslySetInnerHTML={{ __html: `
        .gantt .bar-progress { fill: var(--color-primary); }
        .gantt .bar { fill: #cbd5e1; }
        .gantt .bar-label { fill: #334155; font-size: 11px; font-weight: 500; }
        .gantt-task-critical .bar { fill: #ef4444; }
        .gantt-task-high .bar { fill: #f97316; }
        .gantt .grid-row { fill: #f8fafc; }
        .gantt .grid-header { fill: #ffffff; stroke: #e2e8f0; }
        .dark .gantt .grid-header { fill: #1e293b; stroke: #334155; }
        .dark .gantt .grid-row { fill: #0f172a; }
        .dark .gantt .bar-label { fill: #f1f5f9; }
        .dark .gantt .lower-text, .dark .gantt .upper-text { fill: #94a3b8; }
      `}} />
    </div>
  );
};
