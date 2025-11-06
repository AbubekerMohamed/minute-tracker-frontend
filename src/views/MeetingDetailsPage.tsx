import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AppLoader from "../components/Common/Loader";
import { toast } from "react-hot-toast";
import {
  Trash2,
  ChevronDown,
  ChevronUp,
  Info,
  User as UserIcon,
  FileText,
  CheckSquare,
  PenTool,
  Download,
  Edit,
  Building2,
} from "lucide-react";
import ReactQuill from "react-quill";
import { Chip } from "../components/Common/Chip";
import { User, Meeting } from "../types";

import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import {
  getDocumentFileDownloadUrl,
  getDocumentFilesMetadata,
  getDocumentFileViewUrl,
} from "../services/appwrite";
import { filterAssignableUsers } from "../utils/userFilter";

export const MeetingDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [myRole, setMyRole] = useState<
    "owner" | "admin" | "editor" | "viewer" | "none"
  >("none");
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [fileNameById, setFileNameById] = useState<Record<string, string>>({});
  // which agendas are expanded in the details view
  const [expandedAgendaIds, setExpandedAgendaIds] = useState<
    Record<string, boolean>
  >({});
  // per-agenda per-section expanded state (comments/discussion/responses/resolution)
  const [expandedSections, setExpandedSections] = useState<
    Record<string, Record<string, boolean>>
  >({});

  const toggleAgenda = (id: string) =>
    setExpandedAgendaIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleSection = (agendaId: string, section: string) =>
    setExpandedSections((prev) => ({
      ...prev,
      [agendaId]: {
        ...(prev[agendaId] || {}),
        [section]: !prev[agendaId]?.[section],
      },
    }));

  const isSectionExpanded = (agendaId: string, section: string) =>
    !!expandedSections[agendaId]?.[section];

  // generic expanded panel state for documents/action-items
  const [expandedPanels, setExpandedPanels] = useState<Record<string, boolean>>(
    {}
  );
  const togglePanel = (key: string) =>
    setExpandedPanels((prev) => ({ ...prev, [key]: !prev[key] }));
  // single expand/collapse for the documents section in the details view
  const [documentsExpanded, setDocumentsExpanded] = useState(false);
  const toggleDocuments = () => setDocumentsExpanded((p) => !p);

  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);
  const [localStatus, setLocalStatus] = useState(meeting?.status);

  useEffect(() => {
    if (!id) return;
    authFetch(`/api/meetings/${id}`)
      .then(async (res) => {
        if (!res.ok) {
          setMeeting(null);
          return null;
        }
        return res.json();
      })
      .then((data) => setMeeting(data))
      .finally(() => setLoading(false));
    authFetch(`/api/users`)
      .then(async (res) => (res.ok ? res.json() : []))
      .then((data) => setUsers(filterAssignableUsers(data as User[])))
      .catch(() => {});
  }, [id]);

  useEffect(() => {
    setLocalStatus(meeting?.status);
  }, [meeting?.status]);

  // Prefetch filenames for document attachments to display original names
  useEffect(() => {
    (async () => {
      try {
        const ids = new Set<string>();
        (meeting?.documents || []).forEach((d) =>
          (d.attachments || []).forEach((fid) => ids.add(fid))
        );
        const toFetch = Array.from(ids).filter((id) => !fileNameById[id]);
        if (toFetch.length === 0) return;
        const metas = await getDocumentFilesMetadata(toFetch);
        const map: Record<string, string> = {};
        metas.forEach((m) => (map[m.id] = m.name));
        setFileNameById((prev) => ({ ...prev, ...map }));
      } catch {
        // ignore
      }
    })();
  }, [meeting, fileNameById]);

  // fetch current user's effective role for meeting's department
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        if (!meeting || !meeting.department || !meeting.department.id) return;
        const res = await authFetch(
          `/api/departments/${encodeURIComponent(
            meeting.department.id
          )}/my-role`
        );
        if (ignore) return;
        if (!res.ok) {
          setMyRole("none");
          return;
        }
        const data = await res.json();
        setMyRole(data.role || "none");
      } catch {
        if (!ignore) setMyRole("none");
      }
    })();
    return () => {
      ignore = true;
    };
  }, [meeting]);

  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm("Are you sure you want to delete this meeting?"))
      return;
    setLoading(true);
    try {
      const res = await authFetch(`/api/meetings/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error("Delete failed");
      }
      toast.success("Meeting deleted");
      navigate(-1);
    } catch {
      toast.error("Failed to delete meeting");
    } finally {
      setLoading(false);
    }
  };

  // Preview and download meeting as DOCX (admins only)
  const handlePreviewDownloadDocx = async () => {
    if (!meeting?.id) return;
    setDownloading(true);
    try {
      const res = await authFetch(
        `/api/meetings-reports/${meeting.id}/download`
      );
      if (!res.ok) {
        throw new Error("Download failed");
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `meeting-${meeting.reference || meeting.id}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Download started");
    } catch {
      toast.error("Failed to download document");
    } finally {
      setDownloading(false);
    }
  };

  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  const groupUsers: User[] = React.useMemo(() => {
    const collected: User[] = [];
    for (const g of meeting?.groups || []) {
      const obj = g as unknown as { [key: string]: unknown };
      const usersUnknown = obj["users"];
      if (Array.isArray(usersUnknown)) {
        collected.push(...(usersUnknown as User[]));
      }
    }
    return collected;
  }, [meeting]);
  if (loading) return <AppLoader />;
  if (!meeting) return <div className="p-8">Not found</div>;
  // If current user is an editor for the meeting's department, only show their assigned action items
  const restrictActionItemsToAssigned = !isSuperAdmin && myRole === "editor";
  const visibleActionItems = (meeting.actionItems || []).filter((ai) => {
    if (!restrictActionItemsToAssigned) return true;
    // ai.assignees is expected to be array of { id }
    return (
      Array.isArray(ai.assignees) && ai.assignees.some((a) => a.id === user?.id)
    );
  });

  return (
    <div className="px-8 mx-auto max-w-7xl w-full">
      <button
        onClick={() => navigate(-1)}
        className="text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300"
      >
        &larr; Back
      </button>
      {/* --- Insert status editing UI ABOVE the main meeting card --- */}
      {/* Show only if user can edit */}
      <div className="max-w-7xl mx-auto px-8 pt-5">
        {(isSuperAdmin || myRole === "owner" || myRole === "admin") && (
          <div className="mb-4 flex items-center gap-3">
            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Meeting Status:
            </div>
            {!editingStatus ? (
              <button
                type="button"
                className={`inline-block px-3 py-1 rounded-full font-semibold text-xs capitalize focus:outline-none
              ${
                localStatus === "completed"
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : localStatus === "cancelled"
                  ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                  : localStatus === "in-progress"
                  ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                  : "bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
              }
            `}
                onClick={() => setEditingStatus(true)}
                title="Click to change status"
              >
                {localStatus || "-"}
              </button>
            ) : (
              <>
                <select
                  value={localStatus}
                  onChange={(e) =>
                    setLocalStatus(
                      e.target.value as
                        | "scheduled"
                        | "in-progress"
                        | "completed"
                        | "cancelled"
                    )
                  }
                  className="px-2 py-1 border rounded mr-2"
                  disabled={updatingStatus}
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button
                  onClick={async () => {
                    setUpdatingStatus(true);
                    try {
                      const res = await authFetch(
                        `/api/meetings/${meeting.id}`,
                        {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: localStatus }),
                        }
                      );
                      if (!res.ok) throw new Error("Failed to update status");
                      toast.success("Status updated");
                      setEditingStatus(false);
                      // Re-fetch meeting info (reuse effect or forcibly update)
                      setMeeting({
                        ...meeting,
                        status: localStatus as
                          | "scheduled"
                          | "in-progress"
                          | "completed"
                          | "cancelled",
                      });
                    } catch {
                      toast.error("Failed to update status");
                    } finally {
                      setUpdatingStatus(false);
                      window.location.reload();
                    }
                  }}
                  className="px-3 py-1 bg-teal-600 text-white rounded mr-2 disabled:bg-gray-300"
                  disabled={updatingStatus}
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setEditingStatus(false);
                    setLocalStatus(meeting?.status);
                  }}
                  className="px-3 py-1 bg-gray-200 text-gray-800 rounded disabled:bg-gray-100"
                  disabled={updatingStatus}
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}
      </div>
      <>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 overflow-hidden">
          <div className="flex items-center gap-4 p-2 mb-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
            <div className="flex items-center gap-3 flex-1">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  Meeting from Department
                </div>
                <h3 className="text-xl font-bold text-gray-600 dark:text-gray-400">
                  {meeting.department?.name}
                </h3>
              </div>
            </div>
          </div>
          <div className="flex flex-col justify-between items-start">
            <div></div>
            <div className=" font-semibold text-gray-500 dark:text-gray-300">
              Title
            </div>
            <h3 className="text-2xl font-bold text-gray-800 dark:text-gray-50">
              {meeting.title}
            </h3>

            <div className="flex items-center gap-6 mt-1 flex-wrap">
              <div className="mt-2">
                <div className="text-sm font-medium text-gray-500 dark:text-gray-300">
                  Reference
                </div>
                <Chip color="gray">{meeting.reference}</Chip>
              </div>
              <div className="mt-2">
                <div className="text-sm font-medium text-gray-500 dark:text-gray-300">
                  Status
                </div>
                <Chip
                  color={
                    meeting.status === "completed"
                      ? "green"
                      : meeting.status === "cancelled"
                      ? "red"
                      : "blue"
                  }
                >
                  {meeting.status}
                </Chip>
              </div>
              {meeting.venue && (
                <div className="mt-2">
                  <div className="text-sm font-medium text-gray-500 dark:text-gray-300">
                    Venue
                  </div>
                  <div className="text-gray-500 mt-1 dark:text-gray-300">
                    {meeting.venue}
                  </div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-300">
                  Start
                </div>
                <div className="text-gray-500 mt-1 dark:text-gray-300">
                  {meeting.startTime
                    ? new Date(meeting.startTime).toLocaleString()
                    : "-"}
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 dark:text-gray-300">
                  End
                </div>
                <div className="text-gray-500 mt-1 dark:text-gray-300">
                  {meeting.endTime
                    ? new Date(meeting.endTime).toLocaleString()
                    : "-"}
                </div>
              </div>
            </div>
            <div className="mt-4 text-wrap line-clamp-5 text-ellipsis overflow-hidden">
              <div className=" font-semibold text-gray-500">Summary</div>
              <p className="text-gray-700 text-wrap mt-1 dark:text-gray-300 line-clamp-5 text-ellipsis overflow-hidden break-words">
                {meeting.summary}
              </p>
            </div>

            {/* Attendees */}
            {
              <div className="mt-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-5 shadow-md border border-gray-200">
                  <div className="flex items-center mb-3 justify-between">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-teal-600 rounded-lg flex items-center justify-center mr-3">
                        <UserIcon className="w-4 h-4 text-white" />
                      </div>
                      <div className="font-semibold text-gray-800 dark:text-gray-300">
                        Attendees
                      </div>
                      <span className="ml-2 px-2 py-1 bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 text-xs font-medium rounded-full">
                        {(() => {
                          const groupUserIds = new Set<string>(
                            groupUsers.map((u) => u.id)
                          );
                          const selectedIds = new Set<string>([
                            ...((meeting.attendees || []).map((u) => u.id) ||
                              []),
                            ...((meeting.alsoInAttendance || []).map(
                              (u) => u.id
                            ) || []),
                            ...Array.from(groupUserIds),
                          ]);
                          return selectedIds.size;
                        })()}
                      </span>
                    </div>
                  </div>
                  {/* Groups Section */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-2 shadow-md border border-gray-200 mb-2">
                    <div className="flex items-center mb-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-teal-600 rounded-lg flex items-center justify-center mr-3">
                        <UserIcon className="w-4 h-4 text-white" />
                      </div>
                      <h3 className=" font-semibold text-gray-800 dark:text-gray-300">
                        Groups
                      </h3>
                      <span className="ml-2 px-2 py-1 bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 text-xs font-medium rounded-full">
                        {meeting.groups?.length || 0}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {meeting.groups && meeting.groups.length ? (
                        meeting.groups.map((g) => (
                          <div
                            key={g.id}
                            className="flex items-center px-3 py-2 bg-gradient-to-r from-teal-50 to-teal-100 border border-teal-200 dark:bg-gray-700 dark:from-teal-900 dark:to-teal-900 dark:border-teal-200 rounded-full shadow-sm hover:shadow-md transition-shadow duration-200"
                          >
                            <div className="w-2 h-2 bg-teal-500 rounded-full mr-2"></div>
                            <span className="text-sm font-medium text-teal-800 dark:text-teal-200">
                              {g.name}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="flex items-center justify-center py-3">
                          <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center mr-2">
                            <Info className="w-3 h-3 text-gray-500" />
                          </div>
                          <span className="text-gray-500 text-sm dark:text-gray-300">
                            No groups assigned
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Attendees Section (includes attendees, alsoInAttendance, and group users) */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl p-2 shadow-md border border-gray-200">
                    <div className="flex items-center mb-4">
                      <div className="w-8 h-8 bg-gradient-to-r from-indigo-400 to-indigo-600 rounded-lg flex items-center justify-center mr-3">
                        <UserIcon className="w-4 h-4 text-white" />
                      </div>
                      <h3 className=" font-semibold text-gray-800 dark:text-gray-300">
                        Attendees
                      </h3>
                      <span className="ml-2 px-2 py-1 bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200 text-xs font-medium rounded-full">
                        {(() => {
                          const groupUserIds = new Set<string>(
                            groupUsers.map((u) => u.id)
                          );
                          const selectedIds = new Set<string>([
                            ...((meeting.attendees || []).map((u) => u.id) ||
                              []),
                            ...((meeting.alsoInAttendance || []).map(
                              (u) => u.id
                            ) || []),
                            ...Array.from(groupUserIds),
                          ]);
                          return selectedIds.size;
                        })()}
                      </span>
                    </div>

                    {(() => {
                      const userMap = new Map<string, User>();
                      (meeting.attendees || []).forEach((u) =>
                        userMap.set(u.id, u)
                      );
                      (meeting.alsoInAttendance || []).forEach((u) =>
                        userMap.set(u.id, u)
                      );
                      groupUsers.forEach((u) => userMap.set(u.id, u));
                      const combinedIds = Array.from(userMap.keys());

                      if (combinedIds.length === 0) {
                        return (
                          <div className="flex items-center justify-center py-3">
                            <div className="w-6 h-6 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mr-2">
                              <Info className="w-3 h-3 text-gray-500" />
                            </div>
                            <span className="text-gray-500 text-sm dark:text-gray-300">
                              No attendees yet
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {combinedIds.map((uid) => {
                            const u = userMap.get(uid);
                            return (
                              <div
                                key={uid}
                                className={`flex items-center justify-between border bg-gray-50 border-gray-200 dark:bg-gray-800 rounded-lg px-3 py-2`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <img
                                    key={u?.id}
                                    className="h-8 w-8 rounded-full border-2 bg-gray-50 dark:bg-gray-800 border-white dark:border-gray-600"
                                    src={
                                      "https://ui-avatars.com/api/?name=" +
                                      u?.name
                                    }
                                    alt={u?.name}
                                    title={u?.name}
                                  />
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium truncate text-black dark:text-gray-50">
                                      {u?.name || uid}
                                    </div>
                                    {u?.email && (
                                      <div className="text-xs text-gray-500 truncate dark:text-gray-300">
                                        {u.email}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            }

            {/* Attendance (in-progress/completed) */}
            {(meeting.status === "in-progress" ||
              meeting.status === "completed") && (
              <div className="mt-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg p-5 shadow-md border border-gray-200">
                  <div className="flex items-center mb-3 justify-between">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gradient-to-r from-green-400 to-emerald-600 rounded-lg flex items-center justify-center mr-3">
                        <UserIcon className="w-4 h-4 text-white" />
                      </div>
                      <div className="font-semibold text-gray-800 dark:text-gray-300">
                        Attendance
                      </div>
                      <span className="ml-2 px-2 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-xs font-medium rounded-full">
                        {(() => {
                          const groupUserIds = new Set<string>(
                            groupUsers.map((u) => u.id)
                          );
                          const selectedIds = new Set<string>([
                            ...((meeting.attendees || []).map((u) => u.id) ||
                              []),
                            ...((meeting.alsoInAttendance || []).map(
                              (u) => u.id
                            ) || []),
                            ...Array.from(groupUserIds),
                          ]);
                          return selectedIds.size;
                        })()}
                      </span>
                    </div>
                  </div>
                  <AttendanceList meetingId={meeting.id} meeting={meeting} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Agendas */}
        <div className="mt-6 border p-2 border-gray-200">
          <div className="flex items-center mb-4">
            <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-teal-600 dark:bg-gray-700 dark:from-teal-900 dark:to-teal-900 rounded-lg flex items-center justify-center mr-3">
              <PenTool className="w-4 h-4 text-white" />
            </div>
            <h3 className=" font-semibold text-gray-800 dark:text-gray-300">
              Agendas
            </h3>
            <span className="ml-2 px-2 py-1 bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200 text-xs font-medium rounded-full">
              {meeting.agendas?.length || 0}
            </span>
          </div>
          <div className="space-y-3 mt-2">
            {meeting.agendas && meeting.agendas.length ? (
              meeting.agendas.map((ag, aIdx) => {
                const aid = ag.id || String(aIdx);
                const expanded = !!expandedAgendaIds[aid];
                return (
                  <div
                    key={aid}
                    className="bg-white dark:bg-gray-800 p-3 border rounded-lg"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium dark:text-gray-300">
                        {aIdx + 1}. {ag.title || "Untitled"}
                      </div>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => toggleAgenda(aid)}
                        className="p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 rounded"
                      >
                        {expanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div
                      className={`mt-2 overflow-hidden transition-[max-height] duration-200 ease-in-out`}
                      style={{ maxHeight: expanded ? 2000 : 0 }}
                    >
                      <div className="space-y-2 mt-1">
                        {ag.comments && (
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="text-sm font-semibold dark:text-gray-300">
                                Comments
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSection(aid, "comments")}
                                className="p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 rounded"
                                aria-expanded={isSectionExpanded(
                                  aid,
                                  "comments"
                                )}
                              >
                                {isSectionExpanded(aid, "comments") ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </button>
                            </div>

                            <div
                              className={`mt-1 overflow-hidden transition-[max-height] duration-200 ease-in-out`}
                              style={{
                                maxHeight: isSectionExpanded(aid, "comments")
                                  ? 1000000
                                  : 0,
                              }}
                            >
                              <div className="text-gray-600 dark:text-gray-300">
                                <ReactQuill
                                  value={ag.comments || ""}
                                  readOnly={true}
                                  theme="snow"
                                  modules={{ toolbar: false }}
                                  className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {ag.discussion && (
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="text-sm font-semibold dark:text-gray-300">
                                Discussion
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSection(aid, "discussion")}
                                className="p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 rounded"
                                aria-expanded={isSectionExpanded(
                                  aid,
                                  "discussion"
                                )}
                              >
                                {isSectionExpanded(aid, "discussion") ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                            <div
                              className={`mt-1 overflow-hidden transition-[max-height] duration-200 ease-in-out`}
                              style={{
                                maxHeight: isSectionExpanded(aid, "discussion")
                                  ? 1000000
                                  : 0,
                              }}
                            >
                              <div className="text-gray-600 dark:text-gray-300">
                                <ReactQuill
                                  value={ag.discussion || ""}
                                  readOnly={true}
                                  theme="snow"
                                  modules={{ toolbar: false }}
                                  className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {ag.responses && (
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="text-sm font-semibold dark:text-gray-300">
                                Responses
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSection(aid, "responses")}
                                className="p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 rounded"
                                aria-expanded={isSectionExpanded(
                                  aid,
                                  "responses"
                                )}
                              >
                                {isSectionExpanded(aid, "responses") ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                            <div
                              className={`mt-1 overflow-hidden transition-[max-height] duration-200 ease-in-out`}
                              style={{
                                maxHeight: isSectionExpanded(aid, "responses")
                                  ? 1000000
                                  : 0,
                              }}
                            >
                              <div className="text-gray-600 dark:text-gray-300">
                                <ReactQuill
                                  value={ag.responses || ""}
                                  readOnly={true}
                                  theme="snow"
                                  modules={{ toolbar: false }}
                                  className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {ag.resolution && (
                          <div>
                            <div className="flex items-center justify-between">
                              <div className="text-sm font-semibold dark:text-gray-300">
                                Resolution
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleSection(aid, "resolution")}
                                className="p-1 text-gray-600 dark:text-gray-300 hover:bg-gray-100 rounded"
                                aria-expanded={isSectionExpanded(
                                  aid,
                                  "resolution"
                                )}
                              >
                                {isSectionExpanded(aid, "resolution") ? (
                                  <ChevronUp className="h-4 w-4" />
                                ) : (
                                  <ChevronDown className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                            <div
                              className={`mt-1 overflow-hidden transition-[max-height] duration-200 ease-in-out`}
                              style={{
                                maxHeight: isSectionExpanded(aid, "resolution")
                                  ? 1000000
                                  : 0,
                              }}
                            >
                              <div className="text-gray-600 dark:text-gray-300">
                                <ReactQuill
                                  value={ag.resolution || ""}
                                  readOnly={true}
                                  theme="snow"
                                  modules={{ toolbar: false }}
                                  className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-gray-400">No agendas</div>
            )}
          </div>
        </div>

        {/* Documents */}
        <div className="mt-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-5 shadow-md border border-gray-200">
            <div className="space-y-3">
              <div className="flex items-center mb-2 justify-between">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-gradient-to-r from-amber-400 to-amber-600 rounded-lg flex items-center justify-center mr-3">
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  <div className="font-semibold text-gray-800 dark:text-gray-300">
                    Required Documents
                  </div>
                  <span className="ml-2 px-2 py-1 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-xs font-medium rounded-full">
                    {meeting.documents?.length || 0}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleDocuments}
                  aria-expanded={documentsExpanded}
                  className="p-1 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 rounded"
                >
                  {documentsExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>

              {meeting.documents && meeting.documents.length ? (
                <div
                  className={`mt-1 overflow-hidden transition-[max-height] duration-200 ease-in-out`}
                  style={{ maxHeight: documentsExpanded ? 1000 : 0 }}
                >
                  <div className="space-y-2">
                    {meeting.documents.map((d, idx) => (
                      <div
                        key={d.id || idx}
                        className="bg-amber-50 border border-amber-100 dark:bg-gray-700 dark:border-amber-900 rounded-lg p-3"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-medium text-amber-800 dark:text-amber-200">
                              {d.title}
                            </div>
                            {d.description && (
                              <div className="text-sm text-amber-700 mt-1 dark:text-amber-300">
                                {d.description}
                              </div>
                            )}
                            {/* Attachments list (download-only) */}
                            {Array.isArray(d.attachments) &&
                              d.attachments.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  {d.attachments.map((fid, fidx) => (
                                    <div
                                      key={fid}
                                      className="flex items-center justify-between bg-white/60 dark:bg-gray-800/60 rounded px-2 py-1"
                                    >
                                      <div className="text-xs text-gray-700 dark:text-gray-200 truncate">
                                        {fileNameById[fid] ||
                                          `Attachment ${fidx + 1}`}
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            try {
                                              // Prefer correct documents bucket endpoint and preserve original filename
                                              const downloadUrl =
                                                getDocumentFileDownloadUrl(fid);
                                              let resp = await authFetch(
                                                downloadUrl
                                              );
                                              if (!resp.ok) {
                                                // Fallback to view endpoint (some storage setups only allow view)
                                                const viewUrl =
                                                  getDocumentFileViewUrl(fid);
                                                resp = await authFetch(viewUrl);
                                              }
                                              if (!resp.ok)
                                                throw new Error(
                                                  "Download failed"
                                                );
                                              const blob = await resp.blob();
                                              const url =
                                                window.URL.createObjectURL(
                                                  blob
                                                );
                                              const a =
                                                document.createElement("a");
                                              a.href = url;
                                              try {
                                                const metas =
                                                  await getDocumentFilesMetadata(
                                                    [fid]
                                                  );
                                                const fname =
                                                  metas && metas[0]?.name;
                                                a.download =
                                                  fname ||
                                                  `attachment-${fidx + 1}`;
                                              } catch {
                                                a.download = `attachment-${
                                                  fidx + 1
                                                }`;
                                              }
                                              document.body.appendChild(a);
                                              a.click();
                                              a.remove();
                                              window.URL.revokeObjectURL(url);
                                            } catch (err) {
                                              console.log(
                                                "Failed to download file",
                                                err
                                              );

                                              toast.error(
                                                "Failed to download file"
                                              );
                                            }
                                          }}
                                          className="p-1 text-gray-600 hover:text-teal-700 dark:text-gray-300 dark:hover:text-teal-300"
                                          title="Download"
                                        >
                                          <Download className="h-4 w-4" />
                                        </button>
                                        {/* No delete in details page */}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                          </div>
                          {d.url && (
                            <a
                              href={d.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-amber-600 underline text-sm ml-4 dark:text-amber-400"
                            >
                              Open
                            </a>
                          )}
                        </div>
                        {/* Upload moved to edit form Documents panel */}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                documentsExpanded && (
                  <div className="flex items-center justify-center py-4 text-gray-500 dark:text-gray-300">
                    <Info className="w-4 h-4 mr-2" /> No documents
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-5 shadow-md border border-gray-200">
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-teal-400 to-teal-600 dark:bg-gray-700 dark:from-teal-900 dark:to-teal-900 rounded-lg flex items-center justify-center mr-3">
                <CheckSquare className="w-4 h-4 text-white" />
              </div>
              <h3 className=" font-semibold text-gray-800 dark:text-gray-300">
                Action Items
              </h3>
              <span className="ml-2 px-2 py-1 bg-teal-100 text-teal-600 text-xs font-medium rounded-full">
                {visibleActionItems.length || 0}
              </span>
            </div>

            <div className="space-y-3">
              {visibleActionItems && visibleActionItems.length ? (
                visibleActionItems.map((ai, idx) => {
                  const key = ai.id || `ai-${idx}`;
                  const expanded = !!expandedPanels[`ai-${key}`];
                  return (
                    <div
                      key={key}
                      className="bg-teal-50 border border-teal-100 dark:bg-gray-700 dark:border-teal-900 rounded-lg overflow-hidden"
                    >
                      <div className="flex items-center justify-between p-3">
                        <div className="flex items-center gap-3">
                          <div className="w-2 h-2 bg-teal-600 rounded-full" />
                          <div>
                            <div className="font-medium text-teal-800 dark:text-teal-200">
                              {idx + 1}. {ai.description}
                            </div>
                            <div className="text-xs text-gray-600 flex items-center gap-2">
                              <div>
                                Progress: {(ai.progress * 100).toFixed(0)}%
                              </div>
                              <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden">
                                <div
                                  className={`h-full ${
                                    ai.status === "completed"
                                      ? "bg-green-500"
                                      : ai.status === "not-started"
                                      ? "bg-gray-500"
                                      : ai.status === "overdue"
                                      ? "bg-red-500"
                                      : "bg-teal-500"
                                  }`}
                                  style={{
                                    width: `${Math.round(
                                      (ai.progress || 0) * 100
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Chip
                            color={
                              ai.status === "completed"
                                ? "bg-green-500 dark:bg-green-900"
                                : ai.status === "not-started"
                                ? "bg-gray-500"
                                : ai.status === "in-progress"
                                ? "bg-blue-500 dark:bg-blue-900"
                                : ai.status === "overdue"
                                ? "bg-red-500"
                                : "bg-teal-500 dark:bg-teal-900"
                            }
                          >
                            {ai.status}
                          </Chip>
                          <button
                            type="button"
                            onClick={() => togglePanel(`ai-${key}`)}
                            aria-expanded={expanded}
                            className="p-2 text-teal-800 bg-teal-200 hover:bg-teal-300 dark:text-teal-200 dark:bg-teal-900 dark:hover:bg-teal-800 rounded-full"
                          >
                            {expanded ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div
                        className={`transition-[max-height] duration-200 ease-in-out overflow-hidden`}
                        style={{ maxHeight: expanded ? 800 : 0 }}
                      >
                        <div className="p-3 border-t bg-white text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                          <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-2">
                            <div>
                              <span className="text-gray-500 dark:text-gray-300">
                                Priority:{" "}
                              </span>
                              <span className="font-medium">{ai.priority}</span>
                            </div>

                            <div>
                              <span className="text-gray-500 dark:text-gray-300">
                                Created:{" "}
                              </span>
                              <span className="font-medium">
                                {ai.createdAt
                                  ? new Date(ai.createdAt).toLocaleString()
                                  : "—"}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-500 dark:text-gray-300">
                                Updated:{" "}
                              </span>
                              <span className="font-medium">
                                {ai.updatedAt
                                  ? new Date(ai.updatedAt).toLocaleString()
                                  : "—"}
                              </span>
                            </div>
                            {ai.suggested && (
                              <div className="px-2 py-0.5 bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 rounded text-xs">
                                Suggested
                              </div>
                            )}
                            {ai.isRolledOver && (
                              <div className="px-2 py-0.5 bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200 rounded text-xs">
                                Rolled over
                              </div>
                            )}
                          </div>

                          {Array.isArray(ai.assignees) &&
                            ai.assignees.length > 0 && (
                              <div className="mb-2">
                                <span className="text-gray-500 dark:text-gray-300">
                                  Assigned to:{" "}
                                </span>
                                <span className="font-medium">
                                  {ai.assignees
                                    .map(
                                      (a) =>
                                        users.find((u) => u.id === a.id)
                                          ?.name || "Unassigned"
                                    )
                                    .join(", ")}
                                </span>
                              </div>
                            )}

                          <div className="mb-2">
                            <span className="text-gray-500 dark:text-gray-300">
                              Deadline:{" "}
                            </span>
                            <span className="font-medium">
                              {ai.deadline
                                ? new Date(ai.deadline).toLocaleDateString()
                                : "—"}
                            </span>
                          </div>

                          {ai.remarks && (
                            <div className="mb-2">
                              <div className="text-gray-500 dark:text-gray-300">
                                Remarks
                              </div>
                              <div className="font-medium mt-1 text-gray-700">
                                <ReactQuill
                                  value={ai.remarks || ""}
                                  readOnly={true}
                                  theme="snow"
                                  modules={{ toolbar: false }}
                                  className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                                />
                              </div>
                            </div>
                          )}
                          {ai.actionTaken && (
                            <div className="mb-2">
                              <div className="text-gray-500 dark:text-gray-300">
                                Action Taken
                              </div>
                              <div className="font-medium mt-1 text-gray-700">
                                <ReactQuill
                                  value={ai.actionTaken || ""}
                                  readOnly={true}
                                  theme="snow"
                                  modules={{ toolbar: false }}
                                  className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex items-center justify-center py-4 text-gray-500 dark:text-gray-300">
                  <Info className="w-4 h-4 mr-2" /> No action items
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-4">
          {/* Only admins can delete. Editors can edit if they're listed as attendee. Viewers see no edit/delete. */}
          {(isSuperAdmin || myRole === "owner") && (
            <button
              onClick={() => navigate(`/meetings/${id}/edit`)}
              className="mt-4 px-4 py-2 bg-teal-600 text-white dark:bg-teal-900 dark:text-white rounded-lg"
            >
              Edit
            </button>
          )}
          {!isSuperAdmin &&
            myRole === "editor" &&
            user?.id &&
            (meeting.attendees || []).some((a) => a.id === user.id) && (
              <button
                onClick={() => navigate(`/meetings/${id}/edit`)}
                className="mt-4 px-4 flex items-center py-2 bg-gradient-to-r from-teal-400 to-teal-600 dark:from-teal-900 dark:to-teal-900 rounded-lg text-white"
              >
                <Edit className="h-4 w-4 mr-2" /> Edit
              </button>
            )}

          {(isSuperAdmin || myRole === "owner") && (
            <button
              onClick={handleDelete}
              className="mt-4 ml-2 px-4 py-2 bg-red-600 text-white dark:bg-red-900 dark:text-white rounded-lg flex items-center"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </button>
          )}
          {(isSuperAdmin || myRole === "owner") && (
            <button
              onClick={handlePreviewDownloadDocx}
              className="mt-4 ml-2 px-4 py-2 bg-gradient-to-r from-teal-400 to-teal-600 text-white dark:from-teal-900 dark:to-teal-900 dark:text-white rounded-lg flex items-center"
              disabled={downloading}
            >
              <Download className="h-4 w-4 mr-2" />
              {downloading ? "Preparing..." : "Download as Document"}
            </button>
          )}
        </div>
      </>
    </div>
  );
};

const AttendanceList: React.FC<{ meetingId: string; meeting: Meeting }> = ({
  meetingId,
  meeting,
}) => {
  const [records, setRecords] = React.useState<
    Array<{
      userId: string;
      status?: "present" | "absent" | "late" | "excused";
      checkedInAt?: string | null;
      checkedOutAt?: string | null;
    }>
  >([]);

  React.useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const res = await authFetch(`/api/meetings/${meetingId}/attendance`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancel && Array.isArray(data)) setRecords(data as typeof records);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancel = true;
    };
  }, [meetingId]);

  const groupUsersLocal: User[] = React.useMemo(() => {
    const collected: User[] = [];
    for (const g of meeting?.groups || []) {
      const obj = g as unknown as { [key: string]: unknown };
      const usersUnknown = obj["users"];
      if (Array.isArray(usersUnknown)) {
        collected.push(...(usersUnknown as User[]));
      }
    }
    return collected;
  }, [meeting]);

  const userMap = React.useMemo(() => {
    const map = new Map<string, User>();
    (meeting.attendees || []).forEach((u) => map.set(u.id, u));
    (meeting.alsoInAttendance || []).forEach((u) => map.set(u.id, u));
    (groupUsersLocal || []).forEach((u) => map.set(u.id, u));
    return map;
  }, [meeting, groupUsersLocal]);

  const combinedIds = React.useMemo(() => {
    const set = new Set<string>();
    (meeting.attendees || []).forEach((u) => set.add(u.id));
    (meeting.alsoInAttendance || []).forEach((u) => set.add(u.id));
    (groupUsersLocal || []).forEach((u) => set.add(u.id));
    return Array.from(set);
  }, [meeting, groupUsersLocal]);

  const statusByUser: Record<string, string | undefined> = React.useMemo(() => {
    const map: Record<string, string | undefined> = {};
    (records || []).forEach((r) => {
      if (r && r.userId) map[r.userId] = r.status;
    });
    return map;
  }, [records]);

  if (combinedIds.length === 0)
    return (
      <div className="flex items-center justify-center py-4 text-gray-500 dark:text-gray-300">
        <Info className="w-4 h-4 mr-2" /> No attendees to display
      </div>
    );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {combinedIds.map((uid) => {
        const u = userMap.get(uid);
        const status = statusByUser[uid] || "absent";
        const color =
          status === "present"
            ? "bg-green-50 border-green-200 dark:bg-green-900 dark:border-green-700"
            : status === "late"
            ? "bg-yellow-50 border-yellow-200 dark:bg-yellow-900 dark:border-yellow-700"
            : status === "excused"
            ? "bg-blue-50 border-blue-200 dark:bg-blue-900 dark:border-blue-700"
            : "bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-700";

        return (
          <div
            key={uid}
            className={`flex items-center justify-between border ${color} rounded-lg px-3 py-2`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <img
                key={u?.id}
                className="h-8 w-8 rounded-full border-2 bg-gray-50 dark:bg-gray-800 border-white dark:border-gray-600"
                src={"https://ui-avatars.com/api/?name=" + u?.name}
                alt={u?.name}
                title={u?.name}
              />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate text-black dark:text-gray-50">
                  {u?.name || uid}
                </div>
                {u?.email && (
                  <div className="text-xs text-gray-500 truncate  dark:text-gray-300">
                    {u.email}
                  </div>
                )}
              </div>
            </div>
            <div className="text-xs font-medium text-gray-600 dark:text-gray-300 capitalize">
              {status}
            </div>
          </div>
        );
      })}
    </div>
  );
};
