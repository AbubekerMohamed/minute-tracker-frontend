import React from "react";
import Select, { MultiValue } from "react-select";
import { useForm } from "react-hook-form";
import { Input, Button, Select as AntSelect } from "antd";
import {
  FormGrid,
  FormField,
} from "../Common/FormFields";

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
      className="bg-[var(--sheet-bg)] p-8 rounded-lg shadow-[var(--sheet-shadow)] border border-[var(--border-input)] max-w-2xl w-full"
    >
      <h3 className="text-xl font-bold mb-8 text-gray-900 dark:text-white border-b border-[var(--border-input)] pb-2">
        {title}
      </h3>
      <div className="space-y-8">
        <FormGrid>
          <FormField label="Department Name">
            <Input
              placeholder="e.g. Finance"
              {...register("name", { required: true })}
            />
          </FormField>
          <FormField label="Members Role">
            <AntSelect
              value={role}
              onChange={(value) =>
                setValue("role", value as DepartmentMemberRole)
              }
              options={[
                { value: "admin", label: "Admin" },
                { value: "editor", label: "Editor" },
                { value: "viewer", label: "Viewer" },
              ]}
            />
          </FormField>
        </FormGrid>

        <FormField label="Select Members">
          <Select
            isMulti
            classNamePrefix="react-select"
            placeholder="Search users..."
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
            styles={{
              control: (base) => ({
                ...base,
                border: "none",
                borderBottom: "1px solid var(--border-input)",
                borderRadius: 0,
                boxShadow: "none",
                backgroundColor: "transparent",
                "&:hover": {
                  borderBottom: "1px solid var(--color-primary)",
                },
              }),
            }}
          />
        </FormField>

        <div className="flex items-center gap-2 pt-6 border-t border-[var(--border-input)]">
          <Button
            type="primary"
            htmlType="submit"
            disabled={!!loading}
          >
            {submitButtonText}
          </Button>
          <Button
            type="default"
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
};
