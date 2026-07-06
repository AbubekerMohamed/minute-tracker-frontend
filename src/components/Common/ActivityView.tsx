import React from "react";
import { Mail, Phone, CheckSquare, Calendar, Plus } from "lucide-react";

export type ActivityType = "email" | "call" | "todo" | "meeting";

export interface Activity {
  id: string;
  type: ActivityType;
  dueDate: string;
  status: "overdue" | "today" | "planned" | "completed";
}

interface ActivityViewProps<T> {
  data: T[];
  getActivities: (item: T) => Activity[];
  onActivityClick?: (item: T, type: ActivityType) => void;
  renderTitle: (item: T) => React.ReactNode;
}

export const ActivityView = <T extends { id: string }>({
  data,
  getActivities,
  onActivityClick,
  renderTitle,
}: ActivityViewProps<T>) => {
  const activityTypes: { type: ActivityType; icon: any; label: string }[] = [
    { type: "email", icon: Mail, label: "Email" },
    { type: "call", icon: Phone, label: "Call" },
    { type: "todo", icon: CheckSquare, label: "To-Do" },
    { type: "meeting", icon: Calendar, label: "Meeting" },
  ];

  const getStatusColor = (status: Activity["status"]) => {
    switch (status) {
      case "overdue": return "bg-rose-500 shadow-rose-200/50";
      case "today": return "bg-amber-500 shadow-amber-200/50";
      case "planned": return "bg-emerald-500 shadow-emerald-200/50";
      default: return "bg-slate-200 dark:bg-slate-700";
    }
  };

  return (
    <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-180px)] custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700">
            <tr className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="px-6 py-3 w-1/3">Record</th>
              {activityTypes.map((at) => (
                <th key={at.type} className="px-4 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <at.icon className="h-4 w-4" />
                    <span>{at.label}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {data.map((item) => {
              const activities = getActivities(item);
              return (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-800 dark:text-slate-200">
                    {renderTitle(item)}
                  </td>
                  {activityTypes.map((at) => {
                    const act = activities.find((a) => a.type === at.type);
                    return (
                      <td key={at.type} className="px-4 py-4 text-center">
                        <div 
                          onClick={() => onActivityClick?.(item, at.type)}
                          className="flex justify-center"
                        >
                          {act ? (
                            <div 
                              className={`w-3 h-3 rounded-full cursor-pointer shadow-lg transition-transform hover:scale-125 ${getStatusColor(act.status)}`}
                              title={`${act.status.toUpperCase()} - ${act.dueDate}`}
                            />
                          ) : (
                            <button className="group">
                              <Plus className="h-4 w-4 text-slate-200 dark:text-slate-700 group-hover:text-[var(--color-primary)] transition-colors" />
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
