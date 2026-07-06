import React from "react";
import { ActionItem } from "../../types";
import { mockUsers } from "../../data/mockData";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../../hooks/useAuth";
import ReactQuill from "react-quill";
import { Input, Button, Select as AntSelect, Slider, Checkbox, DatePicker, Upload } from "antd";
import dayjs from "dayjs";
import { FormSheet } from "../Common/FormSheet";
import {
  FormGrid,
  FormField,
} from "../Common/FormFields";

const actionItemSchema = z.object({
  description: z.string().min(1, { message: "Description is required" }),
  assigneeIds: z
    .array(z.string())
    .min(1, { message: "At least one assignee is required" }),
  deadline: z.string().min(1, { message: "Deadline is required" }),
  startDate: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "critical"]),
  progress: z.number().min(0).max(100),
  location: z.string().optional(),
  parentId: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  recurring: z.object({
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"]),
    interval: z.number().min(1),
  }).optional(),
  remarks: z.string().optional(),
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
  const [remarksExpanded, setRemarksExpanded] = React.useState(false);
  const { user } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    control,
    setValue,
  } = useForm<ActionItemFormSchema>({
    resolver: zodResolver(actionItemSchema),
    defaultValues: {
      description: actionItem?.description || "",
      assigneeIds: actionItem?.assignees?.map((a) => a.id) || [],
      deadline: actionItem?.deadline || "",
      startDate: actionItem?.startDate || "",
      priority: actionItem?.priority || "medium",
      progress: actionItem?.progress ?? 0,
      location: actionItem?.location || "",
      parentId: actionItem?.parentId || "",
      tagIds: actionItem?.tags?.map(t => t.id) || [],
      remarks: actionItem?.remarks || "",
      actionTaken: actionItem?.actionTaken || "",
      attachments: actionItem?.attachments || [],
    },
  });

  const progress = watch("progress");
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  const isAdmin = isSuperAdmin;
  const isEditor = false;
  const currentUserId = (user as unknown as { id?: string })?.id;
  const isAssignee = Boolean(
    (actionItem?.assignees || []).some((u) => u.id === currentUserId)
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

  const actions = (
    <div className="flex items-center gap-2">
      <Button
        type="primary"
        onClick={handleSubmit(onSubmit)}
        disabled={isViewer}
        style={{ backgroundColor: 'var(--color-primary)' }}
      >
        {actionItem ? "Save" : "Create"}
      </Button>
      <Button onClick={onCancel}>
        Discard
      </Button>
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
          <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Task Description</label>
          <Input
            {...register("description")}
            placeholder="e.g. Update documentation"
            readOnly={!isAdmin}
            size="small"
            className="text-xs"
            style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Assignees</label>
            <Controller
              name="assigneeIds"
              control={control}
              render={({ field }) => (
                <AntSelect
                  mode="multiple"
                  {...field}
                  disabled={!isAdmin}
                  options={mockUsers.map((u) => ({ value: u.id, label: u.name }))}
                  placeholder="Select assignees"
                  size="small"
                  className="text-xs"
                  style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
                />
              )}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Start Date</label>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  showTime
                  value={field.value ? dayjs(field.value) : null}
                  onChange={(date) => field.onChange(date ? date.toISOString() : null)}
                  disabled={!isAdmin}
                  className="w-full text-xs"
                  size="small"
                  style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
                />
              )}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Deadline</label>
            <Controller
              name="deadline"
              control={control}
              render={({ field }) => (
                <DatePicker
                  showTime
                  value={field.value ? dayjs(field.value) : null}
                  onChange={(date) => field.onChange(date ? date.toISOString() : null)}
                  disabled={!isAdmin}
                  className="w-full text-xs"
                  size="small"
                  style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
                />
              )}
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Priority</label>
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
                    style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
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
              <label htmlFor="recurring-toggle" className="text-[10px] font-medium text-slate-500">
                Recurring
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Location</label>
            <Input
              {...register("location")}
              placeholder="e.g. Office / Remote"
              readOnly={!isAdmin}
              size="small"
              className="text-xs"
              style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Parent Task ID</label>
            <Input
              {...register("parentId")}
              placeholder="Parent task reference"
              readOnly={!isAdmin}
              size="small"
              className="text-xs"
              style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Progress ({progress}%)</label>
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
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Frequency</label>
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
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Interval</label>
              <Input
                type="number"
                {...register("recurring.interval", { valueAsNumber: true })}
                min={1}
                size="small"
                className="text-xs"
                style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Tags</label>
            <Controller
              name="tagIds"
              control={control}
              render={({ field }) => (
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: "1", name: "High Risk" },
                    { id: "2", name: "NIST-Phase 1" },
                    { id: "3", name: "Urgent" },
                  ].map((t) => (
                    <Button
                      key={t.id}
                      type={(field.value || []).includes(t.id) ? "primary" : "default"}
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
                    >
                      {t.name}
                    </Button>
                  ))}
                </div>
              )}
            />
          </div>

          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Progress ({progress}%)</label>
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

        {actionItem && (
          <div className={`pt-2 border-t border-slate-100 dark:border-slate-800 ${(!actionItem.subtasks || actionItem.subtasks.length === 0) ? 'min-h-[40px]' : ''}`}>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Checklist / Sub-tasks</h3>
            <div className={`space-y-2 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg ${(!actionItem.subtasks || actionItem.subtasks.length === 0) ? 'py-2' : ''}`}>
              {actionItem.subtasks?.map(st => (
                <div key={st.id} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-slate-800 last:border-0 group">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={st.status === 'completed'}
                      onChange={(e) => {
                        onSave({ id: st.id, status: e.target.checked ? 'completed' : 'in-progress' });
                      }}
                    />
                    <span className={st.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-700 dark:text-gray-300'}>
                      {st.description}
                    </span>
                  </div>
                  <span className="text-[9px] bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded uppercase font-bold text-slate-600 dark:text-slate-400">
                    {st.status}
                  </span>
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
                  style={{ borderColor: 'var(--border-input)', borderRadius: '4px' }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newSubtask.trim()) {
                        onSave({ description: newSubtask, parentId: actionItem.id, status: 'not-started', progress: 0 });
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
                      onSave({ description: newSubtask, parentId: actionItem.id, status: 'not-started', progress: 0 });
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Action Taken</label>
              <Controller
                name="actionTaken"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <div 
                      className={`bg-[var(--theme-surface)] dark:bg-gray-900 rounded border border-[var(--border-input)] text-xs overflow-hidden transition-all duration-200 ${actionTakenExpanded ? 'min-h-[200px]' : 'min-h-[60px]'}`}
                      onClick={() => !actionTakenExpanded && setActionTakenExpanded(true)}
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

            <div>
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Remarks</label>
              <Controller
                name="remarks"
                control={control}
                render={({ field }) => (
                  <div className="relative">
                    <div 
                      className={`bg-[var(--theme-surface)] dark:bg-gray-900 rounded border border-[var(--border-input)] text-xs overflow-hidden transition-all duration-200 ${remarksExpanded ? 'min-h-[200px]' : 'min-h-[60px]'}`}
                      onClick={() => !remarksExpanded && setRemarksExpanded(true)}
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
                    {!remarksExpanded && field.value && (
                      <button
                        type="button"
                        onClick={() => setRemarksExpanded(true)}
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
              <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Attachments</label>
              <Upload
                multiple
                disabled={isViewer}
              >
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
