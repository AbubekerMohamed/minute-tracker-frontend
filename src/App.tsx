import React, { useEffect, useRef } from "react";
import { useAuth } from "./hooks/useAuth";
import { Sidebar } from "./components/Layout/Sidebar";
import { Header } from "./components/Layout/Header";
import { Dashboard } from "./views/Dashboard";
import { Meetings } from "./views/Meetings";
import { ActionItems } from "./views/ActionItems";
import { Reports } from "./views/Reports";
import { Users } from "./views/Users";
import { NotFound } from "./views/NotFound";
import { MeetingDetailsPage } from "./views/MeetingDetailsPage";
import MeetingEditPage from "./views/MeetingEditPage";
import AdminCreateMeeting from "./views/AdminCreateMeeting";
import { ActionItemDetails } from "./views/ActionItemDetails";
import ActionItemEditPage from "./views/ActionItemEditPage";
import UserEditPage from "./views/UserEditPage";
import UserDetailsPage from "./views/UserDetailsPage";
import UserOverview from "./views/UserOverview";
import UserAnalytics from "./views/UserAnalytics";
import { Settings } from "./views/Settings";
import DigestEmailsPage from "./views/DigestEmailsPage";
import { Notifications } from "./views/Notifications";
import GroupsList from "./views/GroupsList";
import GroupEdit from "./views/GroupEdit";
import {
  Routes,
  Route,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import AppLoader from "./components/Common/Loader";
import { useTranslation } from "react-i18next";
import Profile from "./views/Profile";
import DepartmentsPage from "./views/DepartmentsPage";
import DepartmentDetailsPage from "./views/DepartmentDetailsPage";
import DepartmentAnalytics from "./views/DepartmentAnalytics";
import DepartmentOverview from "./views/DepartmentOverview";
import GuidelinesViewer from "./views/GuidelinesViewer";
import AuditLogs from "./views/AuditLogs";
import ActivityDetail from "./views/ActivityDetail";
import { FontProvider } from "./contexts/FontContext";
import AppTour from "./components/Tour/AppTour";
import { OfflineBanner } from "./components/Common/OfflineBanner";

const AppContent: React.FC = () => {
  const { user, isAuthenticated, loading } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const navigatedToLoginRef = useRef(false);
  const [sidebarOpen, setSidebarOpen] = React.useState(() => {
    const saved = localStorage.getItem("sidebar_state");
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem("sidebar_state", JSON.stringify(sidebarOpen));
  }, [sidebarOpen]);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      if (location.pathname !== "/login" && !navigatedToLoginRef.current) {
        navigatedToLoginRef.current = true;
        navigate("/login", { replace: true });
      }
    }
    if (isAuthenticated) navigatedToLoginRef.current = false;
  }, [isAuthenticated, navigate, loading, location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768 && sidebarOpen) {
        setSidebarOpen(false);
      } else if (window.innerWidth >= 768 && !sidebarOpen) {
        // Optional: auto-open on desktop if it was closed by mobile transition
        // setSidebarOpen(true);
      }
    };
    handleResize(); // Initial check
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (loading || (!isAuthenticated && location.pathname !== "/login")) {
    // Show loader while redirecting to login to avoid NotFound flash
    return <AppLoader />;
  }

  // Page title based on route
  const getPageTitle = () => {
    const p = location.pathname || "";
    if (p === "/" || p === "/dashboard" || p.startsWith("/dashboard"))
      return t("Dashboard");
    if (p.startsWith("/meetings") && p.endsWith("/edit"))
      return t("Edit Meeting");
    if (p.startsWith("/meetings")) return t("Meetings");

    if (p.startsWith("/tasks")) return t("Tasks");
    if (p.startsWith("/reports")) return t("Reports");
    if (p.startsWith("/users")) return t("Users");
    if (p.startsWith("/notifications")) return t("Notifications");
    if (p.startsWith("/settings")) return t("Settings");
    if (p.startsWith("/groups")) return t("Groups");
    if (p.startsWith("/departments")) return "Departments";
    if (p.startsWith("/profile")) return t("Profile");
    if (p.startsWith("/guidelines")) return "Guidelines";
    if (p.startsWith("/activities")) return "Activity Log";
    if (p.startsWith("/digest-emails")) return "Digest Emails";
    return t("-");
  };

  return (
    <div className="h-screen flex bg-[var(--form-bg)] dark:bg-gray-800">
      <AppTour />
      <OfflineBanner />
      <div
        className={`flex-shrink-0 transition-all duration-300 ease-in-out ${
          sidebarOpen ? "md:w-52" : "md:w-16"
        }`}
      >
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title={getPageTitle()}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />
        <main className="flex-1 overflow-y-auto w-full">
          <Routes>
            <Route path="/meetings/:id" element={<MeetingDetailsPage />} />
            <Route path="/meetings/:id/edit" element={<MeetingEditPage />} />
            <Route path="/meetings/new" element={<AdminCreateMeeting />} />
            <Route path="/tasks/:id" element={<ActionItemDetails />} />
            <Route path="/tasks/:id/edit" element={<ActionItemEditPage />} />
            <Route path="/users/:id" element={<UserDetailsPage />} />
            <Route path="/users/:id/overview" element={<UserOverview />} />
            <Route path="/users/:id/analytics" element={<UserAnalytics />} />
            <Route path="/users/:id/edit" element={<UserEditPage />} />
            <Route
              path="/"
              element={
                isAuthenticated ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/tasks" element={<ActionItems />} />
            <Route path="/reports" element={<Reports />} />
            <Route
              path="/users"
              element={
                (user as unknown as { isSuperAdmin?: boolean })
                  ?.isSuperAdmin ? (
                  <Users />
                ) : (
                  <NotFound />
                )
              }
            />
            <Route path="/groups" element={<GroupsList />} />
            <Route path="/groups/create" element={<GroupEdit />} />
            <Route path="/groups/:id/edit" element={<GroupEdit />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/departments" element={<DepartmentsPage />} />
            <Route path="/departments/:id" element={<DepartmentsPage />} />
            <Route
              path="/departments/:id/details"
              element={<DepartmentDetailsPage />}
            />
            <Route
              path="/departments/:id/analytics"
              element={<DepartmentAnalytics />}
            />
            <Route
              path="/departments/:id/overview"
              element={<DepartmentOverview />}
            />
            <Route path="/settings" element={<Settings />} />
            <Route path="/digest-emails" element={<DigestEmailsPage />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/guidelines" element={<GuidelinesViewer />} />
            <Route path="/activities" element={<AuditLogs />} />
            <Route path="/activities/:id" element={<ActivityDetail />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <FontProvider>
      <AppContent />
    </FontProvider>
  );
}

export default App;
