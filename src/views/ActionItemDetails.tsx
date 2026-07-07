import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ActionItem } from "../types";
import { User, Calendar, Edit3, Tag, Gauge, ListTodo, CalendarCheck } from "lucide-react";
import AppLoader from "../components/Common/Loader";
import { authFetch } from "../services/api";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";
import { FormSheet } from "../components/Common/FormSheet";
import { Input, Button, Select as AntSelect, Slider, Upload, InputNumber } from "antd";

export const ActionItemDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [actionItem, setActionItem] = useState<ActionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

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

  if (loading) return <AppLoader />;
  if (!actionItem) return <div className="p-8">Not found</div>;

  const progressRaw = Number(actionItem.progress ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  const breadcrumbs = [
    { label: "Operations" },
    { label: "Tasks", href: "/tasks" },
    { label: actionItem.description || "Task Details" }
  ];

  const leftActions = editing ? (
    <>
      <Button
        type="primary"
        htmlType="submit"
        form="action-item-form"
        disabled={loading}
        size="small"
        style={{ backgroundColor: 'var(--color-primary)' }}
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
    <Button
      onClick={() => setEditing(true)}
      size="small"
    >
      Edit
    </Button>
  );

  const pipeline = [
    {
      id: "not-started",
      label: "Not Started",
      isActive: actionItem?.status === "not-started" || !actionItem,
      isCompleted: ["in-progress", "completed"].includes(actionItem?.status || ""),
    },
    {
      id: "in-progress",
      label: "In Progress",
      isActive: actionItem?.status === "in-progress",
      isCompleted: actionItem?.status === "completed",
    },
    {
      id: "completed",
      label: "Completed",
      isActive: actionItem?.status === "completed",
      isCompleted: false,
    },
  ];

  const handleUpdate = async (data: any) => {
    try {
      const res = await authFetch(
        `/api/action-items/${actionItem.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );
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

  const smartButtons = actionItem.meetingId ? (
    <button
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

      <form id="action-item-form" onSubmit={(e) => {
        e.preventDefault();
        // Form submission will be handled by ActionItemForm
      }} className="flex-1 overflow-hidden flex flex-col">
        <FormSheet 
          title={null as any} 
          actions={leftActions} 
          pipeline={pipeline}
          smartButtons={smartButtons}
        >
          <div className="flex-1 overflow-y-auto p-3">
            <div className="space-y-3">
              {/* Basic Information Section - compact grid */}
              <div>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Task Description</label>
                    {editing ? (
                      <Input
                        defaultValue={actionItem.description}
                        placeholder="e.g. Update documentation"
                        size="small"
                        className="text-xs"
                      />
                    ) : (
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200 py-1 block">{actionItem.description}</span>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Priority</label>
                    {editing ? (
                      <AntSelect
                        defaultValue={actionItem.priority}
                        size="small"
                        className="text-xs"
                        style={{ padding: '4px 8px' }}
                        options={[
                          { value: "low", label: "Low" },
                          { value: "medium", label: "Medium" },
                          { value: "high", label: "High" },
                          { value: "critical", label: "Critical" },
                        ]}
                      />
                    ) : (
                      <span className="text-xs text-slate-600 dark:text-slate-400 py-1 block uppercase">{actionItem.priority}</span>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Deadline</label>
                    {editing ? (
                      <Input
                        type="datetime-local"
                        defaultValue={actionItem.deadline ? new Date(actionItem.deadline).toISOString().slice(0, 16) : ""}
                        size="small"
                        className="text-xs"
                      />
                    ) : (
                      <span className="text-xs text-slate-600 dark:text-slate-400 py-1 block">{format(new Date(actionItem.deadline), "PPP")}</span>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Location</label>
                    {editing ? (
                      <Input
                        defaultValue={actionItem.location || ""}
                        placeholder="e.g. Office / Remote"
                        size="small"
                        className="text-xs"
                      />
                    ) : (
                      <span className="text-xs text-slate-600 dark:text-slate-400 py-1 block">{actionItem.location || "N/A"}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress Section */}
              <div>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Progress</h3>
                {editing ? (
                  <div className="flex items-center gap-3">
                    <Slider
                      defaultValue={progressPercent}
                      min={0}
                      max={100}
                      className="flex-1"
                      style={{ marginBottom: 0 }}
                    />
                    <InputNumber
                      defaultValue={progressPercent}
                      min={0}
                      max={100}
                      size="small"
                      className="w-16"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-[#F0EEE6] dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-1000 ease-out ${
                          actionItem.status === "completed" ? "bg-emerald-500" : "bg-[var(--color-primary)]"
                        }`}
                        style={{ width: `${progressPercent}%` }}
                      ></div>
                    </div>
                    <span className="text-[12px] text-slate-500 tabular-nums">{progressPercent}%</span>
                  </div>
                )}
              </div>

              {/* Assignees Section */}
              <div>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Assignees</h3>
                <div className="flex flex-wrap gap-1.5">
                  {actionItem.assignees.map((a, i) => (
                    <div key={i} className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-100 dark:border-slate-700">
                      <UserAvatar name={a.name} avatar={a.avatar ? getAvatarUrl(a.avatar) : undefined} size="sm" />
                      <span className="text-[12px] text-slate-700 dark:text-slate-300">{a.name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tags Section */}
              {actionItem.tags && actionItem.tags.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {actionItem.tags.map(t => (
                      <span key={t.id} className="px-2 py-0.5 rounded-[3px] text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase">
                        {t.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Remarks and Action Taken Section */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="mb-3">
                  <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Remarks</h4>
                  {editing ? (
                    <Input.TextArea
                      defaultValue={actionItem.remarks || ""}
                      placeholder="Add remarks..."
                      size="small"
                      className="text-xs"
                      rows={3}
                    />
                  ) : (
                    <div
                      className="prose prose-xs dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-xs"
                      dangerouslySetInnerHTML={{ __html: actionItem.remarks || "<em>No remarks</em>" }}
                    />
                  )}
                </div>

                <div className="mb-3">
                  <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Action Taken</h4>
                  {editing ? (
                    <Input.TextArea
                      defaultValue={actionItem.actionTaken || ""}
                      placeholder="Describe actions taken..."
                      size="small"
                      className="text-xs"
                      rows={3}
                    />
                  ) : (
                    <div
                      className="prose prose-xs dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-xs"
                      dangerouslySetInnerHTML={{ __html: actionItem.actionTaken || "<em>No action taken recorded</em>" }}
                    />
                  )}
                </div>

                <div>
                  <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Attachments</h4>
                  {editing ? (
                    <Upload
                      multiple
                      listType="text"
                    >
                      <Button size="small" icon={<span>📎</span>}>
                        Select Files
                      </Button>
                    </Upload>
                  ) : (
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {actionItem.attachments && actionItem.attachments.length > 0 ? (
                        <ul className="list-disc list-inside">
                          {actionItem.attachments.map((att, i) => (
                            <li key={i}>{att}</li>
                          ))}
                        </ul>
                      ) : (
                        <em>No attachments</em>
                      )}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Footer metadata */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-4 text-[10px] text-slate-400">
                 <div>Created by: <span className="text-slate-600 dark:text-slate-300">{actionItem.createdBy?.name}</span></div>
                 <div>Created: <span className="text-slate-600 dark:text-slate-300">{format(new Date(actionItem.createdAt), "PPP")}</span></div>
                 <div>Updated: <span className="text-slate-600 dark:text-slate-300">{format(new Date(actionItem.updatedAt), "PPP")}</span></div>
              </div>
            </div>
          </div>
        </FormSheet>
      </form>
    </div>
  );
};
