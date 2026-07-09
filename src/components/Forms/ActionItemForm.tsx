import React from "react";
import { ActionItem } from "../../types";
import { mockUsers } from "../../data/mockData";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../../hooks/useAuth";
import ReactQuill from "react-quill-new";
import {
  Input,
  Button,
  Select as AntSelect,
  Slider,
  Checkbox,
  DatePicker,
  Upload,
} from "antd";
import dayjs from "dayjs";
import { FormSheet } from "../Common/FormSheet";

const actionItemSchema = z.object({
  description: z.string().min(1, { message: "Description is required" }),
  assigneeIds: z
    .array(z.string())
    .min(1, { message: "At least one assignee is required" }),
  deadline: z.string().min(1, { message: "Deadline is required" }),
  priority: z.enum(["low", "medium", "high", "critical"]),
  progress: z.number().min(0).max(100),
  location: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  dependencyIds: z.array(z.string()).optional(),
  recurring: z
    .object({
      frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
      interval: z.number().min(1),
    })
    .optional(),
  actionTaken: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});
type ActionItemFormSchema = z.infer<typeof actionItemSchema>;

interface ActionItemFormProps {
  actionItem?: ActionItem;
  onSave: (actionItem: Partial<ActionItem>) => void;
  onCancel: () => void;
}

