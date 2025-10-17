import React from "react";
import { X, Calendar, User } from "lucide-react";
import { ActionItem } from "../../types";
import { mockUsers } from "../../data/mockData";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "../../hooks/useAuth";
import ReactQuill from "react-quill";

const actionItemSchema = z.object({
  description: z.string().min(1, { message: "Description is required" }),
  assigneeIds: z
    .array(z.string())
    .min(1, { message: "At least one assignee is required" }),
  deadline: z.string().min(1, { message: "Deadline is required" }),
  priority: z.enum(["low", "medium", "high", "critical"]),
  progress: z.number().min(0).max(100),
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
      priority: actionItem?.priority || "medium",
      progress: actionItem?.progress ?? 0,
      remarks: actionItem?.remarks || "",
      actionTaken: actionItem?.actionTaken || "",
      attachments: actionItem?.attachments || [],
    },
  });

  const progress = watch("progress");
  const selectedAssigneeIds = watch("assigneeIds");
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  // Without department context default to conservative permissions: only super-admins are admins here.
  const isAdmin = isSuperAdmin;
  const isEditor = false;
  const currentUserId = (user as unknown as { id?: string })?.id;
  const isAssignee = Boolean(
    (actionItem?.assignees || []).some((u) => u.id === currentUserId) ||
      (selectedAssigneeIds || []).includes(currentUserId || "")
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {actionItem ? "Edit Action Item" : "New Action Item"}
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 dark:text-gray-300 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description *
            </label>
            <input
              type="text"
              {...register("description")}
              className="w-full px-3 py-2 border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
              placeholder="Describe the action item..."
              readOnly={!isAdmin}
            />
            {errors.description && (
              <p className="text-red-500 text-xs mt-1 dark:text-red-500">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Assignees */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <User className="h-4 w-4 inline mr-1" />
              Assignees *
            </label>
            <select
              multiple
              {...register("assigneeIds")}
              className="w-full px-3 py-2 border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
              disabled={!isAdmin}
            >
              {mockUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            {errors.assigneeIds && (
              <p className="text-red-500 text-xs mt-1 dark:text-red-500">
                {errors.assigneeIds.message}
              </p>
            )}
            <span className="text-xs text-gray-500 dark:text-gray-300">
              Hold Ctrl/Cmd to select multiple
            </span>
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              <Calendar className="h-4 w-4 inline mr-1" />
              Deadline *
            </label>
            <input
              type="datetime-local"
              {...register("deadline")}
              className="w-full px-3 py-2 border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
              disabled={!isAdmin}
            />
            {errors.deadline && (
              <p className="text-red-500 text-xs mt-1 dark:text-red-500">
                {errors.deadline.message}
              </p>
            )}
          </div>

          {/* Priority & Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Priority
              </label>
              <select
                {...register("priority")}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
                disabled={!isAdmin}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Progress ({progress}%)
              </label>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                {...register("progress", { valueAsNumber: true })}
                className="w-full"
                disabled={isViewer}
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
              {errors.progress && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.progress.message}
                </p>
              )}
            </div>
          </div>

          {/* Editor-only fields: actionTaken, remarks */}
          {isEditor || isAdmin ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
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
                      className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                    />
                  )}
                />
                {errors.actionTaken && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.actionTaken.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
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
                      className="max-h-[50vh] pb-2 overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                    />
                  )}
                />
                {errors.remarks && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.remarks.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Attachments
                </label>
                <input
                  type="file"
                  multiple
                  {...register("attachments")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-transparent"
                  disabled={isViewer}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Upload files related to this action item
                </p>
                {errors.attachments && (
                  <p className="text-red-500 text-xs mt-1">
                    {errors.attachments.message}
                  </p>
                )}
              </div>
            </>
          ) : null}

          <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-teal-600 text-white dark:bg-teal-600 dark:text-white rounded-lg hover:bg-teal-700 transition-colors"
              disabled={isViewer}
            >
              {actionItem ? "Update" : "Create"} Action Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
