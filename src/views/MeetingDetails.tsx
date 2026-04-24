import React, { useEffect, useState, useCallback } from "react";
import { User, Meeting } from "../types";
import AppLoader from "../components/Common/Loader";
import { toast } from "react-hot-toast";
import { SubmitHandler } from "react-hook-form";
import {
  MeetingFormBase,
  MeetingFormInput,
} from "../components/Meetings/MeetingFormBase";
import { authFetch } from "../services/api";
import { ControlPanel } from "../components/Common/ControlPanel";

interface MeetingDetailsProps {
  meetingId: string;
  users: User[];
  onBack: () => void;
}

export const MeetingDetails: React.FC<MeetingDetailsProps> = ({
  meetingId,
  users,
  onBack,
}) => {
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const isAdmin =
    window.localStorage.getItem("token") &&
    (() => {
      try {
        const u = JSON.parse(
          atob((localStorage.getItem("token") || "").split(".")[1] || "")
        );
        return Boolean(u.isSuperAdmin);
      } catch {
        return false;
      }
    })();

  // MeetingFormBase manages its own form state; we'll provide defaults when editing

  // Fetch meeting with robust error handling to avoid JSON parse errors
  const fetchMeeting = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch(`/api/meetings/${meetingId}`);
      const contentType = res.headers.get("content-type") || "";

      if (!res.ok) {
        // console.error("Failed to fetch meeting:", res.status, text);
        toast.error("Failed to fetch meeting");
        setMeeting(null);
        return;
      }

      if (!contentType.includes("application/json")) {
        // console.error("Expected JSON but received:", text);
        toast.error("Unexpected response from server");
        setMeeting(null);
        return;
      }

      const data = (await res.json()) as Meeting;
      setMeeting(data);
    } catch {
      toast.error("Failed to fetch meeting");
      setMeeting(null);
    } finally {
      setLoading(false);
    }
  }, [meetingId]);

  useEffect(() => {
    // Use the safe fetch helper
    fetchMeeting();
  }, [fetchMeeting]);

  const handleUpdate: SubmitHandler<MeetingFormInput> = async (data) => {
    // console.log("Updating meeting with data:", data);
    setLoading(true);
    try {
      // Prepare attendees and actionItems for backend — sanitize to avoid passing Prisma-only fields
      const payload = {
        ...data,
        attendees: Array.isArray(data.attendees) ? data.attendees : [],
        actionItems: (data.actionItems || []).map((item) => ({
          id: item.id,
          description: item.description,
          priority: item.priority,
          status: item.status,
          progress: item.progress ?? 0,
          remarks: item.remarks || "",
          actionTaken: item.actionTaken || "",
          attachments: item.attachments || [],
          deadline:
            item.deadline instanceof Date
              ? item.deadline.toISOString()
              : item.deadline,
          assigneeIds: Array.isArray(item.assigneeIds) ? item.assigneeIds : [],
        })),
        documents: (data.documents || []).map((d) => ({
          id: d.id,
          title: d.title,
          description: d.description || "",
          attachments: Array.isArray(d.attachments) ? d.attachments : [],
        })),
      };
      // Map form groupIds -> Prisma nested set for update (narrowly typed)
      const formGroupIds = (data as MeetingFormInput & { groupIds?: string[] })
        .groupIds;
      if (Array.isArray(formGroupIds) && formGroupIds.length > 0) {
        (payload as unknown as { groups?: { set: { id: string }[] } }).groups =
          {
            set: formGroupIds.map((g) => ({ id: g })),
          };
        // remove raw groupIds from payload
        delete (payload as unknown as Record<string, unknown>).groupIds;
      }
      const res = await authFetch(`/api/meetings/${meetingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        // console.error("Update failed:", res.status, text);
        throw new Error("Update failed");
      }

      // Safely parse JSON only if content-type is JSON; otherwise re-fetch the meeting
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const updatedMeeting = await res.json();
        setMeeting(updatedMeeting);
      } else {
        // Backend returned HTML or empty body (possibly a redirect). Re-fetch the meeting.
        await fetchMeeting();
      }
      toast.success("Meeting updated successfully");
      // after successful update return to details page
      onBack();
    } catch {
      // console.log("This is the error in update", error);
      toast.error("Failed to update meeting");
    } finally {
      setLoading(false);
    }
  };

  // Delete handled on the page view. Removed from inline details component.

  if (loading) return <AppLoader />;
  if (!meeting) return <div>Meeting not found.</div>;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel 
        title={meeting.title}
        breadcrumbs={[
          { label: "Meetings", href: "/meetings" },
          { label: "Edit Meeting" }
        ]}
      />

      <div className="flex-1 overflow-y-auto p-4 sm:p-8">
        <div className="max-w-5xl mx-auto bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="p-6 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center gap-3">
              {meeting?.department?.name && (
                <span className="px-2 py-0.5 bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 text-[10px] font-black uppercase tracking-widest rounded-[3px]">
                  {meeting.department.name}
                </span>
              )}
              <h2 className="text-[14px] font-black text-slate-400 uppercase tracking-widest">
                Meeting Editor
              </h2>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-[4px] text-[12px] font-bold text-slate-500 hover:bg-slate-50 transition-colors"
            >
              Back
            </button>
          </div>
          <div className="p-8">

      <div className="mb-8">
      <MeetingFormBase
        users={users}
        onSave={handleUpdate}
        onCancel={() => onBack()}
        loading={loading}
        defaultValues={
          meeting
            ? {
                id: meeting.id,
                title: meeting.title,
                departmentId: meeting.departmentId || meeting.department?.id,
                startTime: meeting.startTime
                  ? new Date(meeting.startTime)
                  : undefined,
                endTime: meeting.endTime
                  ? new Date(meeting.endTime)
                  : undefined,
                venue: meeting.venue,
                reference: meeting.reference,
                summary: meeting.summary,
                status: meeting.status,
                attendees: meeting.attendees?.map((u) => u.id) || [],
                alsoInAttendance:
                  meeting.alsoInAttendance?.map((u) => u.id) || [],
                actionItems:
                  meeting.actionItems?.map((ai) => ({
                    id: ai.id,
                    description: ai.description,
                    assigneeIds: Array.isArray(ai.assignees)
                      ? ai.assignees.map((a) => a.id)
                      : [],
                    deadline: ai.deadline ? new Date(ai.deadline) : new Date(),
                    priority: ai.priority || "medium",
                    progress: ai.progress ?? 0,
                    remarks: ai.remarks || "",
                    actionTaken: ai.actionTaken || "",
                    attachments: ai.attachments || [],
                    status: ai.status || "not-started",
                  })) || [],
                groupIds: meeting.groups?.map((g) => g.id) || [],
                agendas:
                  meeting.agendas?.map((ag) => ({
                    id: ag.id,
                    title: ag.title || "",
                    comments: ag.comments || "",
                    discussion: ag.discussion || "",
                    responses: ag.responses || "",
                    resolution: ag.resolution || "",
                  })) || [],

                documents:
                  meeting.documents?.map((d) => ({
                    id: d.id,
                    title: d.title || "",
                    description: d.description || "",
                    attachments: Array.isArray(d.attachments)
                      ? d.attachments
                      : [],
                  })) || [],
              }
            : undefined
        }
      />
      </div>

        {isAdmin && (
          <div className="mt-12 p-8 bg-slate-50/50 dark:bg-slate-900/50 rounded-[6px] border border-slate-100 dark:border-slate-800 flex flex-wrap gap-6 items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-[12px] font-black text-slate-900 dark:text-white tracking-widest uppercase">Meeting Reports</h4>
              <p className="text-[11px] font-bold text-slate-400">Generate and download official meeting documentation.</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={async () => {
                  try {
                    const res = await authFetch(
                      `/api/meetings-reports/${meetingId}/preview`
                    );
                    if (!res.ok) throw new Error("Preview failed");
                    const data = await res.json();
                    const tab = window.open();
                    if (tab) {
                      tab.document.write(data.html);
                      tab.document.title = `Preview - ${
                        meeting?.title || "Meeting"
                      }`;
                    }
                  } catch {
                    toast.error("Failed to generate preview");
                  }
                }}
                className="px-6 py-2 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all shadow-sm"
              >
                Show Preview
              </button>

              <button
                onClick={async () => {
                  try {
                    const res = await authFetch(
                      `/api/meetings-reports/${meetingId}/download`
                    );
                    if (!res.ok) throw new Error("Download failed");
                    const blob = await res.blob();
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `meeting-${meeting?.reference || meetingId}.docx`;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    window.URL.revokeObjectURL(url);
                  } catch {
                    toast.error("Failed to download report");
                  }
                }}
                className="px-6 py-2 bg-teal-600 text-white rounded-[4px] text-[13px] font-bold hover:bg-teal-700 transition-all shadow-md"
              >
                Generate Word Report
              </button>
            </div>
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
};
