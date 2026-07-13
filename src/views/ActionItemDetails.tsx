import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ActionItem } from "../types";
import { CalendarCheck } from "lucide-react";
import PageLoader from "../components/Common/PageLoader";
import { authFetch } from "../services/api";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";
import { FormSheet } from "../components/Common/FormSheet";
import {
  Input,
  Button,
  Select as AntSelect,
  Slider,
  Upload,
  InputNumber,
} from "antd";
import { CommentsPanel } from "../components/ActionItems/CommentsPanel";
import { DependencyGraph } from "../components/ActionItems/DependencyGraph";
import { AIBreakdownSection } from "../components/ActionItems/AIBreakdownSection";
import { useAuth } from "../hooks/useAuth";
import useDeptRole from "../hooks/useDeptRole";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

const quillToolbar = [
  ["bold", "italic", "underline", "strike"],
  [{ header: 1 }, { header: 2 }],
  ["blockquote", "code-block"],
  [{ list: "ordered" }, { list: "bullet" }],
  ["link"],
];
const quillFormats = [
  "header",
  "bold",
  "italic",
  "underline",
  "strike",
  "blockquote",
  "code-block",
  "list",
  "bullet",
  "link",
];

export const ActionItemDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [actionItem, setActionItem] = useState<ActionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [aiLimitedAccessEnabled, setAiLimitedAccessEnabled] = useState(false);

  const { user } = useAuth();
  const { getMyRole } = useDeptRole();
  const [deptRole, setDeptRole] = useState<string | undefined>(undefined);

  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );

  const [formValues, setFormValues] = useState({
    description: "",
    priority: "medium",
    deadline: "",
    progress: 0,
    actionTaken: "",
    status: "not-started",
  });

  useEffect(() => {
    if (!id) return;
    authFetch(`/api/action-items/${id}`)
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => setActionItem(data))
      .finally(() => setLoading(false));
  }, [id]);

  // Resolve department role once the action item (and its meeting) is loaded
  useEffect(() => {
    let cancelled = false;
    const departmentId = (
      actionItem as unknown as { meeting?: { departmentId?: string } }
    )?.meeting?.departmentId;
    if (!departmentId) return;
    getMyRole(departmentId).then((role) => {
      if (!cancelled) setDeptRole(role);
    });
    return () => {
      cancelled = true;
    };
  }, [actionItem, getMyRole]);

  useEffect(() => {
    const e = searchParams.get("edit");
    setEditing(e === "1" || e === "true");
  }, [searchParams]);

  // Fetch global AI settings (non-fatal — defaults to false / unrestricted)
  useEffect(() => {
    authFetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data)
          setAiLimitedAccessEnabled(data.aiLimitedAccessEnabled ?? false);
      })
      .catch(() => {});
  }, []);

  const progressRaw = Number(actionItem?.progress ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  // Permission derivation — must be after actionItem and deptRole are available
  const isAdmin = isSuperAdmin || deptRole === "admin" || deptRole === "owner";
  const isAssignee = Boolean(
    user?.id && actionItem?.assignees?.some((a) => a.id === user.id),
  );
  // Assignees can only edit action taken + progress; admins can edit everything
  const canEditActionTaken = isAdmin || isAssignee;
  const canEditMeta = isAdmin; // description, priority, deadline

  useEffect(() => {
    if (actionItem) {
      setFormValues({
        description: actionItem.description || "",
        priority: actionItem.priority || "medium",
        deadline: actionItem.deadline
          ? new Date(actionItem.deadline).toISOString().slice(0, 16)
          : "",
        progress: progressPercent,
        actionTaken: actionItem.actionTaken || "",
        status: actionItem.status || "not-started",
      });
    }
  }, [actionItem, progressPercent]);

  if (loading) return <PageLoader />;
  if (!actionItem) return <div className="p-8">Not found</div>;

  const breadcrumbs = [
    { label: "Operations" },
    { label: "Tasks", href: "/tasks" },
    { label: actionItem.description || "Task Details" },
  ];

  const getStatusFromProgress = (p: number) => {
    if (p === 0) return "not-started";
    if (p === 100) return "completed";
    return "in-progress";
  };

  const handleUpdate = async (data: Record<string, unknown>) => {
    try {
      const res = await authFetch(`/api/action-items/${actionItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setActionItem(updated);
        toast.success("Task updated");
        setEditing(false);
      } else {
        toast.error("Failed to update task");
      }
    } catch {
      toast.error("Failed to update task");
    }
  };

  const handleBreakdownUpdate = (updated: ActionItem) => {
    setActionItem(updated);
  };

  const currentStatus = editing
    ? getStatusFromProgress(formValues.progress)
    : getStatusFromProgress(progressPercent);

  const pipeline = [
    {
      id: "not-started",
      label: "Not Started",
      isActive: currentStatus === "not-started",
      isCompleted: ["in-progress", "completed"].includes(currentStatus),
    },
    {
      id: "in-progress",
      label: "In Progress",
      isActive: currentStatus === "in-progress",
      isCompleted: currentStatus === "completed",
    },
    {
      id: "completed",
      label: "Completed",
      isActive: currentStatus === "completed",
      isCompleted: false,
    },
  ];

  const leftActions = editing ? (
    <>
      <Button
        type="primary"
        htmlType="submit"
        form="action-item-form"
        size="small"
        style={{ backgroundColor: "var(--color-primary)" }}
      >
        Save
      </Button>
      <Button onClick={() => setEditing(false)} size="small">
        Discard
      </Button>
    </>
  ) : isAdmin || isAssignee ? (
    <Button onClick={() => setEditing(true)} size="small">
      Edit
    </Button>
  ) : null;

  const smartButtons = actionItem.meetingId ? (
    <button
      type="button"
      onClick={() => navigate(`/meetings/${actionItem.meetingId}`)}
      className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all"
      title="View Meeting"
    >
      <CalendarCheck className="w-3.5 h-3.5" />
      Meeting
    </button>
  ) : null;

  return (
    <div className="h-screen flex flex-col bg-[var(--form-bg)] overflow-hidden">
      <ControlPanel
        title="Tasks"
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
      />

      <form
        id="action-item-form"
        onSubmit={(e) => {
          e.preventDefault();
          const s = getStatusFromProgress(formValues.progress);
          // Build payload based on what the current user is allowed to change
          const payload: Record<string, unknown> = {
            progress: formValues.progress / 100,
            actionTaken: formValues.actionTaken,
            status: s,
          };
          if (canEditMeta) {
            payload.description = formValues.description;
            payload.priority = formValues.priority;
            payload.deadline = formValues.deadline
              ? new Date(formValues.deadline).toISOString()
              : null;
          }
          handleUpdate(payload);
        }}
        className="flex-1 overflow-hidden flex flex-col"
      >
        <FormSheet
          title={null as never}
          actions={leftActions}
          pipeline={pipeline}
          smartButtons={smartButtons}
        >
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Left column */}
              <div className="md:col-span-2 space-y-4">
                <div className="bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                    Task Description
                  </label>
                  {editing && canEditMeta ? (
                    <Input
                      value={formValues.description}
                      onChange={(e) =>
                        setFormValues((p) => ({
                          ...p,
                          description: e.target.value,
                        }))
                      }
                      placeholder="e.g. Update documentation"
                      size="small"
                      className="text-xs w-full"
                    />
                  ) : (
                    <span className="text-[14px] font-semibold text-slate-800 dark:text-slate-100 block">
                      {actionItem.description}
                    </span>
                  )}
                </div>

                {/* AI Task Breakdown — visible to assignees only */}
                {isAssignee && (
                  <AIBreakdownSection
                    actionItem={actionItem}
                    isAssignee={isAssignee}
                    aiLimitedAccessEnabled={aiLimitedAccessEnabled}
                    onBreakdownUpdate={handleBreakdownUpdate}
                  />
                )}

                <div>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Action Taken
                  </h4>
                  {editing && canEditActionTaken ? (
                    <div className="rounded-lg border border-slate-100 dark:border-slate-700 bg-white dark:bg-slate-900/40 overflow-hidden shadow-sm">
                      <ReactQuill
                        value={formValues.actionTaken}
                        onChange={(v: string) =>
                          setFormValues((p) => ({ ...p, actionTaken: v }))
                        }
                        modules={{ toolbar: quillToolbar }}
                        formats={quillFormats}
                        placeholder="Describe actions taken..."
                        className="text-xs [&_.ql-toolbar]:border-none [&_.ql-container]:border-none [&_.ql-editor]:min-h-[120px] [&_.ql-editor]:text-xs"
                      />
                    </div>
                  ) : (
                    <div
                      className="prose prose-xs dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-xs bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden"
                      dangerouslySetInnerHTML={{
                        __html:
                          actionItem.actionTaken ||
                          "<em>No action taken recorded</em>",
                      }}
                    />
                  )}
                </div>

                <div>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Attachments
                  </h4>
                  {editing ? (
                    <Upload multiple listType="text">
                      <Button size="small" icon={<span>📎</span>}>
                        Select Files
                      </Button>
                    </Upload>
                  ) : (
                    <div className="text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm">
                      {actionItem.attachments &&
                      actionItem.attachments.length > 0 ? (
                        <ul className="list-disc list-inside space-y-1">
                          {actionItem.attachments.map((att, i) => (
                            <li key={i}>{att}</li>
                          ))}
                        </ul>
                      ) : (
                        <em className="text-slate-400">No attachments</em>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right sidebar */}
              <div className="space-y-4 bg-slate-50/50 dark:bg-slate-800/30 p-4 rounded-lg border border-slate-100 dark:border-slate-800/60 h-fit shadow-sm">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Priority
                  </label>
                  {editing && canEditMeta ? (
                    <AntSelect
                      value={formValues.priority}
                      onChange={(val) =>
                        setFormValues((p) => ({ ...p, priority: val }))
                      }
                      size="small"
                      className="text-xs w-full"
                      options={[
                        { value: "low", label: "Low" },
                        { value: "medium", label: "Medium" },
                        { value: "high", label: "High" },
                        { value: "critical", label: "Critical" },
                      ]}
                    />
                  ) : (
                    <span className="text-xs text-slate-700 dark:text-slate-300 py-1 block uppercase font-semibold">
                      {actionItem.priority}
                    </span>
                  )}
                </div>

                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Deadline
                  </label>
                  {editing && canEditMeta ? (
                    <Input
                      type="datetime-local"
                      value={formValues.deadline}
                      onChange={(e) =>
                        setFormValues((p) => ({
                          ...p,
                          deadline: e.target.value,
                        }))
                      }
                      size="small"
                      className="text-xs w-full"
                    />
                  ) : (
                    <span className="text-xs text-slate-700 dark:text-slate-300 py-1 block font-medium">
                      {format(new Date(actionItem.deadline), "PPP")}
                    </span>
                  )}
                </div>

                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Progress
                  </label>
                  {editing && canEditActionTaken ? (
                    <div className="flex items-center gap-3">
                      <Slider
                        value={formValues.progress}
                        onChange={(val) =>
                          setFormValues((p) => ({ ...p, progress: val }))
                        }
                        min={0}
                        max={100}
                        className="flex-1"
                        style={{ marginBottom: 0 }}
                      />
                      <InputNumber
                        value={formValues.progress}
                        onChange={(val) =>
                          setFormValues((p) => ({ ...p, progress: val || 0 }))
                        }
                        min={0}
                        max={100}
                        size="small"
                        className="w-16"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-1000 ease-out ${actionItem.status === "completed" ? "bg-emerald-500" : "bg-[var(--color-primary)]"}`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <span className="text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {progressPercent}%
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                    Assignees
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {actionItem.assignees?.map((a, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-1.5 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-full border border-slate-100 dark:border-slate-800 shadow-sm"
                      >
                        <UserAvatar
                          name={a.name}
                          avatar={a.avatar ? getAvatarUrl(a.avatar) : undefined}
                          size="sm"
                        />
                        <span className="text-[12px] text-slate-700 dark:text-slate-300">
                          {a.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {actionItem.tags && actionItem.tags.length > 0 && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                      Tags
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {actionItem.tags.map((t) => (
                        <span
                          key={t.id}
                          className="px-2 py-0.5 rounded-[3px] text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase border border-slate-200 dark:border-slate-700"
                        >
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(actionItem.dependencies?.length > 0 ||
                  actionItem.dependedOnBy?.length > 0) && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                      Dependencies
                    </label>
                    <DependencyGraph actionItem={actionItem} />
                  </div>
                )}
              </div>

              {/* Comments / activity log */}
              <div className="md:col-span-3 bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm">
                <CommentsPanel actionItemId={actionItem.id} />
              </div>
              {/* Footer metadata */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 text-[8px] text-slate-400 md:col-span-3">
                {actionItem.createdBy?.name && (
                  <div>
                    Created by:{" "}
                    <span className="text-slate-600 dark:text-slate-300">
                      {actionItem.createdBy.name}
                    </span>
                  </div>
                )}
                <div>
                  Created:{" "}
                  <span className="text-slate-600 dark:text-slate-300">
                    {format(new Date(actionItem.createdAt), "PPP")}
                  </span>
                </div>
                <div>
                  Updated:{" "}
                  <span className="text-slate-600 dark:text-slate-300">
                    {format(new Date(actionItem.updatedAt), "PPP")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </FormSheet>
      </form>
    </div>
  );
};
