import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { formatDistanceToNow } from "date-fns";
import {
  Bell,
  CheckCheck,
  Clock,
  AlertCircle,
  Calendar as CalendarIcon,
  ClipboardList,
} from "lucide-react";

import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, StatusPill, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView } from "../components/Common/ActivityView";
import { CalendarView } from "../components/Common/CalendarView";

import { useAuth } from "../hooks/useAuth";
import { useNotifications } from "../hooks/useNotifications";
import { Notification } from "../types";
import PageLoader from "../components/Common/PageLoader";
import { EmptyState } from "../components/Common/EmptyState";

export const Notifications = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    unreadNotifications,
    readNotifications,
    loading,
    markNotificationAsRead,
  } = useNotifications(user?.id || "");

  const [view, setView] = useState<ViewMode>("list");
  const [searchChips, setSearchChips] = useState<string[]>([]);

  const allNotifications = useMemo(() => {
    return [...unreadNotifications, ...readNotifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [unreadNotifications, readNotifications]);

  const filteredNotifications = useMemo(() => {
    if (searchChips.length === 0) return allNotifications;
    return allNotifications.filter(n =>
      searchChips.every(chip =>
        n.title.toLowerCase().includes(chip.toLowerCase()) ||
        n.message.toLowerCase().includes(chip.toLowerCase())
      )
    );
  }, [allNotifications, searchChips]);

  const calendarEvents = useMemo(() => {
    return filteredNotifications.map(n => ({
      id: n.id,
      title: n.title,
      start: new Date(n.createdAt),
      color: n.read ? "#cbd5e1" : "var(--color-primary)"
    }));
  }, [filteredNotifications]);

  const markAll = async () => {
    try {
      await Promise.all(
        unreadNotifications.map((n) => markNotificationAsRead(n.id))
      );
    } catch {
      // no-op
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "deadline-reminder": return <Clock className="h-4 w-4 text-rose-500" />;
      case "overdue-task": return <AlertCircle className="h-4 w-4 text-rose-600" />;
      case "meeting-reminder": return <CalendarIcon className="h-4 w-4 text-blue-500" />;
      case "task-assigned": return <ClipboardList className="h-4 w-4 text-teal-500" />;
      default: return <Bell className="h-4 w-4 text-slate-400" />;
    }
  };

  // --- View Mappings ---

  const listColumns: Column<Notification>[] = [
    {
      header: t("Notification"),
      key: "title",
      render: (n) => (
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-[4px] ${!n.read ? 'bg-teal-50 dark:bg-teal-900/30' : 'bg-[#FAF9F5] dark:bg-slate-800'}`}>
            {getNotificationIcon(n.type)}
          </div>
          <div className="flex flex-col">
            <span className={`font-bold text-[14px] ${!n.read ? 'text-slate-900 dark:text-white' : 'text-slate-500'}`}>{n.title}</span>
            <span className="text-[12px] text-slate-400 line-clamp-1">{n.message}</span>
          </div>
        </div>
      )
    },
    {
      header: t("Type"),
      key: "type",
      render: (n) => <StatusPill label={n.type.replace("-", " ")} type="neutral" />
    },
    {
      header: t("Received"),
      key: "createdAt",
      render: (n) => (
        <div className="flex items-center gap-1.5 text-slate-400 text-[12px] font-medium">
          <Clock className="h-3.5 w-3.5" />
          <span>{formatDistanceToNow(new Date(n.createdAt))} ago</span>
        </div>
      )
    },
    {
      header: t("Status"),
      key: "read",
      render: (n) => <StatusPill label={n.read ? t("Read") : t("Unread")} type={n.read ? "neutral" : "success"} />
    }
  ];

  const kanbanColumns = useMemo(() => {
    return [
      { id: "unread", title: t("Unread"), items: filteredNotifications.filter(n => !n.read) },
      { id: "read", title: t("Read"), items: filteredNotifications.filter(n => n.read) }
    ];
  }, [filteredNotifications]);

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title={t("Notifications")}
        breadcrumbs={[{ label: t("User") }, { label: t("Notifications") }]}
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder={t("Search notifications...")}
      />

      <div className="p-2 overflow-hidden flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="flex bg-[#F0EEE6] dark:bg-slate-700 p-0.5 rounded-[4px]">
              <button className="px-3 py-1 bg-[var(--theme-surface)] dark:bg-slate-600 rounded-[3px] text-[11px] font-bold uppercase tracking-tight text-[var(--color-primary)] shadow-sm">{t("All")}</button>
              <button className="px-3 py-1 text-[11px] font-bold uppercase tracking-tight text-slate-500">{t("Mentions")}</button>
            </div>
            <div className="text-[12px] font-bold text-slate-400 uppercase tracking-tighter">
              {unreadNotifications.length} {t("Unread")}
            </div>
          </div>

          {unreadNotifications.length > 0 && (
            <button
              onClick={markAll}
              className="flex items-center gap-2 px-4 py-1.5 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 rounded-[4px] text-[12px] font-black hover:bg-teal-50 transition-all"
            >
              <CheckCheck className="h-4 w-4 stroke-[3px]" />
              {t("Mark all as read")}
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {filteredNotifications.length === 0 ? (
            <EmptyState
              title={t("No Notifications")}
              description={t("You don't have any notifications at the moment.")}
              icon={Bell}
            />
          ) : (
            <>
              {view === "list" && (
                <ListView
                  data={filteredNotifications}
                  columns={listColumns}
                  onRowClick={(n) => {
                    if (!n.read) markNotificationAsRead(n.id);
                    if (n.actionItemId) navigate(`/tasks/${n.actionItemId}`);
                  }}
                />
              )}

              {view === "kanban" && (
                <KanbanView
                  columns={kanbanColumns}
                  renderCard={(n) => (
                    <div onClick={() => !n.read && markNotificationAsRead(n.id)} className="cursor-pointer">
                      <div className="flex items-start justify-between mb-3">
                        <div className={`p-2 rounded-[4px] ${!n.read ? 'bg-teal-50 dark:bg-teal-900/30' : 'bg-[#FAF9F5] dark:bg-slate-800'}`}>
                          {getNotificationIcon(n.type)}
                        </div>
                        <span className="text-[10px] font-black text-slate-300 uppercase">{n.type.split("-")[0]}</span>
                      </div>
                      <h4 className={`text-[14px] font-bold leading-tight mb-1 ${!n.read ? 'text-slate-900 dark:text-white' : 'text-slate-500'}`}>{n.title}</h4>
                      <p className="text-[12px] text-slate-400 font-medium line-clamp-3 mb-4">{n.message}</p>

                      <div className="flex items-center justify-between pt-3 border-t border-slate-50 dark:border-slate-700/50">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                          <Clock className="h-3 w-3" />
                          {formatDistanceToNow(new Date(n.createdAt))} ago
                        </div>
                        {!n.read && <div className="w-2 h-2 bg-teal-500 rounded-full" />}
                      </div>
                      <KanbanCardFooter />
                    </div>
                  )}
                />
              )}

              {view === "activity" && (
                <ActivityView
                  data={filteredNotifications}
                  getActivities={(n) => [
                    { id: n.id, type: "todo", dueDate: n.createdAt, status: n.read ? "completed" : "planned" }
                  ]}
                  renderTitle={(n) => (
                    <div className="flex items-center gap-3">
                      <div className="p-1.5 rounded-full bg-[#FAF9F5] dark:bg-slate-700">
                        {getNotificationIcon(n.type)}
                      </div>
                      <span className={`text-[14px] font-medium ${!n.read ? 'text-slate-800 dark:text-white' : 'text-slate-400'}`}>{n.title}</span>
                    </div>
                  )}
                />
              )}

              {view === "calendar" && (
                <CalendarView
                  events={calendarEvents}
                  onEventClick={(e) => {
                    const n = allNotifications.find(nt => nt.id === e.id);
                    if (n && !n.read) markNotificationAsRead(n.id);
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
