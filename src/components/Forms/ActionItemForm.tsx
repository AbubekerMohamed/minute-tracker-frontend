import React from "react";
import { ActionItem } from "../../types";
import { mockUsers } from "../../data/mockData";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../../hooks/useAuth";
import ReactQuill from "react-quill";
import { FormSheet } from "../Common/FormSheet";
import {
  FormGrid,
  FormField,
  MinimalInput,
  MinimalSelect,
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
  const { user } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    control,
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
      <button
        onClick={handleSubmit(onSubmit)}
        className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 shadow-sm transition-all"
        disabled={isViewer}
      >
        {actionItem ? "Save" : "Create"}
      </button>
      <button
        onClick={onCancel}
        className="px-4 py-1.5 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-600 rounded-[4px] text-[13px] font-bold hover:bg-slate-50 transition-colors"
      >
        Discard
      </button>
    </div>
  );

  return (
    <FormSheet
      title={actionItem ? actionItem.description : "New Task"}
      actions={actions}
      pipeline={pipeline}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 p-8 sm:p-12">
        <div className="mb-10">
           <FormField label="Task Description" error={errors.description?.message} labelClassName="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
             <MinimalInput
               {...register("description")}
               placeholder="e.g. Update documentation"
               readOnly={!isAdmin}
               className="text-xl font-bold"
             />
           </FormField>
        </div>

        <FormGrid className="gap-x-12 gap-y-8">
          <div className="space-y-8">
            <FormField label="Assignees" error={errors.assigneeIds?.message} labelClassName="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
              <MinimalSelect
                multiple
                {...register("assigneeIds")}
                disabled={!isAdmin}
                className="h-32 no-scrollbar border-b border-slate-200 dark:border-slate-700"
              >
                {mockUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </MinimalSelect>
            </FormField>

            <div className="grid grid-cols-2 gap-6">
              <FormField label="Start Date" labelClassName="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
                <MinimalInput
                  type="datetime-local"
                  {...register("startDate")}
                  disabled={!isAdmin}
                />
              </FormField>

              <FormField label="Deadline" error={errors.deadline?.message} labelClassName="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
                <MinimalInput
                  type="datetime-local"
                  {...register("deadline")}
                  disabled={!isAdmin}
                />
              </FormField>
            </div>
          </div>

          <div className="space-y-8">
            <FormField label="Priority & Tags" labelClassName="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
              <div className="space-y-4">
                <Controller
                  name="priority"
                  control={control}
                  render={({ field }) => (
                    <div className="flex items-center gap-1">
                      {["low", "medium", "high", "critical"].map((p, i) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => isAdmin && field.onChange(p)}
                          className={`h-6 w-6 flex items-center justify-center transition-colors ${
                            i <= ["low", "medium", "high", "critical"].indexOf(field.value)
                              ? "text-yellow-400"
                              : "text-slate-200 dark:text-slate-700"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                      <span className="ml-2 text-[11px] font-black text-slate-500 uppercase tracking-tight">{field.value}</span>
                    </div>
                  )}
                />
                <Controller
                  name="tagIds"
                  control={control}
                  render={({ field }) => (
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: "1", name: "High Risk", color: "#ef4444" },
                        { id: "2", name: "NIST-Phase 1", color: "#3b82f6" },
                        { id: "3", name: "Urgent", color: "#f59e0b" },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const current = field.value || [];
                            if (current.includes(t.id)) {
                              field.onChange(current.filter((id) => id !== t.id));
                            } else {
                              field.onChange([...current, t.id]);
                            }
                          }}
                          className={`px-2 py-0.5 rounded-[3px] text-[9px] font-black uppercase transition-all ${
                            (field.value || []).includes(t.id)
                              ? "ring-2 ring-offset-1 ring-slate-400 scale-105"
                              : "opacity-40"
                          }`}
                          style={{ backgroundColor: t.color, color: "white" }}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  )}
                />
              </div>
            </FormField>

            <FormField label={`Progress (${progress}%)`} labelClassName="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">
              <div className="space-y-3">
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  {...register("progress", { valueAsNumber: true })}
                  className="w-full accent-[var(--color-primary)] cursor-pointer h-1.5 rounded-full bg-slate-100 dark:bg-slate-700 appearance-none"
                  disabled={isViewer || (actionItem?.subtasks?.length ?? 0) > 0}
                />
                <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-1 overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] transition-all duration-500" style={{width: `${progress}%`}} />
                </div>
              </div>
            </FormField>
          </div>

          <div className="md:col-span-2 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-lg mt-4">
            <div className="flex items-center gap-2 mb-3">
              <input 
                type="checkbox" 
                id="recurring-toggle"
                className="rounded border-gray-300"
                checked={!!watch("recurring")}
                onChange={(e) => {
                  if (e.target.checked) {
                    setValue("recurring", { frequency: "weekly", interval: 1 });
                  } else {
                    setValue("recurring", undefined);
                  }
                }}
              />
              <label htmlFor="recurring-toggle" className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Make this a Recurring Task
              </label>
            </div>
            {watch("recurring") && (
              <div className="grid grid-cols-2 gap-4 ml-6 animate-in slide-in-from-top-2">
                <FormField label="Frequency">
                  <MinimalSelect {...register("recurring.frequency")}>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </MinimalSelect>
                </FormField>
                <FormField label="Interval">
                  <MinimalInput 
                    type="number" 
                    {...register("recurring.interval", { valueAsNumber: true })} 
                    min={1} 
                  />
                </FormField>
              </div>
            )}
          </div>
        </FormGrid>

        {actionItem && (
          <div className="mt-8 border-t border-gray-100 dark:border-gray-800 pt-6">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Checklist / Sub-tasks</h3>
            <div className="space-y-3 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-lg">
              {actionItem.subtasks?.map(st => (
                <div key={st.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-100 dark:border-gray-800 last:border-0 group">
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      checked={st.status === 'completed'} 
                      onChange={(e) => {
                        onSave({ id: st.id, status: e.target.checked ? 'completed' : 'in-progress' });
                      }}
                      className="rounded border-gray-300 h-3.5 w-3.5 text-[var(--color-primary)]" 
                    />
                    <span className={st.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-700 dark:text-gray-300'}>
                      {st.description}
                    </span>
                  </div>
                  <span className="text-[9px] bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded uppercase font-bold text-gray-600 dark:text-gray-400">
                    {st.status}
                  </span>
                </div>
              ))}
              <div className="flex items-center gap-2 mt-4 pt-2 border-t border-gray-100 dark:border-gray-800">
                <input 
                  type="text" 
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  placeholder="Quick add sub-task..."
                  className="flex-1 text-xs bg-transparent border-none focus:ring-0 p-0 text-gray-700 dark:text-gray-300"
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
                <button 
                  type="button"
                  className="text-[10px] text-white bg-[var(--color-primary)] px-2 py-0.5 rounded font-bold hover:opacity-90 transition-opacity"
                  onClick={() => {
                    if (newSubtask.trim()) {
                      onSave({ description: newSubtask, parentId: actionItem.id, status: 'not-started', progress: 0 });
                      setNewSubtask("");
                    }
                  }}
                >
                  ADD
                </button>
              </div>
            </div>
          </div>
        )}

        {(isEditor || isAdmin || isAssignee) && (
          <div className="mt-12 space-y-8">
            <div>
              <label className="text-sm font-medium text-[var(--text-label)] block mb-2">
                Action Taken
              </label>
              <Controller
                name="actionTaken"
                control={control}
                render={({ field }) => (
                  <ReactQuill
                    value={field.value || ""}
                    onChange={(v: string) => !isViewer && field.onChange(v)}
                    modules={quillModules}
                    formats={quillFormats}
                    readOnly={isViewer}
                    className="bg-white dark:bg-gray-900 rounded border border-[var(--border-input)]"
                  />
                )}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-[var(--text-label)] block mb-2">
                Remarks
              </label>
              <Controller
                name="remarks"
                control={control}
                render={({ field }) => (
                  <ReactQuill
                    value={field.value || ""}
                    onChange={(v: string) => !isViewer && field.onChange(v)}
                    modules={quillModules}
                    formats={quillFormats}
                    readOnly={isViewer}
                    className="bg-white dark:bg-gray-900 rounded border border-[var(--border-input)]"
                  />
                )}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-[var(--text-label)] block mb-2">
                Attachments
              </label>
              <input
                type="file"
                multiple
                {...register("attachments")}
                className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-[var(--color-primary)] file:text-white hover:file:opacity-90 cursor-pointer"
                disabled={isViewer}
              />
            </div>
          </div>
        )}
      </form>
    </FormSheet>
  );
};
