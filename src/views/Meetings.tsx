import { useState, useEffect } from "react";
import { Plus, Search, Filter, ChevronRight } from "lucide-react";
import { MeetingCard } from "../components/Meetings/MeetingCard";
import { Meeting, ActionItem, Group } from "../types";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-hot-toast";
import {
  AdminMeetingForm,
  AdminMeetingFormInput,
} from "../components/Meetings/AdminMeetingForm";
import AppLoader from "../components/Common/Loader";
import { useNavigate } from "react-router-dom";
import { authFetch } from "../services/api";
import { useTranslation } from "react-i18next";
import { ViewToggle } from "../components/Common/ViewToggle";
import { getMeetingStatusColor } from "../utils/extensionFuns";

type DepartmentLite = { id: string; name: string };

const ALL_DEPTS = "__ALL__";

export const Meetings: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  // users state removed — AdminMeetingForm loads department users itself
  const [groups, setGroups] = useState<Group[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentLite[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    string | null
  >(null);
  const [myRole, setMyRole] = useState<
    "owner" | "admin" | "editor" | "viewer" | "none"
  >("none");
  const [hasOwnerRoleAnywhere, setHasOwnerRoleAnywhere] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  // backendBaseUrl not required when using authFetch

  // Load departments first
  useEffect(() => {
    // console.log("Fetching accessible departments...");
    authFetch("/api/departments/accessible")
      .then(async (res) => {
        if (!res.ok) {
          // console.error(
          //   "Failed to fetch accessible departments:",
          //   res.status,
          //   errorText
          // );
          return [];
        }
        return res.json();
      })
      .then((data: DepartmentLite[]) => {
        const items = Array.isArray(data) ? data : [];
        const withAll = [
          { id: ALL_DEPTS, name: t("All") as string },
          ...items.map((d) => ({ id: d.id, name: d.name })),
        ];
        setDepartments(withAll);
        // Default select first department if available
        if (withAll.length > 0) setSelectedDepartmentId(withAll[0].id);
      })
      .catch(() => {
        // console.error("Error fetching accessible departments:", error);
        setDepartments([]);
      });
  }, [t]);

  // Persisted view preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem("mt_view_meetings");
      if (saved === "grid" || saved === "list") {
        setView(saved);
      } else {
        setView("grid");
      }
    } catch {
      // ignore read errors
    }
  }, []);

  const handleChangeView = (next: "grid" | "list") => {
    setView(next);
    try {
      localStorage.setItem("mt_view_meetings", next);
    } catch {
      // ignore write errors
    }
  };

  // Check if user has owner role in any department
  useEffect(() => {
    if (isSuperAdmin) {
      setHasOwnerRoleAnywhere(true);
      return;
    }

    authFetch("/api/departments/me/memberships")
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data: unknown) => {
        const hasRole =
          Array.isArray(data) &&
          data.some(
            (m: unknown) =>
              typeof m === "object" &&
              m !== null &&
              "role" in m &&
              m.role === "owner"
          );
        setHasOwnerRoleAnywhere(hasRole);
      })
      .catch(() => setHasOwnerRoleAnywhere(false));
  }, [isSuperAdmin]);

  // Fetch my effective role for selected department (skip when All)
  useEffect(() => {
    if (!selectedDepartmentId || selectedDepartmentId === ALL_DEPTS) {
      setMyRole("none");
      return;
    }
    authFetch(`/api/departments/${selectedDepartmentId}/my-role`)
      .then(async (res) => (res.ok ? res.json() : { role: "none" }))
      .then(
        (data: { role?: "owner" | "admin" | "editor" | "viewer" | "none" }) =>
          setMyRole(data.role || "none")
      )
      .catch(() => setMyRole("none"));
  }, [selectedDepartmentId]);

  // Fetch meetings for selected department (or all)
  useEffect(() => {
    if (!selectedDepartmentId) return;
    setLoading(true);
    const url =
      selectedDepartmentId === ALL_DEPTS
        ? "/api/meetings"
        : `/api/meetings?departmentId=${encodeURIComponent(
            selectedDepartmentId
          )}`;
    authFetch(url)
      .then(async (res) => {
        if (!res.ok) {
          // console.error("Failed to fetch meetings:", res.status, text);
          toast.error("Failed to load meetings");
          return [] as Meeting[];
        }
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      })
      .then((data: Meeting[]) => {
        setMeetings(data);
      })
      .finally(() => setLoading(false));
  }, [selectedDepartmentId]);

  // Fetch users, groups, action items
  useEffect(() => {
    // users list not required here

    // Fetch groups for admin meeting creation
    authFetch("/api/groups")
      .then(async (res) => {
        if (!res.ok) return [] as Group[];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      })
      .then((data: Group[]) => setGroups(data));

    // Fetch action items to align stats with ActionItems page
    authFetch("/api/action-items")
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data: ActionItem[]) =>
        setActionItems(Array.isArray(data) ? data : [])
      )
      .catch(() => setActionItems([]));
  }, []);

  const handleSaveMeeting = async (data: AdminMeetingFormInput) => {
    setCreating(true);
    try {
      // Prefer the department chosen inside the admin form. If absent, fall back to the page-level
      // selectedDepartmentId only when it's a real department (not the ALL sentinel).
      const formDept = (data.departmentId as string | undefined) ?? undefined;
      const effectiveDept = formDept
        ? formDept
        : selectedDepartmentId && selectedDepartmentId !== ALL_DEPTS
        ? selectedDepartmentId
        : undefined;

      // console.log("[handleSaveMeeting] Form data:", data);
      // console.log("[handleSaveMeeting] Form department:", formDept);
      // console.log(
      //   "[handleSaveMeeting] Selected department:",
      //   selectedDepartmentId
      // );
      // console.log("[handleSaveMeeting] Effective department:", effectiveDept);

      if (!effectiveDept) {
        throw new Error("Please select a valid department for the meeting");
      }

      const payload = { ...data, departmentId: effectiveDept };
      // console.log("[handleSaveMeeting] Sending payload:", payload);

      const res = await authFetch("/api/meetings/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errorData = await res.json();
        // console.error("[handleSaveMeeting] Error response:", errorData);
        throw new Error(errorData.message || "Failed to create meeting");
      }
      const newMeeting = await res.json();
      setMeetings((prev) => [newMeeting, ...prev]);
      setShowAddForm(false);
      toast.success("Meeting created successfully!");
    } catch {
      // console.error("Error creating meeting", error);
      toast.error("Error creating meeting");
    } finally {
      setCreating(false);
    }
  };

  // Apply visibility: non-super-admin users only see meetings where they're an attendee OR creator OR department admin
  const visibleMeetings = isSuperAdmin
    ? meetings
    : meetings.filter(
        (m) =>
          (m.attendees || []).some((a) => a.id === user?.id) ||
          (m.alsoInAttendance || []).some((a) => a.id === user?.id) ||
          m.createdBy?.id === user?.id ||
          // Add department admin check if needed
          false // This would need additional logic to check department roles
      );

  // Get current user's assigned action items
  const currentUserActionItems = user
    ? actionItems.filter(
        (item) =>
          Array.isArray(item.assignees) &&
          item.assignees.some((a) => a.id === user.id)
      )
    : [];

  const filteredMeetings = visibleMeetings.filter((meeting) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (meeting.title || "").toLowerCase().includes(q) ||
      (meeting.reference || "").toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "all" || meeting.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) return <AppLoader />;

  if (showAddForm) {
    return (
      <AdminMeetingForm
        groups={groups}
        onSave={handleSaveMeeting}
        onCancel={() => setShowAddForm(false)}
        loading={creating}
        submitButtonText="Create Meeting"
      />
    );
  }

  return (
    <div className="space-y-6 bg-white dark:bg-gray-800">
      {/* Header Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
          <div className="relative flex-grow sm:flex-grow-0 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 dark:text-gray-300 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder={t("Search meetings...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
            />
          </div>
          <div className="relative flex-grow sm:flex-grow-0 min-w-[150px]">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 dark:text-gray-300 text-gray-400 h-4 w-4" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent appearance-none bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300"
            >
              <option value="all">{t("All Status")}</option>
              <option value="scheduled">{t("Scheduled")}</option>
              <option value="completed">{t("Completed")}</option>
              <option value="cancelled">{t("Cancelled")}</option>
            </select>
          </div>
          {/* Departments List + View toggle */}
          <div className="flex items-center gap-3 flex-wrap flex-grow sm:flex-grow-0">
            <div className="flex items-center gap-2 flex-grow sm:flex-grow-0">
              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium shrink-0">
                {t("Departments")}
              </p>
              <select
                value={selectedDepartmentId || ""}
                onChange={(e) => setSelectedDepartmentId(e.target.value)}
                className="block w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg shadow-sm bg-white focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300 min-w-[150px]"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <ViewToggle
              value={view}
              onChange={handleChangeView}
              gridLabel={t("Grid") as string}
              listLabel={t("List") as string}
            />
          </div>
        </div>
        {(isSuperAdmin ||
          myRole === "owner" ||
          (selectedDepartmentId === ALL_DEPTS && hasOwnerRoleAnywhere)) && (
          <button
            className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors dark:bg-teal-900 dark:text-white"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="h-4 w-4" />
            <span>{t("New Meeting")}</span>
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Meetings")}
          </p>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-300">
            {filteredMeetings.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Scheduled")}
          </p>
          <p className="text-2xl font-bold text-blue-600">
            {filteredMeetings.filter((m) => m.status === "scheduled").length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Completed")}
          </p>
          <p className="text-2xl font-bold text-green-600">
            {filteredMeetings.filter((m) => m.status === "completed").length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Cancelled")}
          </p>
          <p className="text-2xl font-bold text-red-600">
            {filteredMeetings.filter((m) => m.status === "cancelled").length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {t("Action Items")}
          </p>
          <p className="text-2xl font-bold text-teal-600">
            {isSuperAdmin
              ? filteredMeetings.reduce(
                  (acc, meeting) =>
                    acc +
                    ((meeting.actionItems && meeting.actionItems.length) || 0),
                  0
                )
              : currentUserActionItems.length}
          </p>
        </div>
      </div>

      {/* Meetings: Grid or List */}
      {view === "grid" ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredMeetings.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              onClick={() => navigate(`/meetings/${meeting.id}`)}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMeetings.map((meeting) => {
            const attendeeCount =
              (meeting.attendees?.length || 0) +
              (meeting.alsoInAttendance?.length || 0);
            const dateText = meeting.startTime
              ? new Date(meeting.startTime).toLocaleDateString()
              : "";
            const metaText = [meeting.reference, dateText]
              .filter(Boolean)
              .join(" • ");
            return (
              <div
                key={meeting.id}
                className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-3 hover:bg-gray-50 dark:hover:bg-gray-900 cursor-pointer flex items-center justify-between"
                onClick={() => navigate(`/meetings/${meeting.id}`)}
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate font-medium text-gray-900 dark:text-gray-200">
                    {meeting.title || t("Untitled")}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                    {metaText}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-sm text-gray-600 dark:text-gray-300">
                  <span
                    className={`px-2 py-0.5 rounded-full border border-gray-300 dark:border-gray-600 ${getMeetingStatusColor(
                      meeting.status
                    )}`}
                  >
                    {t(meeting.status || "status")}
                  </span>
                  <span className="text-sm text-gray-500 dark:text-gray-400">
                    {attendeeCount} {t("attendees")}
                  </span>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredMeetings.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4 dark:text-gray-300">
            <Search className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("No meetings found")}
          </h3>
          <p className="text-gray-600 dark:text-gray-300">
            {t("Try adjusting your search or filters.")}
          </p>
        </div>
      )}
    </div>
  );
};
