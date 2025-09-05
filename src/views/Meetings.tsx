import { useState, useEffect } from "react";
import { Plus, Search, Filter } from "lucide-react";
import { MeetingCard } from "../components/Meetings/MeetingCard";
import { Meeting, User, ActionItem } from "../types";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-hot-toast";
import { MeetingForm } from "../components/Meetings/MeetingForm";
import { MeetingFormInput } from "../components/Meetings/MeetingFormBase";
import AppLoader from "../components/Common/Loader";
import { useNavigate } from "react-router-dom";
import { authFetch } from "../services/api";

export const Meetings: React.FC = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  // backendBaseUrl not required when using authFetch

  useEffect(() => {
    authFetch("/api/meetings")
      .then(async (res) => {
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          console.error("Failed to fetch meetings:", res.status, text);
          toast.error("Failed to load meetings");
          return [] as Meeting[];
        }
        const data = await res.json();
        // Debug: log the number of meetings returned by the backend
        console.debug(
          "/api/meetings response length:",
          Array.isArray(data) ? data.length : "not-array"
        );
        return Array.isArray(data) ? data : [];
      })
      .then((data: Meeting[]) => {
        setMeetings(data);
        // Debug: log after state set (will show in console when React updates)
        console.debug("setMeetings called with:", data.length);
      })
      .finally(() => setLoading(false));
    // Fetch users for attendees/assignees
    authFetch("/api/users")
      .then(async (res) => {
        if (!res.ok) return [] as User[];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      })
      .then((data: User[]) => setUsers(data));

    // Fetch action items to align stats with ActionItems page
    authFetch("/api/action-items")
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data: ActionItem[]) =>
        setActionItems(Array.isArray(data) ? data : [])
      )
      .catch(() => setActionItems([]));
  }, []);

  // Filter users for attendee/assignee selection
  const userOptions = users.filter((u) => u.id !== user?.id);

  const handleSaveMeeting = async (data: MeetingFormInput) => {
    setCreating(true);
    try {
      const payload = {
        ...data,
        createdById: user?.id,
        actionItems: (data.actionItems || []).map((item) => {
          const progress = item.progress ?? 0;
          return {
            id: item.id,
            description: item.description,
            priority: item.priority,
            status:
              progress === 100
                ? "completed"
                : progress > 0
                ? "in-progress"
                : "not-started",
            progress,
            remarks: item.remarks || "",
            actionTaken: item.actionTaken || "",
            deadline:
              item.deadline instanceof Date
                ? item.deadline.toISOString()
                : item.deadline,
            assigneeIds: Array.isArray(item.assigneeIds)
              ? item.assigneeIds
              : [],
          };
        }),
        date:
          data.date instanceof Date
            ? data.date.toISOString()
            : String(data.date),
      };
      // Keep groupIds as an array on the payload so the backend can handle relation writes
      const formGroupIds = (data as MeetingFormInput & { groupIds?: string[] })
        .groupIds;
      if (Array.isArray(formGroupIds) && formGroupIds.length > 0) {
        (payload as unknown as Record<string, unknown>).groupIds = formGroupIds;
      }
      const res = await authFetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to create meeting");
      const newMeeting = await res.json();
      if (!Array.isArray(newMeeting.actionItems)) newMeeting.actionItems = [];
      setMeetings((prev) => [newMeeting, ...prev]);
      setShowAddForm(false);
      toast.success("Meeting created successfully!");
    } catch (error) {
      console.error("Error creating meeting", error);
      toast.error("Error creating meeting");
    } finally {
      setCreating(false);
    }
  };

  // Apply role-based visibility: non-admin users only see meetings where they're an attendee
  const visibleMeetings =
    user?.role === "admin"
      ? meetings
      : meetings.filter((m) =>
          (m.attendees || []).some((a) => a.id === user?.id)
        );

  // Get current user's assigned action items from the global list (matches ActionItems page logic)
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
      <MeetingForm
        users={userOptions}
        onSave={handleSaveMeeting}
        onCancel={() => setShowAddForm(false)}
        loading={creating}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search meetings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Status</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>
        {user?.role === "admin" && (
          <button
            className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="h-4 w-4" />
            <span>New Meeting</span>
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">
            {user?.role === "admin" ? "Total Meetings" : "My Meetings"}
          </p>
          <p className="text-2xl font-bold text-gray-900">
            {filteredMeetings.length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">
            {user?.role === "admin" ? "Scheduled" : "Scheduled"}
          </p>
          <p className="text-2xl font-bold text-blue-600">
            {filteredMeetings.filter((m) => m.status === "scheduled").length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">
            {user?.role === "admin" ? "Completed" : "Completed"}
          </p>
          <p className="text-2xl font-bold text-green-600">
            {filteredMeetings.filter((m) => m.status === "completed").length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">
            {user?.role === "admin" ? "Cancelled" : "Cancelled"}
          </p>
          <p className="text-2xl font-bold text-red-600">
            {filteredMeetings.filter((m) => m.status === "cancelled").length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <p className="text-sm text-gray-600">
            {user?.role === "admin" ? "Action Items" : "My Action Items"}
          </p>
          <p className="text-2xl font-bold text-teal-600">
            {user?.role === "admin"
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

      {/* Meetings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredMeetings.map((meeting) => (
          <MeetingCard
            key={meeting.id}
            meeting={meeting}
            onClick={() => navigate(`/meetings/${meeting.id}`)}
          />
        ))}
      </div>

      {filteredMeetings.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Search className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No meetings found
          </h3>
          <p className="text-gray-600">Try adjusting your search or filters.</p>
        </div>
      )}
    </div>
  );
};
