import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ActionItem } from "../../types";

interface TaskChartProps {
  actionItems: ActionItem[];
}

export const TaskChart: React.FC<TaskChartProps> = ({ actionItems }) => {
  // Generate status data from real action items
  const statusData = [
    {
      name: "Not Started",
      value: actionItems.filter((item) => item.status === "not-started").length,
      color: "#6b7280",
    },
    {
      name: "In Progress",
      value: actionItems.filter((item) => item.status === "in-progress").length,
      color: "#3b82f6",
    },
    {
      name: "Completed",
      value: actionItems.filter((item) => item.status === "completed").length,
      color: "#10b981",
    },
    {
      name: "Overdue",
      value: actionItems.filter((item) => {
        const isOverdueByStatus = item.status === "overdue";
        const isOverdueByDeadline =
          new Date(item.deadline) < new Date() && item.status !== "completed";
        return isOverdueByStatus || isOverdueByDeadline;
      }).length,
      color: "#ef4444",
    },
  ];

  // Generate priority data from real action items
  const priorityData = [
    {
      name: "Low",
      count: actionItems.filter((item) => item.priority === "low").length,
      color: "#10b981",
    },
    {
      name: "Medium",
      count: actionItems.filter((item) => item.priority === "medium").length,
      color: "#f59e0b",
    },
    {
      name: "High",
      count: actionItems.filter((item) => item.priority === "high").length,
      color: "#ef4444",
    },
    {
      name: "Critical",
      count: actionItems.filter((item) => item.priority === "critical").length,
      color: "#7c3aed",
    },
  ];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
          Task Status Distribution
        </h3>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={statusData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {statusData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="grid grid-cols-2 gap-4 mt-4">
          {statusData.map((item) => (
            <div key={item.name} className="flex items-center space-x-2">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: item.color }}
              ></div>
              <span className="text-sm text-gray-600">
                {item.name}: {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
          Tasks by Priority
        </h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            data={priorityData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
              {priorityData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
