import React from "react";
import { Bell, Search, Plus } from "lucide-react";
import { NotificationList } from "../Notifications/NotificationList";
import Popup from "reactjs-popup";
import "reactjs-popup/dist/index.css";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import NotificationPane from "../Notifications/NotificationPane";

interface HeaderProps {
  title: string;
  onNewAction?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title, onNewAction }) => {
  const { user } = useAuth();
  const { notifications } = useNotifications(user?.id || "");
  const unreadCount = notifications.length;
  const [openPane, setOpenPane] = React.useState(false);

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 pl-10 md:pl-0">
      <div className="flex items-center justify-between px-6 py-1">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{title}</h1>
        </div>

        <div className="flex items-center space-x-4">
          <div className="relative md:block hidden">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search..."
              className="pl-10 pr-4 py-1 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
            />
          </div>

          {onNewAction && (
            <button
              onClick={onNewAction}
              className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>New</span>
            </button>
          )}

          <div className="relative">
            <Popup
              trigger={
                <button
                  className="relative p-2 text-gray-400 hover:text-gray-600 transition-colors"
                  onDoubleClick={() => setOpenPane(true)}
                  title="Click to preview, double-click to open pane"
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
              <div className="bg-white rounded-lg shadow-lg p-2">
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
