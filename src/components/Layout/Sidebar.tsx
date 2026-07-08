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
  X as CloseIcon,
  Layers,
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
import { UserAvatar } from "../Common/UserAvatar";
import { getAvatarUrl } from "../../services/appwrite";
import { useTour } from "../../contexts/TourContext";

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = true, onClose }) => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isDark = useTheme();
  const location = useLocation();
  const { tourEnabled, setTourEnabled } = useTour();
  const [hasDeptMembership, setHasDeptMembership] = useState<boolean>(false);
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin,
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
    tourId?: string;
  };

  // FEAT-9: Role-based navigation — gate items by role
  const navigation: NavItem[] = [
    {
      id: "/dashboard",
      name: t("Dashboard"),
      icon: LayoutDashboard,
      tourId: "nav-dashboard",
    },
    {
      id: "/meetings",
      name: t("Meetings"),
      icon: Calendar,
      tourId: "nav-meetings",
    },
    { id: "/tasks", name: t("Tasks"), icon: CheckSquare, tourId: "nav-tasks" },
    {
      id: "/reports",
      name: t("Reports"),
      icon: FileText,
      tourId: "nav-reports",
    },
    // Departments: show to super admins and any member of at least one dept
    ...(isSuperAdmin || hasDeptMembership
      ? [{ id: "/departments", name: t("Departments"), icon: Building2 }]
      : []),
    // Users: super admin only
    ...(isSuperAdmin ? [{ id: "/users", name: t("Users"), icon: Users }] : []),
    // Groups: show to super admins and dept members (editors+ can manage groups)
    ...(isSuperAdmin || hasDeptMembership
      ? [{ id: "/groups", name: t("Groups"), icon: Layers }]
      : []),
    {
      id: "/notifications",
      name: t("Notifications"),
      icon: Bell,
      tourId: "nav-notifications",
    },
    { id: "/settings", name: t("Settings"), icon: Settings },
  ];

  // Sidebar content as a component for reuse
  const SidebarContent = (
    <div className="#F0EEE6 dark:bg-gray-800 shadow-lg h-screen overflow-hidden flex flex-col w-full">
      <div className="p-1 border-b border-gray-200 dark:border-gray-700 flex flex-col items-center shrink-0">
        <img
          src={isOpen ? (isDark ? zamzamFullWhite : zamzamFull) : zamzamIcon}
          alt="Zamzam Logo"
          className={`object-contain transition-all duration-300 ${isOpen ? "w-full h-10" : "w-8 h-8 mt-2 mb-2"}`}
        />
        <div
          className={`w-full transition-all duration-300 overflow-hidden flex flex-col items-start ${isOpen ? "max-h-20 opacity-100 mt-1" : "max-h-0 opacity-0 m-0"}`}
        >
          <h1 className="font-semibold text-gray-900 dark:text-white pl-2 whitespace-nowrap">
            {t("Task Tracker")}
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300 pl-2 whitespace-nowrap">
            {t("Meeting Management")}
          </p>
        </div>
      </div>

      <nav
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-4 space-y-2 custom-scrollbar"
        data-tour="sidebar-nav"
      >
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActiveResult: boolean = isActive(location.pathname, item.id);
          return (
            <Link
              key={item.id}
              to={item.id}
              {...(item.tourId ? { "data-tour": item.tourId } : {})}
              onClick={() => {
                if (window.innerWidth < 768 && onClose) onClose();
              }}
              className={`w-full flex items-center px-3 py-2 text-left transition-all duration-200 ${isOpen ? "rounded-[4px]" : "justify-center"} ${
                isActiveResult
                  ? "#F0EEE6 dark:bg-slate-700/50 text-[var(--color-primary)] font-bold shadow-sm"
                  : "text-slate-900 dark:text-slate-400 hover:#F0EEE6 dark:hover:bg-slate-800/50 hover:text-black dark:hover:text-slate-300"
              }`}
            >
              <Icon
                className={`h-[20px] w-[20px] shrink-0 ${isActiveResult ? "text-[var(--color-primary)]" : "text-slate-700 dark:text-slate-500"}`}
              />
              <span
                className={`text-[16px] font-semibold whitespace-nowrap overflow-hidden transition-all duration-300 ${isOpen ? "ml-3 max-w-[200px] opacity-100" : "max-w-0 opacity-0 ml-0"}`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>
      {/* User dropdown using reactjs-popup */}
      <div className="shrink-0 border-t border-gray-200 dark:border-gray-700">
        <Popup
          trigger={
            <div
              data-tour="user-menu-trigger"
              className={`flex items-center ${isOpen ? "space-x-3" : "justify-center"} cursor-pointer hover:#F0EEE6 dark:hover:bg-slate-800 p-1 rounded transition-colors`}
            >
              <UserAvatar
                name={user?.name}
                avatar={user?.avatar ? getAvatarUrl(user.avatar) : undefined}
                size={isOpen ? "md" : "sm"}
              />
              <div
                className={`flex-1 min-w-0 transition-all duration-300 overflow-hidden ${isOpen ? "max-w-[200px] opacity-100" : "max-w-0 opacity-0 m-0"}`}
              >
                <p className="text-[13px] font-bold text-slate-900 dark:text-white truncate leading-tight">
                  {user?.name}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">
                  {isSuperAdmin ? t("Admin") : t("User")}
                </p>
              </div>
            </div>
          }
          position="right bottom"
          on="click"
          closeOnDocumentClick
          arrow={false}
          contentStyle={{
            padding: 0,
            borderRadius: 8,
            minWidth: 192,
            backgroundColor: "var(--popup-bg, #F0EEE6)",
            border: "1px solid var(--popup-border, #e5e7eb)",
          }}
        >
          <div className="w-52 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-lg shadow-lg py-2 z-10 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center px-4 py-2">
              <div className="mr-3">
                <UserAvatar
                  name={user?.name}
                  avatar={user?.avatar ? getAvatarUrl(user.avatar) : undefined}
                  size="sm"
                />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  {user?.email}
                </p>
              </div>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            <button
              onClick={() => navigate("/profile")}
              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-[#F0EEE6] dark:hover:bg-gray-700 transition-colors"
            >
              <span className="text-sm">{t("Edit Profile")}</span>
            </button>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            {/* Walkthrough Toggle */}
            <div className="flex items-center justify-between px-4 py-2 hover:bg-[#F0EEE6] dark:hover:bg-gray-700 transition-colors">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {t("Show Walkthrough")}
              </span>
              <button
                role="switch"
                aria-checked={tourEnabled}
                onClick={() => setTourEnabled(!tourEnabled)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  tourEnabled
                    ? "bg-[var(--color-primary,#0d9488)]"
                    : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    tourEnabled ? "translate-x-[18px]" : "translate-x-[2px]"
                  }`}
                />
              </button>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 my-1"></div>
            <button
              onClick={logout}
              className="w-full flex items-center space-x-3 px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-[#F0EEE6] dark:hover:bg-gray-700 transition-colors"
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
      {/* Mobile sidebar toggle button - REMOVED, now in Header */}

      {/* Mobile sidebar drawer */}
      <div
        className={`fixed inset-0 z-50 flex transition-opacity duration-300 md:hidden ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`w-64 h-screen bg-[#F0EEE6] dark:bg-gray-900 shadow-lg relative transform transition-transform duration-300 ease-in-out ${
            isOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            className="absolute top-4 right-4 z-50 bg-gray-100 dark:bg-gray-700 rounded-full p-1 hover:bg-gray-200"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <CloseIcon className="h-6 w-6 text-gray-700 dark:text-gray-300" />
          </button>
          {SidebarContent}
        </div>
        <div
          className="flex-1 bg-black bg-opacity-30 dark:bg-black dark:bg-opacity-50"
          onClick={onClose}
        />
      </div>

      {/* Desktop sidebar */}
      <div
        className={`hidden md:flex md:static top-0 left-0 h-screen z-30 transition-all duration-300 ease-in-out border-r border-gray-200 dark:border-gray-700 w-full`}
      >
        <div className="h-full w-full flex">{SidebarContent}</div>
      </div>
    </>
  );
};
