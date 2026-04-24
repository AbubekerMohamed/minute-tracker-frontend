import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { 
  CheckSquare, 
  Calendar, 
  AlertTriangle, 
  TrendingUp, 
  RefreshCw,
  Download
} from "lucide-react";
import { StatCard } from "../components/Dashboard/StatCard";
import { TaskChart } from "../components/Dashboard/TaskChart";
import { RecentActivity } from "../components/Dashboard/RecentActivity";
import { ActionItem, Meeting } from "../types";
import AppLoader from "../components/Common/Loader";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { ControlPanel } from "../components/Common/ControlPanel";

export const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [departmentsCount, setDepartmentsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [aiRes, mtRes, deptRes] = await Promise.all([
          authFetch("/api/action-items"),
          authFetch("/api/meetings"),
          authFetch("/api/departments/accessible"),
        ]);
        const aiJson = aiRes.ok ? await aiRes.json().catch(() => []) : [];
        const mtJson = mtRes.ok ? await mtRes.json().catch(() => []) : [];
        const deptJson = deptRes.ok ? await deptRes.json().catch(() => []) : [];
        setActionItems(Array.isArray(aiJson) ? aiJson : []);
        setMeetings(Array.isArray(mtJson) ? mtJson : []);
        setDepartmentsCount(Array.isArray(deptJson) ? deptJson.length : 0);
      } catch {
        setActionItems([]);
        setMeetings([]);
        setDepartmentsCount(0);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  const visibleActionItems = useMemo(() => isSuperAdmin
    ? actionItems
    : actionItems.filter(item => item.assignees?.some(a => a.id === user?.id)),
    [actionItems, isSuperAdmin, user?.id]
  );

  const visibleMeetings = useMemo(() => isSuperAdmin
    ? meetings
    : meetings.filter(m => m.attendees?.some(a => a.id === user?.id)),
    [meetings, isSuperAdmin, user?.id]
  );

  const stats = useMemo(() => {
    const total = visibleActionItems.length;
    const completed = visibleActionItems.filter(i => i.status === "completed").length;
    const overdue = visibleActionItems.filter(i => {
      const isOverdueByStatus = i.status === "overdue";
      const isOverdueByDeadline = new Date(i.deadline) < new Date() && i.status !== "completed";
      return isOverdueByStatus || isOverdueByDeadline;
    }).length;
    return { total, completed, overdue, meetings: visibleMeetings.length };
  }, [visibleActionItems, visibleMeetings]);

  if (loading) return <AppLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--theme-background)] font-sans text-[14px]">
      <ControlPanel
        title="Enterprise Dashboard"
        breadcrumbs={[{ label: "Home" }]}
        rightActions={
          <div className="flex items-center gap-2">
            <button className="p-1.5 text-slate-400 hover:text-[var(--theme-primary)] transition-colors rounded-[4px] hover:bg-slate-100 dark:hover:bg-slate-700">
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <main className="p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* KPI Stat Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Actions" 
            value={stats.total.toString()} 
            icon={CheckSquare}
            trend={{ value: 12, isUp: true }}
          />
          <StatCard 
            title="Completed" 
            value={stats.completed.toString()} 
            icon={TrendingUp}
            trend={{ value: 8, isUp: true }}
          />
          <StatCard 
            title="Overdue" 
            value={stats.overdue.toString()} 
            icon={AlertTriangle}
            trend={{ value: 5, isUp: false }}
          />
          <StatCard 
            title="Meetings" 
            value={stats.meetings.toString()} 
            icon={Calendar}
            trend={{ value: 2, isUp: true }}
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-12 gap-6">
          {/* Primary Charts (8-column) */}
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm p-4">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">
                  Task Performance Analysis
                </h3>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--theme-primary)]"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Completed</span>
                  </div>
                  <div className="flex items-center gap-1.5 ml-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-[var(--theme-secondary)]"></div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending</span>
                  </div>
                </div>
              </div>
              <div className="h-[320px]">
                <TaskChart actionItems={visibleActionItems} />
              </div>
            </div>

            {/* Performance Metrics Table / Grid */}
            <div className="bg-[var(--theme-surface)] rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
               <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
                 <h3 className="font-bold text-slate-800 dark:text-white uppercase text-[12px] tracking-widest">Departmental Breakdown</h3>
                 <button className="text-[11px] font-black text-[var(--theme-primary)] uppercase tracking-wider hover:underline">View All</button>
               </div>
               <div className="p-0 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-white dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-700">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Department</th>
                        <th className="px-4 py-3 font-semibold">Open Tasks</th>
                        <th className="px-4 py-3 font-semibold">Success Rate</th>
                        <th className="px-4 py-3 font-semibold">Trend</th>
                      </tr>
                    </thead>
                    <tbody className="text-[13px] divide-y divide-slate-100 dark:divide-slate-800">
                      {[
                        { name: 'Executive Board', tasks: 12, rate: '94%', trend: 'up' },
                        { name: 'Finance & Accounts', tasks: 8, rate: '88%', trend: 'up' },
                        { name: 'Human Resources', tasks: 15, rate: '76%', trend: 'down' },
                        { name: 'Operations', tasks: 24, rate: '82%', trend: 'up' },
                      ].map((row, i) => (
                        <tr key={i} className="group hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                          <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-300">{row.name}</td>
                          <td className="px-4 py-3">{row.tasks}</td>
                          <td className="px-4 py-3">
                             <div className="flex items-center gap-3">
                               <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                 <div className="h-full bg-[var(--theme-primary)]" style={{ width: row.rate }}></div>
                               </div>
                               <span className="font-bold text-[11px] text-slate-600 dark:text-slate-400">{row.rate}</span>
                             </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={row.trend === 'up' ? 'text-emerald-500' : 'text-rose-500'}>
                              {row.trend === 'up' ? <TrendingUp className="h-4 w-4" /> : <TrendingUp className="h-4 w-4 rotate-180" />}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
               </div>
            </div>
          </div>

          {/* Activity Feed (4-column) */}
          <div className="col-span-12 lg:col-span-4">
             <RecentActivity />
          </div>
        </div>
      </main>
    </div>
  );
};
