import React, { useEffect, useState, useCallback } from "react";
import { User, Meeting } from "../types";
import PageLoader from "../components/Common/PageLoader";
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
  initialMode?: "view" | "edit";
}

export const MeetingDetails: React.FC<MeetingDetailsProps> = ({
  meetingId,
  users,
  onBack,
  initialMode = "view",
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

  if (loading) return <PageLoader />;
  if (!meeting) return <div>Meeting not found.</div>;

  return (
    <MeetingFormBase
      title={meeting.title}
      breadcrumbs={[
        { label: "Operations" },
        { label: "Meetings", href: "/meetings" },
        { label: meeting.reference || "Meeting", href: `/meetings/${meeting.id}` },
        ...(initialMode === "edit" ? [{ label: "Edit" }] : [])
      ]}
      users={users}
      onSave={handleUpdate}
      onCancel={() => onBack()}
      loading={loading}
      initialMode={initialMode}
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
  );
};
