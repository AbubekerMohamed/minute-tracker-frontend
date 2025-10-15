import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  Building2,
  Users,
  FileText,
  Bell,
  Settings,
  LogOut,
  Menu,
  X as CloseIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import Popup from "reactjs-popup";
import "reactjs-popup/dist/index.css";
import { isActive } from "../../utils/extensionFuns";
import zamzamFull from "../../assets/images/zamzam_full_transparent.png";
import zamzamFullWhite from "../../assets/images/zamzam_logo_transparent_white.png";
import zamzamIcon from "../../assets/images/zamzam_icon_transparent.png";
import { useTranslation } from "react-i18next";
import { authFetch } from "../../services/api";
import { useTheme } from "../../hooks/useTheme";

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isDark = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const [hasDeptMembership, setHasDeptMembership] = useState<boolean>(false);
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const r = await authFetch(`/api/departments/me/memberships`);
        if (!ignore) setHasDeptMembership(r.ok && (await r.json()).length > 0);
      } catch {
        if (!ignore) setHasDeptMembership(false);
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, []);

  if (!user) return null;

  type NavItem = {
    id: string;
    name: string;
    icon: React.ComponentType<{ className?: string }>;
  };
  const navigation: NavItem[] = [
    { id: "/dashboard", name: t("Dashboard"), icon: LayoutDashboard },
    { id: "/meetings", name: t("Meetings"), icon: Calendar },
    { id: "/actions", name: t("Action Items"), icon: CheckSquare },
    { id: "/reports", name: t("Reports"), icon: FileText },
    ...(isSuperAdmin || hasDeptMembership
      ? [{ id: "/departments", name: t("Departments"), icon: Building2 }]
      : []),
    ...(isSuperAdmin ? [{ id: "/users", name: t("Users"), icon: Users }] : []),
    { id: "/notifications", name: t("Notifications"), icon: Bell },
    { id: "/settings", name: t("Settings"), icon: Settings },
  ];

  // Sidebar content as a component for reuse
  const SidebarContent = (
    <div className="bg-white dark:bg-gray-800 shadow-lg h-screen overflow-hidden flex flex-col md:w-52 w-full">
      <div className="p-2 border-b border-gray-200 dark:border-gray-700">
        <img
          src={isDark ? zamzamFullWhite : zamzamFull}
          alt="Zamzam Logo"
          className="object-contain w-full h-10"
        />
        <h1 className="font-semibold text-gray-900 dark:text-white pl-2">
          Task Tracker
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-300 pl-2">
          {t("Meeting Management")}
        </p>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActiveResult: boolean = isActive(location.pathname, item.id);
          return (
            <Link
              key={item.id}
              to={item.id}
              onClick={() => setMobileOpen(false)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                isActiveResult
                  ? "bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border-r-2 border-teal-700 dark:border-teal-500"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="font-medium">{item.name}</span>
            </Link>
          );
        })}
      </nav>
      {/* User dropdown using reactjs-popup */}
      <div className="relative py-2 px-4 border-t border-gray-200 dark:border-gray-700 shrink-0 bg-white dark:bg-gray-800">
        <Popup
          trigger={
            <div className="flex items-center space-x-3 cursor-pointer">
              <img
                className="h-10 w-10 rounded-full object-contain"
                src={user?.avatar || zamzamIcon}
                alt={user?.name}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize"></p>
              </div>
            </div>
          }
          position="top right"
          on="click"
          closeOnDocumentClick
          arrow={false}
          contentStyle={{
            padding: 0,
            borderRadius: 8,
            minWidth: 192,
            backgroundColor: "var(--popup-bg, #ffffff)",
            border: "1px solid var(--popup-border, #e5e7eb)",
          }}
        >
          <div className="w-52 bg-white dark:bg-gray-800 rounded-lg shadow-lg py-2 z-10 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center px-4 py-2">
              <div className="mr-3">
                <img
                  className="h-8 w-8 rounded-full"
                  src={user.avatar || zamzamIcon}
                  alt={user?.name}
                />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 capitalize"></p>
              </div>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            <button
              onClick={() => navigate("/profile")}
              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <span className="text-sm">{t("Edit Profile")}</span>
            </button>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            <button
              onClick={logout}
              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span className="text-sm">{t("Logout")}</span>
            </button>
          </div>
        </Popup>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sidebar toggle button */}
      <button
        className="fixed top-4 left-4 z-40 md:hidden bg-white dark:bg-gray-800 rounded-full p-2 shadow-md"
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
        style={{ display: mobileOpen ? "none" : undefined }}
      >
        <Menu className="h-6 w-6 text-gray-700 dark:text-gray-300" />
      </button>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="w-64 h-screen bg-white dark:bg-gray-800 shadow-lg relative">
            <button
              className="absolute top-4 right-4 z-50 bg-gray-100 dark:bg-gray-700 rounded-full p-1"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
            >
              <CloseIcon className="h-6 w-6 text-gray-700 dark:text-gray-300" />
            </button>
            {SidebarContent}
          </div>
          <div
            className="flex-1 bg-black bg-opacity-30 dark:bg-black dark:bg-opacity-50"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex md:static top-0 left-0 h-screen z-30 transition-all duration-200">
        <div className="h-full w-64 flex">{SidebarContent}</div>
      </div>
    </>
  );
};