export const ActionItemForm: React.FC<ActionItemFormProps> = ({
  actionItem,
  onSave,
  onCancel,
}) => {
  const [newSubtask, setNewSubtask] = React.useState("");
  const [actionTakenExpanded, setActionTakenExpanded] = React.useState(false);
  const [availableTags, setAvailableTags] = React.useState<{ id: string; name: string; color: string }[]>([]);
  const { user } = useAuth();

  React.useEffect(() => {
    const fetchTags = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/tags", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setAvailableTags(data);
        }
      } catch (error) {
        console.error("Failed to fetch tags:", error);
      }
    };
    fetchTags();
  }, []);
  const { register, handleSubmit, watch, control, setValue } =
    useForm<ActionItemFormSchema>({
      resolver: zodResolver(actionItemSchema),
      defaultValues: {
        description: actionItem?.description || "",
        assigneeIds: actionItem?.assignees?.map((a) => a.id) || [],
        deadline: actionItem?.deadline || "",
        priority: actionItem?.priority || "medium",
        progress: actionItem?.progress ?? 0,
        location: actionItem?.location || "",
        tagIds: actionItem?.tags?.map((t) => t.id) || [],
        dependencyIds: actionItem?.dependencies?.map((d) => d.fromId) || [],
        actionTaken: actionItem?.actionTaken || "",
        attachments: actionItem?.attachments || [],
      },
    });

  const progress = watch("progress");
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );
  const isAdmin = isSuperAdmin;
  const isEditor = false;
  const currentUserId = (user as unknown as { id?: string })?.id;
  const isAssignee = Boolean(
    (actionItem?.assignees || []).some((u) => u.id === currentUserId),
  );
  const canEditQuill = isAdmin || isAssignee;
  const isViewer = !canEditQuill;

  const quillModules = {
    toolbar: canEditQuill
      ? [
          ["bold", "italic", "underline", "strike"],
          [{ header: 1 }, { header: 2 }],
          ["blockquote", "code-block"],
          [{ list: "ordered" }, { list: "bullet" }],
          ["link"],
        ]
      : false,
  } as const;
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

  const onSubmit = (data: ActionItemFormSchema) => {
    const assignees = mockUsers.filter((u) => data.assigneeIds.includes(u.id));
    if (!assignees.length) return;
    onSave({
      ...data,
      assignees,
      status:
        data.progress === 100
          ? "completed"
          : data.progress > 0
            ? "in-progress"
            : "not-started",
    });
  };

  const pipeline = [
    {
      id: "not-started",
      label: "Not Started",
      isActive: actionItem?.status === "not-started" || !actionItem,
      isCompleted: ["in-progress", "completed"].includes(
        actionItem?.status || "",
      ),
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

  const actions = (
    <div className="flex items-center gap-2">
      <Button
        type="primary"
        onClick={handleSubmit(onSubmit)}
        disabled={isViewer}
        style={{ backgroundColor: "var(--color-primary)" }}
      >
        {actionItem ? "Save" : "Create"}
      </Button>
      <Button onClick={onCancel}>Discard</Button>
    </div>
  );

  return (
    <FormSheet
      title={actionItem ? actionItem.description : "New Task"}
      actions={actions}
      pipeline={pipeline}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3 p-3">
        <div>
          <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
            Task Description
          </label>
          <Input
            {...register("description")}
            placeholder="e.g. Update documentation"
            readOnly={!isAdmin}
            size="small"
            className="text-xs"
            style={{ borderColor: "var(--border-input)", borderRadius: "4px" }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Assignees
            </label>
            <Controller
              name="assigneeIds"
              control={control}
              render={({ field }) => (
                <AntSelect
                  mode="multiple"
                  {...field}
                  disabled={!isAdmin}
                  options={mockUsers.map((u) => ({
                    value: u.id,
                    label: u.name,
                  }))}
                  placeholder="Select assignees"
                  size="small"
                  className="text-xs"
                  style={{
                    borderColor: "var(--border-input)",
                    borderRadius: "4px",
                  }}
                />
              )}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Deadline
            </label>
            <Controller
              name="deadline"
              control={control}
              render={({ field }) => (
                <DatePicker
                  showTime
                  value={field.value ? dayjs(field.value) : null}
                  onChange={(date) =>
                    field.onChange(date ? date.toISOString() : null)
                  }
                  disabled={!isAdmin}
                  className="w-full text-xs"
                  size="small"
                  style={{
                    borderColor: "var(--border-input)",
                    borderRadius: "4px",
                  }}
                />
              )}
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
                Priority
              </label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <AntSelect
                    {...field}
                    disabled={!isAdmin}
                    options={[
                      { value: "low", label: "Low" },
                      { value: "medium", label: "Medium" },
                      { value: "high", label: "High" },
                      { value: "critical", label: "Critical" },
                    ]}
                    size="small"
                    className="text-xs"
                    style={{
                      borderColor: "var(--border-input)",
                      borderRadius: "4px",
                      padding: "4px 8px",
                    }}
                  />
                )}
              />
            </div>
            <div className="flex items-center gap-1 pb-1">
              <Checkbox
                id="recurring-toggle"
                checked={!!watch("recurring")}
                onChange={(e) => {
                  if (e.target.checked) {
                    setValue("recurring", { frequency: "weekly", interval: 1 });
                  } else {
                    setValue("recurring", undefined);
                  }
                }}
              />
              <label
                htmlFor="recurring-toggle"
                className="text-[10px] font-medium text-slate-500"
              >
                Recurring
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Location
            </label>
            <Controller
              name="location"
              control={control}
              render={({ field }) => (
                <div className="flex gap-2">
                  <AntSelect
                    {...field}
                    disabled={!isAdmin}
                    placeholder="Select or type location"
                    size="small"
                    className="text-xs flex-1"
                    style={{
                      borderColor: "var(--border-input)",
                      borderRadius: "4px",
                    }}
                    options={[
                      { value: "Office", label: "Office" },
                      { value: "Remote", label: "Remote" },
                      { value: "Hybrid", label: "Hybrid" },
                      { value: "On-site", label: "On-site" },
                      { value: "Client Office", label: "Client Office" },
                      { value: "Field", label: "Field" },
                    ]}
                    mode="tags"
                    maxTagCount={1}
                  />
                </div>
              )}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Progress ({progress}%)
            </label>
            <Controller
              name="progress"
              control={control}
              render={({ field }) => (
                <Slider
                  {...field}
                  min={0}
                  max={100}
                  disabled={isViewer || (actionItem?.subtasks?.length ?? 0) > 0}
                />
              )}
            />
          </div>
        </div>

        {watch("recurring") && (
          <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-top-2">
            <div>
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
                Frequency
              </label>
              <Controller
                name="recurring.frequency"
                control={control}
                render={({ field }) => (
                  <AntSelect
                    {...field}
                    options={[
                      { value: "daily", label: "Daily" },
                      { value: "weekly", label: "Weekly" },
                      { value: "monthly", label: "Monthly" },
                      { value: "yearly", label: "Yearly" },
                    ]}
                    size="small"
                    className="text-xs"
                  />
                )}
              />
            </div>
            <div>
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
                Interval
              </label>
              <Input
                type="number"
                {...register("recurring.interval", { valueAsNumber: true })}
                min={1}
                size="small"
                className="text-xs"
                style={{
                  borderColor: "var(--border-input)",
                  borderRadius: "4px",
                }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Tags
            </label>
            <Controller
              name="tagIds"
              control={control}
              render={({ field }) => (
                <div className="flex flex-wrap gap-1">
                  {availableTags.length > 0 ? (
                    availableTags.map((t) => (
                      <Button
                        key={t.id}
                        type={
                          (field.value || []).includes(t.id)
                            ? "primary"
                            : "default"
                        }
                        size="small"
                        onClick={() => {
                          const current = field.value || [];
                          if (current.includes(t.id)) {
                            field.onChange(current.filter((id) => id !== t.id));
                          } else {
                            field.onChange([...current, t.id]);
                          }
                        }}
                        className="text-[10px]"
                        style={{
                          backgroundColor: (field.value || []).includes(t.id) ? t.color : undefined,
                          borderColor: t.color,
                        }}
                      >
                        {t.name}
                      </Button>
                    ))
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">No tags available. Create tags in Settings.</span>
                  )}
                </div>
              )}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Dependencies
            </label>
            <Controller
              name="dependencyIds"
              control={control}
              render={({ field }) => (
                <AntSelect
                  mode="multiple"
                  {...field}
                  disabled={!isAdmin}
                  placeholder="Select dependent tasks"
                  size="small"
                  className="text-xs w-full"
                  style={{
                    borderColor: "var(--border-input)",
                    borderRadius: "4px",
                  }}
                  filterOption={(input, option) =>
                    (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                  }
                />
              )}
            />
          </div>
        </div>

        {actionItem && (
          <div
            className={`pt-2 border-t border-slate-100 dark:border-slate-800 ${!actionItem.subtasks || actionItem.subtasks.length === 0 ? "min-h-[40px]" : ""}`}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Checklist / Sub-tasks
              </h3>
              {actionItem.subtasks && actionItem.subtasks.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-24 bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                    <div
                      className="bg-emerald-500 h-1.5 rounded-full transition-all duration-300"
                      style={{
                        width: `${(actionItem.subtasks.filter(st => st.status === "completed").length / actionItem.subtasks.length) * 100}%`
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-500">
                    {actionItem.subtasks.filter(st => st.status === "completed").length}/{actionItem.subtasks.length}
                  </span>
                </div>
              )}
            </div>
            <div
              className={`space-y-2 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg ${!actionItem.subtasks || actionItem.subtasks.length === 0 ? "py-2" : ""}`}
            >
              {actionItem.subtasks?.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0 group hover:bg-slate-100 dark:hover:bg-slate-800/50 rounded px-2 -mx-2 transition-colors"
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <Checkbox
                      checked={st.status === "completed"}
                      onChange={(e) => {
                        onSave({
                          id: st.id,
                          status: e.target.checked
                            ? "completed"
                            : "in-progress",
                        });
                      }}
                    />
                    <span
                      className={`truncate ${
                        st.status === "completed"
                          ? "line-through text-gray-400"
                          : "text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {st.description}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold ${
                        st.status === "completed"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                          : st.status === "in-progress"
                          ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                          : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400"
                      }`}
                    >
                      {st.status.replace("-", " ")}
                    </span>
                    {isAdmin && (
                      <Button
                        type="text"
                        size="small"
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 h-5 w-5 flex items-center justify-center text-slate-400 hover:text-red-500"
                        onClick={() => {
                          onSave({
                            id: st.id,
                            deleted: true,
                          });
                        }}
                      >
                        ×
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Input
                  type="text"
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  placeholder="Quick add sub-task..."
                  size="small"
                  className="text-xs"
                  style={{
                    borderColor: "var(--border-input)",
                    borderRadius: "4px",
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (newSubtask.trim()) {
                        onSave({
                          description: newSubtask,
                          parentId: actionItem.id,
                          status: "not-started",
                          progress: 0,
                        });
                        setNewSubtask("");
                      }
                    }
                  }}
                />
                <Button
                  type="primary"
                  size="small"
                  onClick={() => {
                    if (newSubtask.trim()) {
                      onSave({
                        description: newSubtask,
                        parentId: actionItem.id,
                        status: "not-started",
                        progress: 0,
                      });
                      setNewSubtask("");
                    }
                  }}
                >
                  ADD
                </Button>
              </div>
            </div>
          </div>
        )}

        {(isEditor || isAdmin || isAssignee) && (
          <div className="grid grid-cols-1 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
                Action Taken
              </label>
              <Controller
                name="actionTaken"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <div
                      className={`bg-[var(--theme-surface)] dark:bg-gray-900 rounded border border-[var(--border-input)] text-xs overflow-hidden transition-all duration-200 ${actionTakenExpanded ? "min-h-[200px]" : "min-h-[60px]"}`}
                      onClick={() =>
                        !actionTakenExpanded && setActionTakenExpanded(true)
                      }
                    >
                      <ReactQuill
                        value={field.value || ""}
                        onChange={(v: string) => !isViewer && field.onChange(v)}
                        modules={quillModules}
                        formats={quillFormats}
                        readOnly={isViewer}
                        className="text-xs"
                      />
                    </div>
                    {!actionTakenExpanded && field.value && (
                      <button
                        type="button"
                        onClick={() => setActionTakenExpanded(true)}
                        className="absolute bottom-2 right-2 text-[10px] text-slate-400 hover:text-slate-600"
                      >
                        Expand
                      </button>
                    )}
                  </div>
                )}
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
                Attachments
              </label>
              <Upload multiple disabled={isViewer}>
                <Button type="default" icon={<span>📎</span>} size="small">
                  Select Files
                </Button>
              </Upload>
            </div>
          </div>
        )}
      </form>
    </FormSheet>
  );
};
