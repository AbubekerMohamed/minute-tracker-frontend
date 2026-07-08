import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ActionItem } from "../types";
import {
  User,
  Calendar,
  Edit3,
  Tag,
  Gauge,
  ListTodo,
  CalendarCheck,
} from "lucide-react";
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
  Tag as AntdTag,
} from "antd";
import { CommentsPanel } from "../components/ActionItems/CommentsPanel";

const getStatusTag = (status: string) => {
  const statusConfig: Record<string, { color: string; label: string }> = {
    "not-started": { color: "default", label: "Not Started" },
    "in-progress": { color: "processing", label: "In Progress" },
    completed: { color: "success", label: "Completed" },
    overdue: { color: "error", label: "Overdue" },
  };

  const config = statusConfig[status.toLowerCase()] || {
    color: "default",
    label: status,
  };
  return (
    <AntdTag
      color={config.color}
      className="uppercase font-bold text-[10px] tracking-wider py-0.5 px-2"
    >
      {config.label}
    </AntdTag>
  );
};

export const ActionItemDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [actionItem, setActionItem] = useState<ActionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const [formValues, setFormValues] = useState({
    description: "",
    priority: "medium",
    deadline: "",
    location: "",
    progress: 0,
    remarks: "",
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

  useEffect(() => {
    // if URL has ?edit=1 or ?edit=true start in edit mode
    const e = searchParams.get("edit");
    setEditing(e === "1" || e === "true");
  }, [searchParams]);

  const progressRaw = Number(actionItem?.progress ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  useEffect(() => {
    if (actionItem) {
      setFormValues({
        description: actionItem.description || "",
        priority: actionItem.priority || "medium",
        deadline: actionItem.deadline
          ? new Date(actionItem.deadline).toISOString().slice(0, 16)
          : "",
        location: actionItem.location || "",
        progress: progressPercent,
        remarks: actionItem.remarks || "",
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

  const leftActions = editing ? (
    <>
      <Button
        type="primary"
        htmlType="submit"
        form="action-item-form"
        disabled={loading}
        size="small"
        style={{ backgroundColor: "var(--color-primary)" }}
      >
        Save
      </Button>
      <Button
        onClick={() => {
          setEditing(false);
          navigate(`/tasks/${actionItem.id}`);
        }}
        size="small"
      >
        Discard
      </Button>
    </>
  ) : (
    <Button onClick={() => setEditing(true)} size="small">
      Edit
    </Button>
  );

  const getStatusFromProgress = (progressVal: number) => {
    if (progressVal === 0) return "not-started";
    if (progressVal === 100) return "completed";
    return "in-progress";
  };

  const handleUpdate = async (data: any) => {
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
        navigate(`/tasks/${actionItem.id}`);
      } else {
        toast.error("Failed to update task");
      }
    } catch {
      toast.error("Failed to update task");
    }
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

  const smartButtons = actionItem.meetingId ? (
    <button
      onClick={() => navigate(`/meetings/${actionItem.meetingId}`)}
      className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all"
      title="View Meeting"
      type="button"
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
          const computedStatus = getStatusFromProgress(formValues.progress);
          handleUpdate({
            description: formValues.description,
            priority: formValues.priority,
            deadline: formValues.deadline
              ? new Date(formValues.deadline).toISOString()
              : null,
            location: formValues.location,
            progress: formValues.progress / 100,
            remarks: formValues.remarks,
            actionTaken: formValues.actionTaken,
            status: computedStatus,
          });
        }}
        className="flex-1 overflow-hidden flex flex-col"
      >
        <FormSheet
          title={null as any}
          actions={leftActions}
          pipeline={pipeline}
          smartButtons={smartButtons}
        >
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Left Column: Primary Content (Description, Remarks, Action Taken, Attachments) */}
              <div className="md:col-span-2 space-y-4">
                {/* Task Description */}
                <div className="bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                    Task Description
                  </label>
                  {editing ? (
                    <Input
                      value={formValues.description}
                      onChange={(e) =>
                        setFormValues((prev) => ({
                          ...prev,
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

                {/* Remarks */}
                <div>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Remarks
                  </h4>
                  {editing ? (
                    <Input.TextArea
                      value={formValues.remarks}
                      onChange={(e) =>
                        setFormValues((prev) => ({
                          ...prev,
                          remarks: e.target.value,
                        }))
                      }
                      placeholder="Add remarks..."
                      size="small"
                      className="text-xs w-full"
                      rows={4}
                    />
                  ) : (
                    <div
                      className="prose prose-xs dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-xs bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm"
                      dangerouslySetInnerHTML={{
                        __html: actionItem.remarks || "<em>No remarks</em>",
                      }}
                    />
                  )}
                </div>

                {/* Action Taken */}
                <div>
                  <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Action Taken
                  </h4>
                  {editing ? (
                    <Input.TextArea
                      value={formValues.actionTaken}
                      onChange={(e) =>
                        setFormValues((prev) => ({
                          ...prev,
                          actionTaken: e.target.value,
                        }))
                      }
                      placeholder="Describe actions taken..."
                      size="small"
                      className="text-xs w-full"
                      rows={4}
                    />
                  ) : (
                    <div
                      className="prose prose-xs dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-xs bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm"
                      dangerouslySetInnerHTML={{
                        __html:
                          actionItem.actionTaken ||
                          "<em>No action taken recorded</em>",
                      }}
                    />
                  )}
                </div>

                {/* Attachments */}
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
                          {actionItem.attachments?.map((att, i) => (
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

              {/* Right Column: Metadata Sidebar (Priority, Deadline, Location, Progress, Assignees, Tags) */}
              <div className="space-y-4 bg-slate-50/50 dark:bg-slate-800/30 p-4 rounded-lg border border-slate-100 dark:border-slate-800/60 h-fit shadow-sm">
                {/* Priority */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Priority
                  </label>
                  {editing ? (
                    <AntSelect
                      value={formValues.priority}
                      onChange={(val) =>
                        setFormValues((prev) => ({ ...prev, priority: val }))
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

                {/* Deadline */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Deadline
                  </label>
                  {editing ? (
                    <Input
                      type="datetime-local"
                      value={formValues.deadline}
                      onChange={(e) =>
                        setFormValues((prev) => ({
                          ...prev,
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

                {/* Location */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Location
                  </label>
                  {editing ? (
                    <Input
                      value={formValues.location}
                      onChange={(e) =>
                        setFormValues((prev) => ({
                          ...prev,
                          location: e.target.value,
                        }))
                      }
                      placeholder="e.g. Office / Remote"
                      size="small"
                      className="text-xs w-full"
                    />
                  ) : (
                    <span className="text-xs text-slate-700 dark:text-slate-300 py-1 block font-medium">
                      {actionItem.location || "N/A"}
                    </span>
                  )}
                </div>

                {/* Progress */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">
                    Progress
                  </label>
                  {editing ? (
                    <div className="flex items-center gap-3">
                      <Slider
                        value={formValues.progress}
                        onChange={(val) =>
                          setFormValues((prev) => ({ ...prev, progress: val }))
                        }
                        min={0}
                        max={100}
                        className="flex-1"
                        style={{ marginBottom: 0 }}
                      />
                      <InputNumber
                        value={formValues.progress}
                        onChange={(val) =>
                          setFormValues((prev) => ({
                            ...prev,
                            progress: val || 0,
                          }))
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
                          className={`h-full transition-all duration-1000 ease-out ${
                            actionItem.status === "completed"
                              ? "bg-emerald-500"
                              : "bg-[var(--color-primary)]"
                          }`}
                          style={{ width: `${progressPercent}%` }}
                        ></div>
                      </div>
                      <span className="text-[12px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {progressPercent}%
                      </span>
                    </div>
                  )}
                </div>

                {/* Assignees */}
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

                {/* Tags */}
                {actionItem.tags && actionItem.tags.length > 0 && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">
                      Tags
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {actionItem.tags?.map((t) => (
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
              </div>

              {/* Footer metadata */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-[10px] text-slate-400 md:col-span-3">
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

              {/* FEAT-4: Comments / activity log */}
              <div className="md:col-span-3 bg-white dark:bg-slate-900/40 p-4 rounded-lg border border-slate-100 dark:border-slate-800 shadow-sm">
                <CommentsPanel actionItemId={actionItem.id} />
              </div>
            </div>
          </div>
        </FormSheet>
      </form>
    </div>
  );
};
