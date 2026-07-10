import React, { useEffect, useState } from "react";
import Select, { MultiValue } from "react-select";
import { useForm, Controller } from "react-hook-form";
import { Button, Input, Select as AntSelect } from "antd";
import { Trash2, UserPlus, Users, Building2, Loader2 } from "lucide-react";
import { UserAvatar } from "../Common/UserAvatar";
import { authFetch } from "../../services/api";

type DepartmentMemberRole = "admin" | "editor" | "viewer";

export type DepartmentFormInput = {
  name: string;
  /** User IDs for new members (create mode) */
  members: string[];
  /** Role applied to all new members in create mode */
  role: DepartmentMemberRole;
  /** Per-member role edits and removals (edit mode) */
  memberEdits?: MemberEdit[];
  /** New members to add in edit mode */
  newMembers?: { userId: string; role: DepartmentMemberRole }[];
};

export type MemberEdit = {
  userId: string;
  role: DepartmentMemberRole;
  remove?: boolean;
};

type ExistingMember = {
  user: { id: string; name: string; email?: string };
  role: string;
};

export const DepartmentForm: React.FC<{
  users: Array<{ id: string; name: string; email?: string }>;
  usersLoading?: boolean;
  loading?: boolean;
  isEditMode?: boolean;
  departmentId?: string; // required in edit mode to load existing members
  onSave: (values: DepartmentFormInput) => Promise<void> | void;
  onCancel: () => void;
  submitButtonText?: string;
  defaultValues?: Partial<DepartmentFormInput>;
  title?: string;
}> = ({
  users,
  usersLoading = false,
  loading,
  isEditMode = false,
  departmentId,
  onSave,
  onCancel,
  submitButtonText = "Create",
  defaultValues,
  title = "Create Department",
}) => {
  const {
    handleSubmit,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<DepartmentFormInput>({
    defaultValues: {
      name: defaultValues?.name ?? "",
      members: [],
      role: "viewer",
      memberEdits: [],
      newMembers: [],
    },
  });

  // ── Edit-mode: load existing members ──────────────────────────────────────
  const [existingMembers, setExistingMembers] = useState<ExistingMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  // Local editable copy of existing members (role changes + deletions)
  const [memberEdits, setMemberEdits] = useState<
    Array<{
      userId: string;
      name: string;
      email?: string;
      role: DepartmentMemberRole;
      markedForRemoval: boolean;
    }>
  >([]);
  // New members to add (edit mode)
  const [newMemberSelections, setNewMemberSelections] = useState<
    Array<{ userId: string; role: DepartmentMemberRole }>
  >([]);

  useEffect(() => {
    if (!isEditMode || !departmentId) return;
    setMembersLoading(true);
    authFetch(`/api/departments/${departmentId}/members`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data: ExistingMember[]) => {
        setExistingMembers(data);
        setMemberEdits(
          data.map((m) => ({
            userId: m.user.id,
            name: m.user.name,
            email: m.user.email,
            role: (m.role as DepartmentMemberRole) ?? "viewer",
            markedForRemoval: false,
          })),
        );
      })
      .catch(() => {})
      .finally(() => setMembersLoading(false));
  }, [isEditMode, departmentId]);

  // ── Create-mode watched fields ─────────────────────────────────────────────
  const createMembers = watch("members");
  const createRole = watch("role");

  const userOptions = users.map((u) => ({
    value: u.id,
    label: u.email ? `${u.name} (${u.email})` : u.name,
  }));

  // Users not already in the department (for the "add members" picker in edit mode)
  const existingIds = new Set(memberEdits.map((m) => m.userId));
  const addableUserOptions = userOptions.filter(
    (o) => !existingIds.has(o.value),
  );

  // Ids already picked for new members
  const newMemberIds = new Set(newMemberSelections.map((m) => m.userId));
  const pickableOptions = addableUserOptions.filter(
    (o) => !newMemberIds.has(o.value),
  );

  // ── Submit ─────────────────────────────────────────────────────────────────
  const onSubmit = async (data: DepartmentFormInput) => {
    if (isEditMode) {
      await onSave({
        name: data.name,
        members: [],
        role: "viewer",
        memberEdits: memberEdits.map((m) => ({
          userId: m.userId,
          role: m.role,
          remove: m.markedForRemoval,
        })),
        newMembers: newMemberSelections,
      });
    } else {
      await onSave({
        name: data.name,
        members: createMembers ?? [],
        role: createRole ?? "viewer",
      });
    }
  };

  const roleOptions: Array<{ value: DepartmentMemberRole; label: string }> = [
    { value: "admin", label: "Admin" },
    { value: "editor", label: "Editor" },
    { value: "viewer", label: "Viewer" },
  ];

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-[var(--sheet-bg)] rounded-xl shadow-2xl border border-[var(--border-input)] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-[var(--border-input)] flex items-center gap-3 shrink-0">
        <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
          <Building2 className="h-5 w-5 text-[var(--color-primary)]" />
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* ── Department Name ─────────────────────────────────────────────── */}
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
            Department Name <span className="text-rose-500">*</span>
          </label>
          <Controller
            name="name"
            control={control}
            rules={{ required: "Department name is required" }}
            render={({ field }) => (
              <Input
                {...field}
                placeholder="e.g. Finance"
                autoFocus
                status={errors.name ? "error" : ""}
                className="w-full text-[14px]"
              />
            )}
          />
          {errors.name && (
            <p className="text-rose-500 text-[11px] mt-1 font-medium">
              {errors.name.message}
            </p>
          )}
        </div>

        {/* ── CREATE MODE: members picker ──────────────────────────────────── */}
        {!isEditMode && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                  Default Role for New Members
                </label>
                <AntSelect
                  value={createRole}
                  onChange={(v) => setValue("role", v as DepartmentMemberRole)}
                  options={roleOptions}
                  className="w-full"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                Add Members{" "}
                <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              {usersLoading ? (
                <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading users…
                </div>
              ) : (
                <Select
                  isMulti
                  classNamePrefix="react-select"
                  placeholder="Search users…"
                  noOptionsMessage={() =>
                    users.length === 0
                      ? "No users available"
                      : "No matching users"
                  }
                  options={userOptions}
                  value={userOptions.filter((o) =>
                    (createMembers ?? []).includes(o.value),
                  )}
                  onChange={(
                    sel: MultiValue<{ value: string; label: string }>,
                  ) =>
                    setValue(
                      "members",
                      sel.map((s) => s.value),
                    )
                  }
                  styles={{
                    control: (b) => ({
                      ...b,
                      border: "1px solid var(--border-input)",
                      borderRadius: "6px",
                      boxShadow: "none",
                      backgroundColor: "transparent",
                      "&:hover": { borderColor: "var(--color-primary)" },
                    }),
                    menu: (b) => ({ ...b, zIndex: 9999 }),
                  }}
                />
              )}
            </div>
          </>
        )}

        {/* ── EDIT MODE: existing members ──────────────────────────────────── */}
        {isEditMode && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                Current Members
                {membersLoading && (
                  <Loader2 className="h-3 w-3 animate-spin ml-1" />
                )}
              </label>
              <span className="text-[11px] text-slate-400">
                {memberEdits.filter((m) => !m.markedForRemoval).length} active
              </span>
            </div>

            {membersLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-400 py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading members…
              </div>
            ) : memberEdits.length === 0 ? (
              <p className="text-sm text-slate-400 italic py-2">
                No members yet.
              </p>
            ) : (
              <div className="space-y-2">
                {memberEdits.map((m) => (
                  <div
                    key={m.userId}
                    className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                      m.markedForRemoval
                        ? "border-rose-200 bg-rose-50 dark:bg-rose-900/10 opacity-60"
                        : "border-slate-100 dark:border-slate-700 bg-[var(--theme-surface)]"
                    }`}
                  >
                    <UserAvatar name={m.name} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">
                        {m.name}
                      </p>
                      {m.email && (
                        <p className="text-[11px] text-slate-400 truncate">
                          {m.email}
                        </p>
                      )}
                    </div>
                    {!m.markedForRemoval ? (
                      <>
                        <AntSelect
                          value={m.role}
                          size="small"
                          disabled={m.role === ("owner" as string)}
                          onChange={(newRole) =>
                            setMemberEdits((prev) =>
                              prev.map((x) =>
                                x.userId === m.userId
                                  ? {
                                      ...x,
                                      role: newRole as DepartmentMemberRole,
                                    }
                                  : x,
                              ),
                            )
                          }
                          options={
                            m.role === ("owner" as string)
                              ? [{ value: "owner", label: "Owner" }]
                              : roleOptions
                          }
                          className="w-28"
                        />
                        {m.role !== ("owner" as string) && (
                          <button
                            type="button"
                            onClick={() =>
                              setMemberEdits((prev) =>
                                prev.map((x) =>
                                  x.userId === m.userId
                                    ? { ...x, markedForRemoval: true }
                                    : x,
                                ),
                              )
                            }
                            className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                            title="Remove member"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setMemberEdits((prev) =>
                            prev.map((x) =>
                              x.userId === m.userId
                                ? { ...x, markedForRemoval: false }
                                : x,
                            ),
                          )
                        }
                        className="text-[12px] font-semibold text-rose-500 hover:text-rose-700 transition-colors px-2"
                      >
                        Undo
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Add new members (edit mode) */}
            <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-700">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-3 flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5" />
                Add More Members
              </label>

              {newMemberSelections.length > 0 && (
                <div className="space-y-2 mb-3">
                  {newMemberSelections.map((nm) => {
                    const u = users.find((x) => x.id === nm.userId);
                    return (
                      <div
                        key={nm.userId}
                        className="flex items-center gap-3 p-2.5 rounded-lg border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5"
                      >
                        <UserAvatar name={u?.name ?? nm.userId} size="sm" />
                        <span className="flex-1 text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
                          {u?.name ?? nm.userId}
                        </span>
                        <AntSelect
                          value={nm.role}
                          size="small"
                          onChange={(newRole) =>
                            setNewMemberSelections((prev) =>
                              prev.map((x) =>
                                x.userId === nm.userId
                                  ? {
                                      ...x,
                                      role: newRole as DepartmentMemberRole,
                                    }
                                  : x,
                              ),
                            )
                          }
                          options={roleOptions}
                          className="w-28"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setNewMemberSelections((prev) =>
                              prev.filter((x) => x.userId !== nm.userId),
                            )
                          }
                          className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {usersLoading ? (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading users…
                </div>
              ) : (
                <Select
                  classNamePrefix="react-select"
                  placeholder="Search users to add…"
                  noOptionsMessage={() =>
                    pickableOptions.length === 0
                      ? "All users are already members"
                      : "No matching users"
                  }
                  options={pickableOptions}
                  value={null}
                  onChange={(sel) => {
                    if (!sel) return;
                    setNewMemberSelections((prev) => [
                      ...prev,
                      { userId: sel.value, role: "viewer" },
                    ]);
                  }}
                  styles={{
                    control: (b) => ({
                      ...b,
                      border: "1px solid var(--border-input)",
                      borderRadius: "6px",
                      boxShadow: "none",
                      backgroundColor: "transparent",
                      "&:hover": { borderColor: "var(--color-primary)" },
                    }),
                    menu: (b) => ({ ...b, zIndex: 9999 }),
                  }}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-[var(--border-input)] flex items-center gap-3 shrink-0 bg-[var(--sheet-bg)]">
        <Button
          type="primary"
          htmlType="submit"
          loading={!!loading}
          disabled={!!loading}
          style={{ backgroundColor: "var(--color-primary)" }}
        >
          {submitButtonText}
        </Button>
        <Button type="default" onClick={onCancel} disabled={!!loading}>
          Cancel
        </Button>
      </div>
    </form>
  );
};
