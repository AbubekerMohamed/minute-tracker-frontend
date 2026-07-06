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
} from "lucide-react";
import ReactQuill from "react-quill";
import { User, Meeting } from "../types";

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
  const [expandedAgendaIds, setExpandedAgendaIds] = useState<Record<string, boolean>>({});
  const [expandedSections, setExpandedSections] = useState<Record<string, Record<string, boolean>>>({});
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchChips, setSearchChips] = useState<string[]>([]);

  // Staging state for attendance modal
  const [attendancePendingUpdates, setAttendancePendingUpdates] = useState<Record<string, string>>({});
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

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        if (!meeting || !meeting.department || !meeting.department.id) return;
        const res = await authFetch(
          `/api/departments/${encodeURIComponent(meeting.department.id)}/my-role`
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
      const res = await authFetch(`/api/meetings-reports/${meeting.id}/download`);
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
      const updates = Object.entries(attendancePendingUpdates).map(([userId, status]) => ({
        userId,
        status,
        checkIn: status === "present",
        checkOut: status === "absent",
        source: "manual",
      }));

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

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);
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
      return Array.isArray(ai.assignees) && ai.assignees.some((a: any) => a.id === user?.id);
    });
  }, [meeting, restrictActionItemsToAssigned, user?.id]);

  if (loading) return <AppLoader />;
  if (!meeting) return <div className="p-8">Not found</div>;

  const filteredAgendas = (meeting.agendas || []).filter(ag => {
    if (searchChips.length === 0) return true;
    return searchChips.every(chip => 
      ag.title?.toLowerCase().includes(chip.toLowerCase()) ||
      ag.discussion?.toLowerCase().includes(chip.toLowerCase()) ||
      ag.resolution?.toLowerCase().includes(chip.toLowerCase())
    );
  });

  const breadcrumbs = [
    { label: "Operations" },
    { label: "Meetings", href: "/meetings" },
    { label: meeting.reference || "Meeting Details" }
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
      
      {(isSuperAdmin || myRole === "owner" || (myRole === "editor" && (meeting.attendees || []).some(a => a.id === user?.id))) && (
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
              {(isSuperAdmin || myRole === "owner" || myRole === "admin") && (
                <>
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
                </>
              )}
              
              <button
                onClick={handlePreviewDownloadDocx}
                disabled={downloading}
                className="flex items-center gap-2 px-3 py-1.5 text-slate-700 dark:text-slate-200 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-medium hover:bg-[#FAF9F5] transition-all disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                Download Report
              </button>

              {(isSuperAdmin || myRole === "owner" || (myRole === "editor" && (meeting.attendees || []).some(a => a.id === user?.id))) && (
                <button
                  onClick={() => navigate(`/meetings/${id}/edit`)}
                  className="flex items-center gap-2 px-3 py-1.5 text-slate-700 dark:text-slate-200 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-medium hover:bg-[#FAF9F5] transition-all"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {(isSuperAdmin || myRole === "owner") && (
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded transition-all"
                  title="Delete Meeting"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 mx-1" />
              <div className="flex items-center">
                {["scheduled", "in-progress", "completed"].map((s, i) => (
                  <React.Fragment key={s}>
                    <span className={`text-[11px] font-bold uppercase tracking-tight px-2 ${meeting.status === s ? "text-[var(--color-primary)]" : "text-slate-300 dark:text-slate-700"}`}>
                      {s.replace("-", " ")}
                    </span>
                    {i < 2 && <div className="w-4 h-[1px] bg-slate-200 dark:bg-slate-800" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          <div className="p-8 sm:p-12">
            <div className="flex justify-between items-start mb-10">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[11px] font-black text-[var(--color-primary)] uppercase tracking-tighter">
                    {meeting.reference}
                  </span>
                </div>
                <h2 className="text-3xl font-extrabold text-slate-800 dark:text-white leading-tight">
                  {meeting.title}
                </h2>
                <div className="flex items-center gap-2 text-[12px] font-bold text-slate-400 uppercase tracking-widest mt-2">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>{meeting.department?.name}</span>
                </div>
              </div>
            </div>
          </div>


      <div className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-2xl shadow-xl shadow-gray-200/50 dark:shadow-none border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="p-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 p-6 bg-[#FAF9F5] dark:bg-gray-900/50 rounded-2xl mb-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <Clock className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-gray-400 font-extrabold mb-0.5">Start Time</div>
                <div className="text-sm font-bold text-gray-800 dark:text-gray-200">
                  {meeting.startTime ? new Date(meeting.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'N/A'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="p-3 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <CheckSquare className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-gray-400 font-extrabold mb-0.5">Status</div>
                <div className="flex items-center gap-2">
                  <div className={`w-2.5 h-2.5 rounded-full ${
                    meeting.status === 'completed' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 
                    meeting.status === 'in-progress' ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.4)]' :
                    meeting.status === 'cancelled' ? 'bg-red-500' : 'bg-gray-400'
                  }`} />
                  <span className="text-sm font-bold text-gray-800 dark:text-gray-200 capitalize tracking-tight">{meeting.status}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="p-3 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <MapPin className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-gray-400 font-extrabold mb-0.5">Venue</div>
                <div className="text-sm font-bold text-gray-800 dark:text-gray-200 truncate max-w-[140px]" title={meeting.venue || 'TBD'}>
                  {meeting.venue || 'TBD'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="p-3 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700">
                <Info className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-gray-400 font-extrabold mb-0.5">Reference</div>
                <div className="text-sm font-bold text-gray-800 dark:text-gray-200 tracking-tight">{meeting.reference}</div>
              </div>
            </div>
          </div>

          <div className="space-y-10">
            <section>
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <span className="w-6 h-[2px] bg-teal-500 rounded-full"></span>
                Meeting Summary
              </h3>
              <div className="bg-[#FAF9F5]/50 dark:bg-gray-900/20 rounded-2xl p-6 border border-gray-100 dark:border-gray-800">
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-base font-medium">
                  {meeting.summary || "No summary provided."}
                </p>
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <span className="w-6 h-[2px] bg-blue-500 rounded-full"></span>
                  Meeting Agendas ({filteredAgendas.length})
                </h3>
              </div>
              <div className="space-y-4">
                {filteredAgendas.map((ag, aIdx) => {
                  const aid = ag.id || String(aIdx);
                  const expanded = !!expandedAgendaIds[aid];
                  return (
                    <div key={aid} className="group bg-[var(--theme-surface)] dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden transition-all hover:border-gray-300 dark:hover:border-gray-600 shadow-sm">
                      <button
                        onClick={() => toggleAgenda(aid)}
                        className="w-full flex items-center justify-between p-5 text-left transition-colors hover:bg-[#FAF9F5]/50 dark:hover:bg-gray-900/30"
                      >
                        <div className="flex items-center gap-4">
                          <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F0EEE6] dark:bg-gray-700 text-sm font-black text-gray-500 dark:text-gray-400">
                            {aIdx + 1}
                          </span>
                          <span className="text-lg font-extrabold text-gray-800 dark:text-gray-200 tracking-tight">
                            {ag.title || "Untitled Agenda Item"}
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-[#FAF9F5] dark:bg-gray-900 text-gray-400 transition-transform group-hover:scale-110">
                          {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                        </div>
                      </button>
                      
                      {expanded && (
                        <div className="p-6 pt-0 border-t border-gray-50 dark:border-gray-750">
                          <div className="space-y-6 pt-6">
                            {[
                              { label: "Comments", value: ag.comments, id: "comments" },
                              { label: "Discussion", value: ag.discussion, id: "discussion" },
                              { label: "Responses", value: ag.responses, id: "responses" },
                              { label: "Resolution", value: ag.resolution, id: "resolution" }
                            ].map((section) => section.value && (
                              <div key={section.id} className="space-y-3">
                                <button
                                  onClick={() => toggleSection(aid, section.id)}
                                  className="flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-widest hover:text-teal-500 transition-colors"
                                >
                                  <div className={`w-1.5 h-1.5 rounded-full ${isSectionExpanded(aid, section.id) ? 'bg-teal-500' : 'bg-gray-300'}`} />
                                  {section.label}
                                </button>
                                {isSectionExpanded(aid, section.id) && (
                                  <div className="prose prose-sm dark:prose-invert max-w-none bg-[#FAF9F5] dark:bg-gray-900/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800">
                                    <ReactQuill
                                      value={section.value}
                                      readOnly={true}
                                      theme="bubble"
                                      className="details-quill"
                                    />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <span className="w-6 h-[2px] bg-red-500 rounded-full"></span>
                  Action Items ({visibleActionItems.length})
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleActionItems.map((ai, idx) => (
                  <div key={ai.id || idx} className="bg-[var(--theme-surface)] dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all border-l-4 border-l-teal-500">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] font-black uppercase tracking-widest text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/30 px-2 py-1 rounded">
                        Priority: {ai.priority}
                      </span>
                      <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded ${
                        ai.status === 'completed' ? 'bg-green-100 text-green-700' : 
                        ai.status === 'in-progress' ? 'bg-blue-100 text-blue-700' : 'bg-[#F0EEE6] text-gray-700'
                      }`}>
                        {ai.status}
                      </span>
                    </div>
                    <p className="text-gray-800 dark:text-gray-200 font-bold mb-4 leading-snug">
                      {ai.description}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-gray-50 dark:border-gray-750">
                      <div className="flex -space-x-2">
                        {(ai.assignees || []).map((a: any, i: number) => (
                          <UserAvatar 
                            key={i} 
                            name={a.name} 
                            avatar={a.avatar ? getAvatarUrl(a.avatar) : undefined} 
                            size="xs" 
                            className="ring-2 ring-white dark:ring-slate-800"
                          />
                        ))}
                      </div>
                      <div className="text-[11px] font-bold text-gray-400">
                        Due: {ai.deadline ? new Date(ai.deadline).toLocaleDateString() : 'No date'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <span className="w-6 h-[2px] bg-amber-500 rounded-full"></span>
                  Required Documents ({meeting.documents?.length || 0})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {meeting.documents?.map((doc, idx) => (
                  <div key={doc.id || idx} className="bg-amber-50/50 dark:bg-gray-900/30 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-5 group transition-all hover:bg-amber-50 dark:hover:bg-gray-900/50">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-lg text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                        <FileText className="w-5 h-5" />
                      </div>
                      <span className="font-extrabold text-gray-800 dark:text-gray-200 tracking-tight">{doc.title}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-4 line-clamp-2">
                      {doc.description || "No description provided."}
                    </p>
                    {doc.attachments && doc.attachments.length > 0 && (
                      <div className="space-y-2">
                        {doc.attachments.map((fid, fidx) => (
                          <button
                            key={fid}
                            onClick={() => handleDownloadAttachment(fid, fidx)}
                            className="w-full flex items-center justify-between p-2 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-xl text-[11px] font-bold text-gray-600 dark:text-gray-300 border border-amber-100/50 hover:border-amber-300 transition-colors shadow-sm"
                          >
                            <span className="pr-4 truncate">{fileNameById[fid] || `Attachment ${fidx + 1}`}</span>
                            <Download className="w-3.5 h-3.5 flex-shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Attendance Sections moved to the bottom */}
            <section className="pt-6 border-t border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between bg-[var(--theme-surface)] dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-6">
                  <div className="flex -space-x-3">
                    {(() => {
                      const userMap = new Map<string, User>();
                      (meeting.attendees || []).forEach((u) => userMap.set(u.id, u));
                      (meeting.alsoInAttendance || []).forEach((u) => userMap.set(u.id, u));
                      groupUsers.forEach((u) => userMap.set(u.id, u));
                      const combined = Array.from(userMap.values());
                      
                      return (
                        <>
                          {combined.slice(0, 8).map((u, i) => (
                            <UserAvatar 
                              key={u.id}
                              name={u.name}
                              avatar={u.avatar ? getAvatarUrl(u.avatar) : undefined}
                              size="md"
                              className="-ml-3 first:ml-0 ring-4 ring-white dark:ring-slate-800 shadow-sm"
                            />
                          ))}
                          {combined.length > 8 && (
                            <div className="h-10 w-10 rounded-full bg-[#F0EEE6] dark:bg-slate-700 border-4 border-white dark:border-slate-800 flex items-center justify-center text-[10px] font-black text-slate-500 z-0 shadow-sm -ml-3">
                              +{combined.length - 8}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <div>
                    <div className="text-base font-extrabold text-gray-900 dark:text-white leading-tight">
                      {(() => {
                        const ids = new Set([
                          ...(meeting.attendees?.map(u => u.id) || []),
                          ...(meeting.alsoInAttendance?.map(u => u.id) || []),
                          ...groupUsers.map(u => u.id)
                        ]);
                        return ids.size;
                      })()} Participants
                    </div>
                    <div className="text-xs text-gray-500 font-bold uppercase tracking-wide mt-0.5">
                      Assigned to {meeting.groups?.length || 0} Groups
                    </div>
                  </div>
                </div>

                {(isSuperAdmin || myRole === "owner" || myRole === "admin" || myRole === "editor") && (
                  <button
                    onClick={() => setIsAttendanceModalOpen(true)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-teal-50 hover:bg-teal-100 dark:bg-teal-900/20 dark:hover:bg-teal-900/40 text-teal-700 dark:text-teal-400 rounded-xl transition-all text-sm font-black shadow-none hover:shadow-sm ring-1 ring-teal-200/50 dark:ring-teal-800/50"
                  >
                    <UserIcon className="w-4 h-4" />
                    Manage Attendance
                  </button>
                )}
              </div>
            </section>

            {(meeting.status === "in-progress" || meeting.status === "completed") && (
              <section className="pt-4 pb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-2">
                    <span className="w-6 h-[2px] bg-green-500 rounded-full"></span>
                    Attendance Overview
                  </h3>
                </div>
                <div className="bg-[var(--theme-surface)] dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl p-6 shadow-sm">
                  <AttendanceList meetingId={meeting.id} meeting={meeting} />
                </div>
              </section>
            )}
          </div>
        </div>
      </div>

      {isAttendanceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--theme-surface)] dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col border border-gray-200 dark:border-gray-800 animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Manage Attendance</h2>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Status Tracking for Participants</p>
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
                disabled={isAttendanceSaving || Object.keys(attendancePendingUpdates).length === 0}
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
  onUpdate?: (updates: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => void;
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
  records.forEach(r => { if (r.userId) statusByUser[r.userId] = r.status; });

  const handleStageUpdate = (userId: string, status: string) => {
    if (onUpdate) {
      onUpdate(prev => ({ ...prev, [userId]: status }));
    }
  };

  if (combinedIds.length === 0)
    return <div className="text-center py-4 text-gray-500 font-bold">No participants found</div>;

  const canEdit = meeting.status === "in-progress";
  const isScheduled = meeting.status === "scheduled";

  return (
    <div className="flex flex-col h-full">
      <div className={`grid grid-cols-1 p-6 ${forModal ? 'gap-4' : 'md:grid-cols-2 lg:grid-cols-3 gap-3'}`}>
        {combinedIds.map((uid) => {
          const u = userMap.get(uid);
          const currentStatus = statusByUser[uid] || "absent";
          const status = pendingUpdates[uid] || currentStatus;
          const color =
            status === "present" ? "bg-green-500" :
            status === "late" ? "bg-yellow-500" :
            status === "excused" ? "bg-blue-500" : "bg-gray-400";

          return (
            <div key={uid} className={`flex items-center justify-between p-4 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm transition-all ${forModal ? 'hover:shadow-md' : ''}`}>
              <div className="flex items-center gap-4 min-w-0">
                <div className="relative">
                  <UserAvatar 
                    name={u?.name} 
                    avatar={u?.avatar ? getAvatarUrl(u.avatar) : undefined} 
                    size="md" 
                  />
                  {! (forModal && isScheduled) && (
                    <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-gray-800 shadow-sm ${color}`} />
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
                    { id: 'present', label: 'P', color: 'text-green-600 dark:text-green-400 bg-[var(--theme-surface)] dark:bg-gray-800 shadow-sm' },
                    { id: 'absent', label: 'A', color: 'text-gray-500 dark:text-gray-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50' },
                    { id: 'late', label: 'L', color: 'text-yellow-600 dark:text-yellow-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50' },
                    { id: 'excused', label: 'E', color: 'text-blue-600 dark:text-blue-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50' }
                  ].map((opt) => {
                    const isActive = status === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => handleStageUpdate(uid, opt.id)}
                        className={`w-8 h-8 flex items-center justify-center rounded-lg text-[10px] font-black transition-all ${
                          isActive ? opt.color : 'text-gray-400 dark:text-gray-500 hover:bg-[var(--theme-surface)]/30 dark:hover:bg-gray-800/30'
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
