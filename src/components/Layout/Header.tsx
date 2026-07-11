import React from "react";
import { Bell, FileText, Plus, PanelLeftClose, PanelLeft } from "lucide-react";
import { Badge } from "antd";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import NotificationPane from "../Notifications/NotificationPane";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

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

  const navigate = useNavigate();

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
