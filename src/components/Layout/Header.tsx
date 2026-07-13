import React from "react";
import { Bell, FileText, Plus, PanelLeftClose, PanelLeft } from "lucide-react";
import { Badge } from "antd";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import NotificationPane from "../Notifications/NotificationPane";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useViewMode } from "../../contexts/ViewModeContext";

interface HeaderProps {
  title: string;
  onNewAction?: () => void;
  sidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onNewAction,
  sidebarOpen,
  onToggleSidebar,
}) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { unreadNotifications } = useNotifications(user?.id || "");
  const unreadCount = unreadNotifications.length;
  const [openPane, setOpenPane] = React.useState(false);
  const { viewMode, setViewMode } = useViewMode();

  const navigate = useNavigate();
  const isSuperAdmin = Boolean(
    (user as { isSuperAdmin?: boolean } | null)?.isSuperAdmin,
  );

  const openGuidelines = () => {
    navigate("/guidelines");
  };

  return (
    <header className="#F0EEE6 dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 flex items-center shrink-0">
      <div className="flex items-center justify-between px-1 w-full">
        <div className="flex items-center space-x-3">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="flex p-2 text-gray-600 hover:bg-teal-50 dark:text-gray-300 dark:hover:bg-teal-900/30 rounded-lg transition-all duration-300 transform active:scale-90"
              title={sidebarOpen ? t("Close Sidebar") : t("Open Sidebar")}
            >
              <div
                className={`transition-all duration-300 transform ${
                  sidebarOpen ? "rotate-0" : "rotate-180"
                }`}
              >
                {sidebarOpen ? (
                  <PanelLeftClose className="h-5 w-5" />
                ) : (
                  <PanelLeft className="h-5 w-5 text-teal-600" />
                )}
              </div>
            </button>
          )}
          <h1 className="text-[14px] font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight">
            {title}
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          {onNewAction && (
            <button
              onClick={onNewAction}
              className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>{t("New")}</span>
            </button>
          )}

          {/* View Mode Toggle — hidden for superAdmins */}
          {!isSuperAdmin && (
            <div
              className="flex items-center bg-slate-100 dark:bg-slate-700 rounded-[6px] p-0.5 gap-0.5"
              title="Toggle view scope"
            >
              <button
                onClick={() => setViewMode("all")}
                className={`px-2.5 py-1 rounded-[4px] text-[11px] font-black uppercase tracking-wider transition-all duration-200 ${
                  viewMode === "all"
                    ? "bg-white dark:bg-slate-600 text-slate-800 dark:text-white shadow-sm"
                    : "text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
              >
                {t("All")}
              </button>
              <button
                onClick={() => setViewMode("member")}
                className={`px-2.5 py-1 rounded-[4px] text-[11px] font-black uppercase tracking-wider transition-all duration-200 ${
                  viewMode === "member"
                    ? "bg-[var(--color-primary)] text-white shadow-sm"
                    : "text-slate-400 dark:text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                }`}
              >
                {t("As Member")}
              </button>
            </div>
          )}

          {/* Guidelines */}
          <button
            onClick={openGuidelines}
            className="p-2 text-gray-600 hover:bg-teal-50 dark:text-gray-300 dark:hover:bg-teal-900/30 rounded-lg transition-colors"
            title="View Guidelines"
            aria-label="View Guidelines"
            data-tour="header-guidelines"
          >
            <FileText className="h-5 w-5" />
          </button>

          {/* Notifications */}
          <button
            onClick={() => setOpenPane(true)}
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-900/30 rounded-lg transition-colors"
            title={t("Notifications")}
            data-tour="header-notifications"
            aria-label="Notifications"
          >
            <Badge
              count={unreadCount}
              size="small"
              overflowCount={99}
              styles={{
                indicator: {
                  backgroundColor: "#ef4444",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 10,
                  minWidth: 16,
                  height: 16,
                  lineHeight: "16px",
                  padding: "0 4px",
                  boxShadow: "0 0 0 1.5px #fff",
                },
              }}
            >
              <Bell className="h-5 w-5" />
            </Badge>
          </button>

          <NotificationPane
            isOpen={openPane}
            onClose={() => setOpenPane(false)}
            userId={user?.id || ""}
          />
        </div>
      </div>
    </header>
  );
};
