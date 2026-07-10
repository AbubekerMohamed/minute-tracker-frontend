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
} from "recharts";
import {
  User,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  ArrowLeft,
  BarChart3,
  CheckSquare,
  Building2,
} from "lucide-react";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";

interface AnalyticsData {
  userId: string;
  userName: string;
  userAvatar?: string;
  userEmail: string;
  userVerified: boolean;
  userIsSuperAdmin: boolean;
  totalActionItems: number;
  completedActionItems: number;
  overdueActionItems: number;
  inProgressActionItems: number;
  notStartedActionItems: number;
  completionRate: number;
  completionTrend: { month: string; count: number }[];
  taskTrend: { month: string; count: number }[];
  priorityBreakdown: { priority: string; count: number }[];
  totalMeetings: number;
  recentMeetings: number;
  meetingFrequency: { month: string; count: number }[];
  meetingStatusBreakdown: {
    scheduled: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };
  departmentMemberships: {
    departmentId: string;
    departmentName: string;
    role: string;
  }[];
}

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

const UserAnalytics: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    authFetch(`/api/users/${id}/analytics`)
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
        <UserAvatar
          name={data.userName}
          avatar={data.userAvatar ? getAvatarUrl(data.userAvatar) : undefined}
          size="xs"
        />
        <div>
          <h1 className="text-[15px] font-bold text-slate-800 dark:text-white">
            {data.userName}
          </h1>
          <p className="text-[11px] text-slate-400">User Analytics</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => navigate(`/users/${id}/overview`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-bold text-slate-500 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Overview
          </button>
          <button
            onClick={() => navigate(`/users/${id}`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-bold text-slate-500 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Profile
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6 max-w-6xl mx-auto">
        {/* KPI row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatTile
            label="Assigned Tasks"
            value={data.totalActionItems}
            icon={CheckSquare}
            color="#0d9488"
          />
          <StatTile
            label="Meetings Attended"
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
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Task created trend */}
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <User className="h-3.5 w-3.5" /> Tasks Assigned Trend
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.taskTrend} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="Assigned"
                  fill="#3b82f6"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department memberships */}
        {data.departmentMemberships.length > 0 && (
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
              <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Building2 className="h-3.5 w-3.5" /> Department Memberships
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      Department
                    </th>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      Role
                    </th>
                    <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700" />
                  </tr>
                </thead>
                <tbody className="text-[13px] divide-y divide-slate-100 dark:divide-slate-800">
                  {data.departmentMemberships.map((m) => (
                    <tr
                      key={m.departmentId}
                      className="hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors cursor-pointer"
                      onClick={() =>
                        navigate(`/departments/${m.departmentId}/overview`)
                      }
                    >
                      <td className="px-5 py-3 font-bold text-slate-700 dark:text-slate-300">
                        {m.departmentName}
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                          {m.role}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="text-[11px] font-black text-[var(--color-primary)] hover:underline">
                          View →
                        </span>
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

export default UserAnalytics;
