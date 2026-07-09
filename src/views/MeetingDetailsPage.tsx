import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import PageLoader from "../components/Common/PageLoader";
import { toast } from "react-hot-toast";
import {
  Trash2,
  ChevronDown,
  ChevronUp,
  Info,
  User as UserIcon,
  FileText,
  CheckSquare,
  Download,
  Edit,
  Building2,
  Play,
  CheckCircle,
  XCircle,
  ArrowLeft,
  MapPin,
  MoreVertical,
  Clock,
  Printer,
  FileDown,
} from "lucide-react";
import ReactQuill from "react-quill-new";
import { User, Meeting } from "../types";
import { Dropdown, Button } from "antd";

import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import {
  getDocumentFileDownloadUrl,
  getDocumentFilesMetadata,
} from "../services/appwrite";
import { getAvatarUrl } from "../services/appwrite";
import { filterAssignableUsers } from "../utils/userFilter";
import { ConfirmModal } from "../components/Common/ConfirmModal";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { StatusPill } from "../components/Common/ListView";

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
  const [expandedAgendaIds, setExpandedAgendaIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedSections, setExpandedSections] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchChips, setSearchChips] = useState<string[]>([]);
  const [expandedMainSections, setExpandedMainSections] = useState<
    Record<string, boolean>
  >({
    actionItems: false,
    documents: false,
    agendas: true,
  });
  const [showFullSummary, setShowFullSummary] = useState(false);

  // Staging state for attendance modal
  const [attendancePendingUpdates, setAttendancePendingUpdates] = useState<
    Record<string, string>
  >({});
  const [isAttendanceSaving, setIsAttendanceSaving] = useState(false);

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

  const toggleMainSection = (section: string) =>
    setExpandedMainSections((prev) => ({ ...prev, [section]: !prev[section] }));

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
    (async () => {
      try {
        const ids = new Set<string>();
        (meeting?.documents || []).forEach((d) =>
          (d.attachments || []).forEach((fid) => ids.add(fid)),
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

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        if (!meeting || !meeting.department || !meeting.department.id) return;
        const res = await authFetch(
          `/api/departments/${encodeURIComponent(meeting.department.id)}/my-role`,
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
    setDeleting(true);
    try {
      const res = await authFetch(`/api/meetings/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Meeting deleted");
      navigate(-1);
    } catch {
      toast.error("Failed to delete meeting");
    } finally {
      setDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  const handlePreviewDownloadDocx = async () => {
    if (!meeting?.id) return;
    setDownloading(true);
    try {
      const res = await authFetch(
        `/api/meetings-reports/${meeting.id}/download`,
      );
      if (!res.ok) throw new Error("Download failed");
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

  const handleDownloadAttachment = async (fid: string, fidx: number) => {
    try {
      const url = await getDocumentFileDownloadUrl(fid);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileNameById[fid] || `attachment-${fidx + 1}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      toast.error("Failed to download attachment");
    }
  };

  const handleUpdateStatus = async (nextStatus: string) => {
    if (!meeting) return;
    setUpdatingStatus(true);
    try {
      const res = await authFetch(`/api/meetings/${meeting.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      toast.success(`Meeting ${nextStatus.replace("-", " ")}`);
      setMeeting({
        ...meeting,
        status: nextStatus as any,
      });
    } catch {
      toast.error("Failed to update status");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAttendanceBulkSave = async () => {
    if (!meeting) return;
    if (Object.keys(attendancePendingUpdates).length === 0) {
      setIsAttendanceModalOpen(false);
      return;
    }
    setIsAttendanceSaving(true);
    try {
      const updates = Object.entries(attendancePendingUpdates).map(
        ([userId, status]) => ({
          userId,
          status,
          checkIn: status === "present",
          checkOut: status === "absent",
          source: "manual",
        }),
      );

      const res = await authFetch(`/api/meetings/${meeting.id}/attendance`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updates }),
      });

      if (!res.ok) throw new Error("Bulk update failed");
      toast.success("Attendance updated");
      setAttendancePendingUpdates({});
      setIsAttendanceModalOpen(false);
    } catch {
      toast.error("Failed to save changes");
    } finally {
      setIsAttendanceSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    // TODO: Implement PDF download
    toast.success("PDF download will be implemented soon");
  };

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  const menuItems = [
    {
      key: "download-docx",
      label: (
        <button
          onClick={handlePreviewDownloadDocx}
          disabled={downloading}
          className="flex items-center gap-2 w-full text-left"
        >
          <FileDown className="w-4 h-4" />
          Download DOCX
        </button>
      ),
    },
    {
      key: "download-pdf",
      label: (
        <button
          onClick={handleDownloadPdf}
          className="flex items-center gap-2 w-full text-left"
        >
          <FileDown className="w-4 h-4" />
          Download PDF
        </button>
      ),
    },
    {
      key: "print",
      label: (
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 w-full text-left"
        >
          <Printer className="w-4 h-4" />
          Print
        </button>
      ),
    },
    {
      type: "divider",
    },
    ...(isSuperAdmin || myRole === "owner"
      ? [
          {
            key: "delete",
            label: (
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="flex items-center gap-2 w-full text-left text-rose-600"
              >
                <Trash2 className="w-4 h-4" />
                Delete Meeting
              </button>
            ),
          },
        ]
      : []),
  ].filter(Boolean);

  const groupUsers: User[] = React.useMemo(() => {
    const collected: User[] = [];
    for (const g of meeting?.groups || []) {
      const obj = g as any;
      if (Array.isArray(obj.users)) {
        collected.push(...obj.users);
      }
    }
    return collected;
  }, [meeting]);

  const restrictActionItemsToAssigned = !isSuperAdmin && myRole === "editor";
  const visibleActionItems = React.useMemo(() => {
    return (meeting?.actionItems || []).filter((ai) => {
      if (!restrictActionItemsToAssigned) return true;
      return (
        Array.isArray(ai.assignees) &&
        ai.assignees.some((a: any) => a.id === user?.id)
      );
    });
  }, [meeting, restrictActionItemsToAssigned, user?.id]);

  if (loading) return <PageLoader />;
  if (!meeting) return <div className="p-8">Not found</div>;

  const filteredAgendas = (meeting.agendas || []).filter((ag) => {
    if (searchChips.length === 0) return true;
    return searchChips.every(
      (chip) =>
        ag.title?.toLowerCase().includes(chip.toLowerCase()) ||
        ag.discussion?.toLowerCase().includes(chip.toLowerCase()) ||
        ag.resolution?.toLowerCase().includes(chip.toLowerCase()),
    );
  });

  const breadcrumbs = [
    { label: "Operations" },
    { label: "Meetings", href: "/meetings" },
    { label: meeting.reference || "Meeting Details" },
  ];

  const leftActions = (
    <div className="flex items-center gap-2">
      {(isSuperAdmin || myRole === "owner" || myRole === "admin") && (
        <div className="flex items-center gap-2">
          {meeting.status === "scheduled" && (
            <button
              onClick={() => handleUpdateStatus("in-progress")}
              disabled={updatingStatus}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-[4px] text-[13px] font-bold shadow-sm transition-all disabled:opacity-50"
            >
              Start Meeting
            </button>
          )}
          {meeting.status === "in-progress" && (
            <button
              onClick={() => handleUpdateStatus("completed")}
              disabled={updatingStatus}
              className="px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-[4px] text-[13px] font-bold shadow-sm transition-all disabled:opacity-50"
            >
              Complete
            </button>
          )}
        </div>
      )}
    </div>
  );

  const rightActions = (
    <div className="flex items-center gap-2">
      <button
        onClick={handlePreviewDownloadDocx}
        disabled={downloading}
        className="p-2 text-slate-600 hover:text-[var(--color-primary)] dark:text-slate-400 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] transition-all disabled:opacity-50"
        title="Download Report"
      >
        <Download className="w-4 h-4" />
      </button>

      {(isSuperAdmin ||
        myRole === "owner" ||
        (myRole === "editor" &&
          (meeting.attendees || []).some((a) => a.id === user?.id))) && (
        <button
          onClick={() => navigate(`/meetings/${id}/edit`)}
          className="p-2 text-slate-600 hover:text-blue-600 dark:text-slate-400 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] transition-all"
          title="Edit Details"
        >
          <Edit className="w-4 h-4" />
        </button>
      )}

      {(isSuperAdmin || myRole === "owner") && (
        <button
          onClick={() => setIsDeleteModalOpen(true)}
          className="p-2 text-slate-600 hover:text-red-600 dark:text-slate-400 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] transition-all"
          title="Delete Meeting"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel
        title="Meetings"
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
        onSearch={setSearchChips}
        placeholder="Search agendas..."
      />

      <div className="flex-1 p-2 overflow-y-auto">
        <div className="max-w-6xl mx-auto bg-[var(--sheet-bg)] border border-slate-200 dark:border-slate-700 rounded-[6px] shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Odoo 18 Statusbar & Actions Row */}
          <div className="px-4 py-2 bg-[#FAF9F5]/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {(isSuperAdmin ||
                myRole === "owner" ||
                (myRole === "editor" &&
                  (meeting.attendees || []).some(
                    (a) => a.id === user?.id,
                  ))) && (
                <button
                  onClick={() => navigate(`/meetings/${id}/edit`)}
                  className="flex items-center gap-2 px-3 py-1.5 text-white bg-[var(--color-primary)] border border-[var(--color-primary)] rounded-[4px] text-[13px] font-medium hover:opacity-90 transition-all"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
              )}

              <Dropdown menu={{ items: menuItems }} trigger={["click"]}>
                <button className="flex items-center gap-2 px-3 py-1.5 text-slate-700 dark:text-slate-200 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-medium hover:bg-[#FAF9F5] transition-all">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </Dropdown>
            </div>

            {/* Smart Button for Task Count - Centered */}
            <button
              onClick={() => navigate(`/tasks?meetingId=${id}`)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-[var(--theme-surface)] dark:bg-slate-800 border-[var(--smart-button-border)] rounded-[4px] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              {visibleActionItems.length} Tasks
            </button>

            <div className="flex items-center gap-3">
              <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />

              {/* Clickable Status Indicators */}
              <div className="flex items-center">
                {["scheduled", "in-progress", "completed"].map((s, i) => (
                  <React.Fragment key={s}>
                    <button
                      onClick={() =>
                        (isSuperAdmin ||
                          myRole === "owner" ||
                          myRole === "admin") &&
                        handleUpdateStatus(s)
                      }
                      disabled={
                        !(
                          isSuperAdmin ||
                          myRole === "owner" ||
                          myRole === "admin"
                        ) || updatingStatus
                      }
                      className={`text-[11px] font-bold uppercase tracking-tight px-2 transition-all ${
                        meeting.status === s
                          ? "text-[var(--color-primary)] cursor-default"
                          : "text-slate-300 dark:text-slate-700 hover:text-slate-500 dark:hover:text-slate-500 cursor-pointer"
                      } ${!(isSuperAdmin || myRole === "owner" || myRole === "admin") ? "cursor-not-allowed" : ""}`}
                    >
                      {s.replace("-", " ")}
                    </button>
                    {i < 2 && (
                      <div className="w-4 h-[1px] bg-slate-200 dark:bg-slate-800" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden">
            {/* Grid layout for side-by-side sections - Equal Columns */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 p-3">
              {/* Left column - Summary & Agendas */}
              <div className="space-y-3">
                {/* Header Block */}
                <div className="bg-slate-50/50 dark:bg-slate-900/30 p-4 rounded-md border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-black text-[var(--color-primary)] uppercase tracking-tighter">
                      {meeting.reference}
                    </span>
                  </div>
                  <h2 className="text-xl font-extrabold text-slate-800 dark:text-white leading-tight">
                    {meeting.title}
                  </h2>
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{meeting.department?.name}</span>
                  </div>

                  {/* Compact horizontal info bar */}
                  <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-xs text-slate-600 dark:text-slate-400">
                        {meeting.startTime
                          ? new Date(meeting.startTime).toLocaleString([], {
                              dateStyle: "short",
                              timeStyle: "short",
                            })
                          : "N/A"}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                    <div className="flex items-center gap-1.5">
                      <CheckSquare className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-xs text-slate-600 dark:text-slate-400 capitalize">
                        {meeting.status}
                      </span>
                    </div>
                    <div className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[120px]">
                        {meeting.venue || "TBD"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Executive Summary */}
                <div className="bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-700 rounded-md p-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Executive Summary
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                    {meeting.summary || "No summary provided."}
                  </p>
                </div>
                <div className="border border-slate-200 dark:border-slate-700 rounded-md">
                  <button
                    onClick={() => toggleMainSection("agendas")}
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Meeting Agendas ({filteredAgendas.length})
                    </h3>
                    {expandedMainSections.agendas ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  {expandedMainSections.agendas && (
                    <div className="p-3 pt-0 border-t border-slate-100 dark:border-slate-800">
                      <div className="space-y-2">
                        {filteredAgendas.map((ag, aIdx) => {
                          const aid = ag.id || String(aIdx);
                          const expanded = !!expandedAgendaIds[aid];
                          return (
                            <div
                              key={aid}
                              className="group bg-slate-50 dark:bg-gray-900/30 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden"
                            >
                              <button
                                onClick={() => toggleAgenda(aid)}
                                className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-gray-900/50 transition-colors"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="flex items-center justify-center w-5 h-5 rounded bg-slate-200 dark:bg-gray-700 text-xs font-black text-slate-500">
                                    {aIdx + 1}
                                  </span>
                                  <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                                    {ag.title || "Untitled Agenda Item"}
                                  </span>
                                </div>
                                {expanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </button>
                              {expanded && (
                                <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800">
                                  <div className="space-y-2">
                                    {[
                                      {
                                        label: "Comments",
                                        value: ag.comments,
                                        id: "comments",
                                      },
                                      {
                                        label: "Discussion",
                                        value: ag.discussion,
                                        id: "discussion",
                                      },
                                      {
                                        label: "Responses",
                                        value: ag.responses,
                                        id: "responses",
                                      },
                                      {
                                        label: "Resolution",
                                        value: ag.resolution,
                                        id: "resolution",
                                      },
                                    ].map(
                                      (section) =>
                                        section.value && (
                                          <div key={section.id}>
                                            <button
                                              onClick={() =>
                                                toggleSection(aid, section.id)
                                              }
                                              className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider hover:text-slate-600 transition-colors"
                                            >
                                              <div
                                                className={`w-1 h-1 rounded-full ${isSectionExpanded(aid, section.id) ? "bg-slate-500" : "bg-slate-300"}`}
                                              />
                                              {section.label}
                                            </button>
                                            {isSectionExpanded(
                                              aid,
                                              section.id,
                                            ) && (
                                              <div className="prose prose-xs dark:prose-invert max-w-none mt-2">
                                                <ReactQuill
                                                  value={section.value}
                                                  readOnly={true}
                                                  theme="bubble"
                                                  className="details-quill"
                                                />
                                              </div>
                                            )}
                                          </div>
                                        ),
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right column - Action Items & Documents (1fr) */}
              <div className="space-y-3">
                {/* Action Items */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-md">
                  <button
                    onClick={() => toggleMainSection("actionItems")}
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Action Items ({visibleActionItems.length})
                    </h3>
                    {expandedMainSections.actionItems ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  {expandedMainSections.actionItems && (
                    <div className="p-3 pt-0 border-t border-[var(--border-input)] dark:border-slate-800">
                      <div className="space-y-2">
                        {visibleActionItems.map((ai, idx) => (
                          <button
                            key={ai.id || idx}
                            onClick={() => navigate(`/tasks/${ai.id}`)}
                            className="w-full bg-[var(--sheet-section-bg)] dark:bg-gray-900/30 border border-slate-200 dark:border-slate-700 rounded-md p-3 text-left hover:border-[var(--color-primary)] transition-all cursor-pointer"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                                {ai.priority}
                              </span>
                              <span
                                className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                  ai.status === "completed"
                                    ? "bg-green-100 text-green-700"
                                    : ai.status === "in-progress"
                                      ? "bg-blue-100 text-blue-700"
                                      : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {ai.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 font-bold mb-2 leading-snug">
                              {ai.description}
                            </p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                              <div className="flex -space-x-1">
                                {(ai.assignees || []).map(
                                  (a: any, i: number) => (
                                    <UserAvatar
                                      key={i}
                                      name={a.name}
                                      avatar={
                                        a.avatar
                                          ? getAvatarUrl(a.avatar)
                                          : undefined
                                      }
                                      size="xs"
                                      className="ring-1 ring-white dark:ring-slate-800"
                                    />
                                  ),
                                )}
                              </div>
                              <div className="text-[10px] font-bold text-slate-400">
                                {ai.deadline
                                  ? new Date(ai.deadline).toLocaleDateString()
                                  : "No date"}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Documents */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-md">
                  <button
                    onClick={() => toggleMainSection("documents")}
                    className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors"
                  >
                    <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Documents ({meeting.documents?.length || 0})
                    </h3>
                    {expandedMainSections.documents ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  {expandedMainSections.documents && (
                    <div className="p-3 pt-0 border-t border-slate-100 dark:border-slate-800">
                      <div className="space-y-2">
                        {meeting.documents?.map((doc, idx) => (
                          <div
                            key={doc.id || idx}
                            className="bg-slate-50 dark:bg-gray-900/30 border border-slate-200 dark:border-slate-700 rounded-md p-3"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <FileText className="w-3.5 h-3.5 text-slate-500" />
                              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                {doc.title}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2 line-clamp-1">
                              {doc.description || "No description."}
                            </p>
                            {doc.attachments && doc.attachments.length > 0 && (
                              <div className="space-y-1">
                                {doc.attachments.map((fid, fidx) => (
                                  <button
                                    key={fid}
                                    onClick={() =>
                                      handleDownloadAttachment(fid, fidx)
                                    }
                                    className="w-full flex items-center justify-between px-2 py-1.5 bg-white dark:bg-slate-800 rounded text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 transition-colors"
                                  >
                                    <span className="truncate">
                                      {fileNameById[fid] ||
                                        `Attachment ${fidx + 1}`}
                                    </span>
                                    <Download className="w-3 h-3 flex-shrink-0" />
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Combined Participants & Attendance */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-md">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Participants
                    </h3>
                  </div>
                  <div className="p-3">
                    <div className="space-y-2">
                      {(() => {
                        const userMap = new Map<string, User>();
                        (meeting.attendees || []).forEach((u) =>
                          userMap.set(u.id, u),
                        );
                        (meeting.alsoInAttendance || []).forEach((u) =>
                          userMap.set(u.id, u),
                        );
                        groupUsers.forEach((u) => userMap.set(u.id, u));
                        const combined = Array.from(userMap.values());

                        return combined.slice(0, 6).map((u) => (
                          <div key={u.id} className="flex items-center gap-2">
                            <UserAvatar
                              name={u.name}
                              avatar={
                                u.avatar ? getAvatarUrl(u.avatar) : undefined
                              }
                              size="xs"
                              className="ring-1 ring-white dark:ring-slate-800"
                            />
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex-1">
                              {u.name}
                            </span>
                          </div>
                        ));
                      })()}
                      {(() => {
                        const userMap = new Map<string, User>();
                        (meeting.attendees || []).forEach((u) =>
                          userMap.set(u.id, u),
                        );
                        (meeting.alsoInAttendance || []).forEach((u) =>
                          userMap.set(u.id, u),
                        );
                        groupUsers.forEach((u) => userMap.set(u.id, u));
                        const combined = Array.from(userMap.values());

                        if (combined.length > 6) {
                          return (
                            <div className="text-[10px] font-bold text-slate-400 text-center pt-1">
                              +{combined.length - 6} more
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isAttendanceModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-[var(--theme-surface)] dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-200 dark:border-gray-800 animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
                      Manage Attendance
                    </h2>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">
                      Status Tracking for Participants
                    </p>
                  </div>
                  <button
                    onClick={() => setIsAttendanceModalOpen(false)}
                    className="p-2 text-gray-500 bg-[#F0EEE6] rounded-full hover:bg-[#E8E6DD] dark:bg-gray-800 dark:hover:bg-gray-700 transition-colors"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto bg-[#FAF9F5]/50 dark:bg-gray-900/50">
                  <AttendanceList
                    meetingId={meeting.id}
                    meeting={meeting}
                    forModal={true}
                    pendingUpdates={attendancePendingUpdates}
                    onUpdate={setAttendancePendingUpdates}
                  />
                </div>
                <div className="p-6 bg-[var(--theme-surface)] dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setAttendancePendingUpdates({});
                      setIsAttendanceModalOpen(false);
                    }}
                    disabled={isAttendanceSaving}
                    className="px-6 py-3 text-sm font-black text-slate-500 uppercase transition-all rounded-2xl tracking-widest hover:bg-[#FAF9F5] dark:hover:bg-slate-800 active:scale-95 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAttendanceBulkSave}
                    disabled={
                      isAttendanceSaving ||
                      Object.keys(attendancePendingUpdates).length === 0
                    }
                    className="px-6 py-3 text-sm font-black text-white uppercase transition-all shadow-lg bg-teal-600 rounded-2xl tracking-widest hover:bg-teal-500 hover:shadow-xl active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {isAttendanceSaving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          )}

          <ConfirmModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            onConfirm={handleDelete}
            isLoading={deleting}
            title="Delete Meeting"
            message={`Are you sure you want to delete "${meeting.title}"? This action is permanent and cannot be undone.`}
            confirmText="Confirm Delete"
          />
        </div>
      </div>
    </div>
  );
};

interface AttendanceListProps {
  meetingId: string;
  meeting: Meeting;
  forModal?: boolean;
  onClose?: () => void;
  pendingUpdates?: Record<string, string>;
  onUpdate?: (
    updates:
      | Record<string, string>
      | ((prev: Record<string, string>) => Record<string, string>),
  ) => void;
}

const AttendanceList: React.FC<AttendanceListProps> = ({
  meetingId,
  meeting,
  forModal = false,
  pendingUpdates = {},
  onUpdate,
}) => {
  const [records, setRecords] = useState<any[]>([]);

  const fetchRecords = React.useCallback(async () => {
    try {
      const res = await authFetch(`/api/meetings/${meetingId}/attendance`);
      if (res.ok) {
        const data = await res.json();
        setRecords(data);
      }
    } catch (err) {
      // silent fail
    }
  }, [meetingId]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const groupUsersLocal: User[] = React.useMemo(() => {
    const collected: User[] = [];
    for (const g of meeting?.groups || []) {
      const obj = g as any;
      if (Array.isArray(obj.users)) collected.push(...obj.users);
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

  const combinedIds = Array.from(userMap.keys());
  const statusByUser: Record<string, string> = {};
  records.forEach((r) => {
    if (r.userId) statusByUser[r.userId] = r.status;
  });

  const handleStageUpdate = (userId: string, status: string) => {
    if (onUpdate) {
      onUpdate((prev) => ({ ...prev, [userId]: status }));
    }
  };

  if (combinedIds.length === 0)
    return (
      <div className="text-center py-4 text-gray-500 font-bold">
        No participants found
      </div>
    );

  const canEdit = meeting.status === "in-progress";
  const isScheduled = meeting.status === "scheduled";

  return (
    <div className="flex flex-col h-full">
      <div
        className={`grid grid-cols-1 p-6 ${forModal ? "gap-4" : "md:grid-cols-2 lg:grid-cols-3 gap-3"}`}
      >
        {combinedIds.map((uid) => {
          const u = userMap.get(uid);
          const currentStatus = statusByUser[uid] || "absent";
          const status = pendingUpdates[uid] || currentStatus;
          const color =
            status === "present"
              ? "bg-green-500"
              : status === "late"
                ? "bg-yellow-500"
                : status === "excused"
                  ? "bg-blue-500"
                  : "bg-gray-400";

          return (
            <div
              key={uid}
              className={`flex items-center justify-between p-4 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm transition-all ${forModal ? "hover:shadow-md" : ""}`}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative">
                  <UserAvatar
                    name={u?.name}
                    avatar={u?.avatar ? getAvatarUrl(u.avatar) : undefined}
                    size="md"
                  />
                  {!(forModal && isScheduled) && (
                    <div
                      className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-gray-800 shadow-sm ${color}`}
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold truncate text-slate-800 dark:text-white leading-tight">
                    {u?.name || "Unknown"}
                  </div>
                  <div className="text-[10px] font-black text-slate-400 truncate uppercase tracking-widest mt-0.5">
                    {forModal && isScheduled ? "Meeting Not Started" : status}
                  </div>
                </div>
              </div>

              {forModal && canEdit && (
                <div className="flex bg-[#F0EEE6] dark:bg-gray-700 p-1 rounded-xl gap-1">
                  {[
                    {
                      id: "present",
                      label: "P",
                      color:
                        "text-green-600 dark:text-green-400 bg-[var(--theme-surface)] dark:bg-gray-800 shadow-sm",
                    },
                    {
                      id: "absent",
                      label: "A",
                      color:
                        "text-gray-500 dark:text-gray-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50",
                    },
                    {
                      id: "late",
                      label: "L",
                      color:
                        "text-yellow-600 dark:text-yellow-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50",
                    },
                    {
                      id: "excused",
                      label: "E",
                      color:
                        "text-blue-600 dark:text-blue-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50",
                    },
                  ].map((opt) => {
                    const isActive = status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => handleStageUpdate(uid, opt.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg text-[10px] font-black transition-all ${
                          isActive
                            ? opt.color
                            : "text-gray-400 dark:text-gray-500 hover:bg-[var(--theme-surface)]/30 dark:hover:bg-gray-800/30"
                        }`}
                        title={opt.id.charAt(0).toUpperCase() + opt.id.slice(1)}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
