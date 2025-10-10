import React from "react";
import Select, { MultiValue } from "react-select";
import { useForm } from "react-hook-form";

type DepartmentMemberRole = "owner" | "admin" | "editor" | "viewer";

export type DepartmentFormInput = {
  name: string;
  members: string[]; // userIds
  role: DepartmentMemberRole; // role to apply to selected members
};

export const DepartmentForm: React.FC<{
  users: Array<{ id: string; name: string; email?: string }>;
  loading?: boolean;
  onSave: (values: DepartmentFormInput) => Promise<void> | void;
  onCancel: () => void;
  submitButtonText?: string;
  defaultValues?: Partial<DepartmentFormInput>;
  title?: string;
}> = ({
  users,
  loading,
  onSave,
  onCancel,
  submitButtonText = "Create",
  defaultValues,
  title = "Create Department",
}) => {
  const { register, handleSubmit, setValue, watch } =
    useForm<DepartmentFormInput>({
      defaultValues: {
        name: defaultValues?.name || "",
        members: defaultValues?.members || [],
        role: defaultValues?.role || "viewer",
      },
    });

  const members = watch("members");
  const role = watch("role");

  const onSubmit = async (data: DepartmentFormInput) => {
    await onSave(data);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white dark:bg-gray-800 p-4 rounded shadow max-w-xl w-full"
    >
      <h3 className="text-lg font-semibold mb-3">{title}</h3>
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium mb-1 dark:text-gray-300">
            Department Name
          </label>
          <input
            type="text"
            className="w-full border rounded px-3 py-2 dark:bg-gray-700 dark:text-gray-300"
            placeholder="Enter department name"
            {...register("name", { required: true })}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 dark:text-gray-300">
            Members
          </label>
          <Select
            isMulti
            classNamePrefix="react-select"
            placeholder="Select members to add"
            options={users.map((u) => ({
              value: u.id,
              label: u.email ? `${u.name} (${u.email})` : u.name,
            }))}
            value={users
              .filter((u) => (members || []).includes(u.id))
              .map((u) => ({
                value: u.id,
                label: u.email ? `${u.name} (${u.email})` : u.name,
              }))}
            onChange={(
              selected: MultiValue<{ value: string; label: string }>
            ) => {
              setValue(
                "members",
                selected.map((s) => s.value)
              );
            }}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 dark:text-gray-300">
            Default Role for Selected Members
          </label>
          <select
            className="border rounded px-2 py-2 dark:bg-gray-700 dark:text-gray-300"
            value={role}
            onChange={(e) =>
              setValue("role", e.target.value as DepartmentMemberRole)
            }
          >
            <option value="admin">admin</option>
            <option value="editor">editor</option>
            <option value="viewer">viewer</option>
          </select>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="submit"
            disabled={!!loading}
            className="px-4 py-2 rounded bg-teal-600 text-white disabled:opacity-50 dark:bg-teal-600 dark:text-white"
          >
            {submitButtonText}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded border dark:bg-gray-700 dark:text-gray-300"
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
};
