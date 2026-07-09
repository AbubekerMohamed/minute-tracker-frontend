import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { ActionItem } from "../../types";

interface TaskChartProps {
  actionItems: ActionItem[];
}

export const TaskChart: React.FC<TaskChartProps> = ({ actionItems }) => {
  const data = [
    {
      name: "Total",
      value: actionItems.length,
    },
    {
      name: "Not Started",
      value: actionItems.filter((item) => item.status === "not-started").length,
    },
    {
      name: "In Progress",
      value: actionItems.filter((item) => item.status === "in-progress").length,
    },
    {
      name: "Completed",
      value: actionItems.filter((item) => item.status === "completed").length,
    },
    {
      name: "Overdue",
      value: actionItems.filter((item) => {
        const isOverdueByStatus = item.status === "overdue";
        const isOverdueByDeadline =
          new Date(item.deadline) < new Date() && item.status !== "completed";
        return isOverdueByStatus || isOverdueByDeadline;
      }).length,
    },
  ];

  const colors = [
    "var(--theme-primary)",
    "#94a3b8", // slate-400 for Not Started
    "#f59e0b", // amber-500 for In Progress
    "#10b981", // emerald-500 for Completed
    "#f43f5e", // rose-500 for Overdue
  ];

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        barSize={40}
      >
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
          dy={10}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#64748b", fontSize: 11, fontWeight: 600 }}
        />
        <Tooltip
          cursor={{ fill: "rgba(0,0,0,0.02)" }}
          contentStyle={{
            borderRadius: "6px",
            border: "1px solid var(--border-input, #e2e8f0)",
            backgroundColor: "var(--theme-surface, #ffffff)",
            boxShadow: "0 10px 15px -3px rgb(0 0 0 / 0.1)",
            fontSize: "12px",
            fontWeight: "bold",
            color: "var(--text-main, #0f172a)",
          }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};
