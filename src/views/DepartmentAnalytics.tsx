import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Users,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ArrowLeft,
  BarChart3,
} from "lucide-react";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";

interface AnalyticsData {
  departmentId: string;
  departmentName: string;
  memberCount: number;
  memberTrend: { month: string; count: number }[];
  totalMeetings: number;
  recentMeetings: number;
  meetingFrequency: { month: string; count: number }[];
  totalActionItems: number;
  completedActionItems: number;
  overdueActionItems: number;
  completionRate: number;
  completionTrend: { month: string; count: number }[];
  priorityBreakdown: { priority: string; count: number }[];
  topMembers: {
    id: string;
    name: string;
    avatar?: string;
    assigned: number;
    completed: number;
    completionRate: number;
  }[];
}

const PRIORITY_COLORS: Record<string, string> = {
  low: "#94a3b8",
  medium: "#f59e0b",
  high: "#f97316",
  critical: "#ef4444",
};

const StatTile: React.FC<{
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  color?: string;
}> = ({ label, value, sub, icon: Icon, color = "var(--color-primary)" }) => (
  <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-4 flex items-start gap-3 shadow-sm">
    <div
      className="p-2 rounded-[6px] flex-shrink-0"
      style={{ backgroundColor: `${color}18` }}
    >
      <Icon className="h-5 w-5" style={{ color }} />
    </div>
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">
        {label}
      </p>
      <p className="text-2xl font-black text-slate-800 dark:text-white leading-none">
        {value}
      </p>
      {sub && <p className="text-[11px] text-slate-400 mt-1">{sub}</p>}
    </div>
  </div>
);

const DepartmentAnalytics: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    authFetch(`/api/departments/${id}/analytics`)
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (error || !data)
    return (
      <div className="flex flex-col items-center justify-center h-64 text-slate-400">
        <BarChart3 className="h-10 w-10 mb-3 opacity-30" />
        <p className="font-bold">Could not load analytics</p>
        <p className="text-[12px]">{error}</p>
      </div>
    );

  return (
    <div className="min-h-screen bg-[var(--form-bg)]">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[var(--form-bg)] border-b border-slate-200 dark:border-slate-700 px-6 py-3 flex items-center gap-4 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
        >
          <ArrowLeft className="h-4 w-4 text-slate-500" />
        </button>
        <div>
          <h1 className="text-[15px] font-bold text-slate-800 dark:text-white">
            {data.departmentName}
          </h1>
          <p className="text-[11px] text-slate-400">Department Analytics</p>
        </div>
      </div>

      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatTile
            label="Members"
            value={data.memberCount}
            icon={Users}
            color="#0d9488"
          />
          <StatTile
            label="Total Meetings"
            value={data.totalMeetings}
            sub={`${data.recentMeetings} in last 6 months`}
            icon={Calendar}
            color="#3b82f6"
          />
          <StatTile
            label="Completion Rate"
            value={`${data.completionRate}%`}
            sub={`${data.completedActionItems} / ${data.totalActionItems} tasks`}
            icon={CheckCircle2}
            color="#10b981"
          />
          <StatTile
            label="Overdue Tasks"
            value={data.overdueActionItems}
            icon={AlertTriangle}
            color="#ef4444"
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Meeting frequency */}
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5" /> Meeting Frequency
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.meetingFrequency} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Meetings"
                  fill="var(--color-primary)"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Task completion trend */}
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <TrendingUp className="h-3.5 w-3.5" /> Task Completion Trend
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data.completionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Completed"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Priority breakdown */}
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <BarChart3 className="h-3.5 w-3.5" /> Tasks by Priority
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={data.priorityBreakdown}
                barSize={24}
                layout="vertical"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#f0f0f0"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  dataKey="priority"
                  type="category"
                  tick={{ fontSize: 11 }}
                  width={60}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Tasks"
                  radius={[0, 3, 3, 0]}
                  fill="#94a3b8"
                  // per-bar color via Cell is complex; use a single shade per priority via label
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Member trend */}
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <Users className="h-3.5 w-3.5" /> New Members Trend
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.memberTrend} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="New Members"
                  fill="#3b82f6"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top members table */}
        {data.topMembers.length > 0 && (
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Users className="h-3.5 w-3.5" /> Top Performers
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      Member
                    </th>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      Assigned
                    </th>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      Completed
                    </th>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      Rate
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[13px] divide-y divide-slate-100 dark:divide-slate-800">
                  {data.topMembers.map((m) => (
                    <tr
                      key={m.id}
                      className="hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            name={m.name}
                            avatar={
                              m.avatar ? getAvatarUrl(m.avatar) : undefined
                            }
                            size="xs"
                          />
                          <span className="font-bold text-slate-700 dark:text-slate-300">
                            {m.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3 font-medium">{m.assigned}</td>
                      <td className="px-5 py-3 font-medium text-emerald-600">
                        {m.completed}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 bg-[#F0EEE6] dark:bg-slate-700 rounded-full overflow-hidden max-w-[100px]">
                            <div
                              className="h-full bg-[var(--color-primary)] transition-all"
                              style={{ width: `${m.completionRate}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-black text-slate-500 w-8">
                            {m.completionRate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentAnalytics;
