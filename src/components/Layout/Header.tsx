import React from "react";
import { Bell, FileText, Plus, PanelLeftClose, PanelLeft } from "lucide-react";
import { NotificationList } from "../Notifications/NotificationList";
import Popup from "reactjs-popup";
import "reactjs-popup/dist/index.css";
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

        <div className="flex items-center space-x-4">
          {onNewAction && (
            <button
              onClick={onNewAction}
              className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>{t("New")}</span>
            </button>
          )}

          <div className="relative">
            {/* Guidelines Icon */}
            <button
              onClick={openGuidelines}
              className="p-2 text-gray-600 hover:bg-teal-50 rounded-lg transition-colors"
              title="View  Guidelines"
              aria-label="View  Guidelines"
              data-tour="header-guidelines"
            >
              <FileText className="h-5 w-5" />
            </button>
            <Popup
              trigger={
                <button
                  className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors"
                  onDoubleClick={() => setOpenPane(true)}
                  title={t("Click to preview, double-click to open pane")}
                  data-tour="header-notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
              }
              position="bottom right"
              on="click"
              closeOnDocumentClick
              arrow={false}
              contentStyle={{
                padding: 0,
                borderRadius: 8,
                width: 350,
                maxHeight: 400,
                overflowY: "auto",
              }}
            >
              <div className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-lg shadow-lg p-2">
                <NotificationList userId={user?.id || ""} />
              </div>
            </Popup>
            <NotificationPane
              isOpen={openPane}
              onClose={() => setOpenPane(false)}
              userId={user?.id || ""}
            />
          </div>
        </div>
      </div>
    </header>
  );
};
