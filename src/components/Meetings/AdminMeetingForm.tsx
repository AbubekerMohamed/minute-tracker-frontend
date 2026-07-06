import Select, { MultiValue } from "react-select";
import React from "react";
import { User, Group } from "../../types";
import { useForm, useFieldArray, SubmitHandler, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminMeetingSchema } from "../../types/schemas/zod.schema";
import { useAuth } from "../../hooks/useAuth";
import { z } from "zod";
import { authFetch } from "../../services/api";
import { filterAssignableUsers } from "../../utils/userFilter";
import { NotificationModal } from "./NotificationModal";
import { FormSheet } from "../Common/FormSheet";
import {
  FormGrid,
  FormField,
  MinimalInput,
  MinimalSelect,
  MinimalTextArea,
} from "../Common/FormFields";
import { ControlPanel } from "../Common/ControlPanel";

export type AdminMeetingFormInput = z.infer<typeof adminMeetingSchema>;

export const AdminMeetingForm: React.FC<{
  groups?: Group[];
  onSave: SubmitHandler<AdminMeetingFormInput>;
  onCancel: () => void;
  loading: boolean;
  submitButtonText?: string;
  defaultValues?: Partial<AdminMeetingFormInput>;
  breadcrumbs?: { label: string; href?: string }[];
  title?: string;
}> = ({
  groups: propGroups = [],
  onSave,
  onCancel,
  loading,
  submitButtonText = "Create Meeting",
  defaultValues,
  breadcrumbs = [],
  title = "New Meeting",
}) => {
  const { user } = useAuth();
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );

  const [adminDepartments, setAdminDepartments] = React.useState<
    { id: string; name: string }[]
  >([]);
  const [hasAdminAccess, setHasAdminAccess] = React.useState(false);
  const [accessCheckLoading, setAccessCheckLoading] = React.useState(true);
  const [showNotificationModal, setShowNotificationModal] =
    React.useState(false);
  const [pendingFormData, setPendingFormData] =
    React.useState<AdminMeetingFormInput | null>(null);

  const {
    control,
    watch,
    setValue,
    getValues,
    register: zRegister,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminMeetingSchema),
    defaultValues: {
      title: "",
      startTime: new Date(),
      endTime: new Date(),
      venue: "",
      reference: "",
      summary: "",
      attendees: [],
      alsoInAttendance: [],
      groupIds: [],
      agendas: [],
      documents: [],
      departmentId: undefined,
      ...defaultValues,
    },
  });

  const {
    fields: agendaFields,
    append: appendAgenda,
    remove: removeAgenda,
  } = useFieldArray({ control, name: "agendas" });

  const {
    fields: documentFields,
    append: appendDocument,
    remove: removeDocument,
  } = useFieldArray({ control, name: "documents" });

  const [localGroups, setLocalGroups] = React.useState<Group[]>([]);

  React.useEffect(() => {
    let mounted = true;
    if ((propGroups && propGroups.length > 0) || localGroups.length > 0) return;
    (async () => {
      try {
        const res = await fetch(`/api/groups`);
        if (!mounted) return;
        if (!res.ok) {
          setLocalGroups([]);
          return;
        }
        const data = await res.json();
        if (Array.isArray(data)) setLocalGroups(data as Group[]);
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, [propGroups, localGroups.length]);

  type MembershipResp = {
    departmentId: string;
    role: "owner" | "admin" | "editor" | "viewer";
    department: { id: string; name: string } | null;
  };

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setAccessCheckLoading(true);
        if (isSuperAdmin) {
          const res = await authFetch("/api/departments/accessible");
          if (!mounted) return;
          if (!res.ok) {
            setAdminDepartments([]);
            setHasAdminAccess(false);
            return;
          }
          const data = await res.json();
          if (Array.isArray(data)) {
            setAdminDepartments(data);
            setHasAdminAccess(true);
            const currentDept = watch("departmentId");
            if (
              (!currentDept ||
                currentDept === undefined ||
                currentDept === "") &&
              data.length > 0
            ) {
              setValue("departmentId", data[0].id, { shouldValidate: true });
            }
          }
        } else {
          const res = await authFetch("/api/departments/me/memberships");
          if (!mounted) return;
          if (!res.ok) {
            setAdminDepartments([]);
            setHasAdminAccess(false);
            return;
          }
          const data = (await res.json()) as MembershipResp[] | unknown;
          if (!Array.isArray(data)) {
            setAdminDepartments([]);
            setHasAdminAccess(false);
            return;
          }
          const admins = (data as MembershipResp[])
            .filter((m) => m.role === "owner" && m.department)
            .map((m) => m.department as { id: string; name: string });
          setAdminDepartments(admins);
          setHasAdminAccess(admins.length > 0);
          const currentDept = watch("departmentId");
          if (
            (!currentDept || currentDept === undefined || currentDept === "") &&
            admins.length > 0
          ) {
            setValue("departmentId", admins[0].id, { shouldValidate: true });
          }
          if (admins.length === 0) {
            setHasAdminAccess(false);
          }
        }
      } catch {
        setAdminDepartments([]);
        setHasAdminAccess(false);
      } finally {
        setAccessCheckLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isSuperAdmin, setValue, watch]);

  const groups = propGroups && propGroups.length > 0 ? propGroups : localGroups;

  const [departmentUsers, setDepartmentUsers] = React.useState<User[]>([]);
  const departmentIdWatched = watch("departmentId") as string | undefined;

  React.useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!departmentIdWatched) {
        setDepartmentUsers([]);
        setValue("attendees", []);
        return;
      }
      try {
        const res = await authFetch(
          `/api/departments/${encodeURIComponent(departmentIdWatched)}/members`
        );
        if (!mounted) return;
        if (!res.ok) {
          setDepartmentUsers([]);
          setValue("attendees", []);
          return;
        }
        const data = await res.json();
        if (!Array.isArray(data)) {
          setDepartmentUsers([]);
          setValue("attendees", []);
          return;
        }
        const usersFromDept = (data as unknown[])
          .map((m: unknown) => {
            const item = m as {
              user?: { id?: string; name?: string; email?: string };
            } | null;
            return item && item.user ? item.user : null;
          })
          .filter(Boolean);
        setDepartmentUsers(usersFromDept as User[]);
      } catch {
        setDepartmentUsers([]);
        setValue("attendees", []);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [departmentIdWatched, setValue]);

  const allUsers = departmentUsers;
  const [allSystemUsers, setAllSystemUsers] = React.useState<User[]>([]);
  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await authFetch("/api/users");
        if (!mounted) return;
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data))
          setAllSystemUsers(filterAssignableUsers(data as User[]));
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);
  const allGroups = groups;

  const wrappedSubmit = (data: unknown) => {
    const formData = data as AdminMeetingFormInput;
    setPendingFormData(formData);
    setShowNotificationModal(true);
  };

  const handleNotificationConfirm = (notificationData: {
    notifyOption: "none" | "all" | "selected";
    notifyAttendees?: string[];
    notifyGuestAttendees?: string[];
    notifyGroupMemberIds?: string[];
  }) => {
    if (!pendingFormData) return;

    const finalData: AdminMeetingFormInput = {
      ...pendingFormData,
      notifyOption: notificationData.notifyOption,
      notifyAttendees: notificationData.notifyAttendees,
      notifyGuestAttendees: notificationData.notifyGuestAttendees,
      notifyGroupMemberIds: notificationData.notifyGroupMemberIds,
    };

    setShowNotificationModal(false);
    setPendingFormData(null);
    onSave(finalData);
  };

  const handleNotificationCancel = () => {
    setShowNotificationModal(false);
    setPendingFormData(null);
  };

  const readErrorMessage = (err: unknown) => {
    if (!err) return "";
    if (typeof err === "string") return err;
    if (typeof err === "object" && err !== null) {
      const e = err as Record<string, unknown>;
      if (typeof e.message === "string") return e.message;
    }
    return String(err);
  };

  if (accessCheckLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--color-primary)] mx-auto"></div>
        <p className="mt-4 text-gray-500 font-medium">Checking permissions...</p>
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 font-bold">Access denied. Owner privileges required.</p>
        <p className="text-gray-500 mt-2">
          You need to be the owner of at least one department (or be a super admin) to create meetings.
        </p>
      </div>
    );
  }

  const controlPanelActions = (
    <div className="flex items-center gap-2">
      <button
        type="submit"
        form="admin-meeting-form"
        disabled={loading}
        className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 shadow-sm transition-all active:scale-95 disabled:opacity-50"
      >
        {submitButtonText}
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold hover:bg-slate-50 transition-all active:scale-95 shadow-sm"
      >
        Discard
      </button>
    </div>
  );

  const reactSelectStyles = {
    control: (base: any, state: any) => ({
      ...base,
      border: "none",
      borderBottom: state.isFocused ? "1px solid var(--color-primary)" : "1px solid transparent",
      borderRadius: 0,
      boxShadow: "none",
      backgroundColor: "transparent",
      minHeight: "32px",
      "&:hover": {
        borderBottom: state.isFocused ? "1px solid var(--color-primary)" : "1px solid var(--border-input)",
      },
    }),
    valueContainer: (base: any) => ({
      ...base,
      padding: "0 0",
    }),
    input: (base: any) => ({
      ...base,
      margin: 0,
      padding: 0,
    }),
  };

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel 
        title={title}
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
        leftActions={controlPanelActions}
      />

      <form id="admin-meeting-form" onSubmit={handleSubmit(wrappedSubmit)} className="flex-1 overflow-y-auto p-2 sm:p-4">
        <FormSheet title={null as any} actions={null as any}>
          <div className="space-y-6 p-4 sm:p-8">
          <section>
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-100 dark:border-slate-800 pb-2">
              Basic Information
            </h3>
            <FormGrid>
              <FormField label="Meeting Title" error={errors.title?.message}>
                <MinimalInput
                  {...zRegister("title")}
                  placeholder="e.g. Weekly Strategy Sync"
                  className="text-lg font-medium"
                />
              </FormField>
              <FormField label="Reference" error={errors.reference?.message}>
                <MinimalInput
                  {...zRegister("reference")}
                  placeholder="e.g. MTG-2024-001"
                />
              </FormField>
              <FormField label="Venue" error={errors.venue?.message}>
                <MinimalInput
                  {...zRegister("venue")}
                  placeholder="e.g. Conference Room A"
                />
              </FormField>
              <FormField label="Department" error={errors.departmentId?.message}>
                <MinimalSelect {...zRegister("departmentId")}>
                  <option value="">Select department</option>
                  {adminDepartments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </MinimalSelect>
              </FormField>
              <FormField label="Start Date & Time" error={readErrorMessage(errors.startTime)}>
                <Controller
                  control={control}
                  name="startTime"
                  render={({ field }) => (
                    <MinimalInput
                      type="datetime-local"
                      {...field}
                      value={
                        field.value instanceof Date
                          ? new Date(field.value.getTime() - field.value.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
                          : typeof field.value === "string" && field.value
                          ? (() => { const d = new Date(field.value); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); })()
                          : ""
                      }
                      onChange={(e) => {
                        const newDate = e.target.value ? new Date(e.target.value) : null;
                        field.onChange(newDate);
                        if (newDate) {
                          const currentEndTime = getValues("endTime");
                          const end = currentEndTime ? new Date(currentEndTime) : new Date(newDate);
                          if (!currentEndTime) end.setHours(end.getHours() + 1);
                          end.setFullYear(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
                          setValue("endTime", end, { shouldValidate: true, shouldDirty: true });
                        }
                      }}
                    />
                  )}
                />
              </FormField>
              <FormField label="Duration">
                <MinimalSelect
                  value={(() => {
                    const s = watch("startTime");
                    const e = watch("endTime");
                    if (!s || !e) return "";
                    const diff = Math.round((new Date(e).getTime() - new Date(s).getTime()) / 60000);
                    const predefined = [15, 30, 45, 60, 90, 120, 180, 240, 300, 480];
                    return predefined.includes(diff) ? diff.toString() : "custom";
                  })()}
                  onChange={(e) => {
                    const mins = parseInt(e.target.value, 10);
                    if (isNaN(mins)) return;
                    const startVal = getValues("startTime");
                    if (!startVal) return;
                    const end = new Date(new Date(startVal).getTime() + mins * 60000);
                    setValue("endTime", end, { shouldValidate: true, shouldDirty: true });
                  }}
                >
                  <option value="custom" disabled hidden>Custom</option>
                  <option value="15">15 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">1 hour</option>
                  <option value="90">1.5 hours</option>
                  <option value="120">2 hours</option>
                  <option value="180">3 hours</option>
                  <option value="240">4 hours</option>
                  <option value="300">5 hours</option>
                  <option value="480">8 hours</option>
                </MinimalSelect>
              </FormField>
              <FormField label="End Time" error={readErrorMessage(errors.endTime)}>
                <Controller
                  control={control}
                  name="endTime"
                  render={({ field }) => (
                    <MinimalInput
                      type="time"
                      value={
                        field.value instanceof Date
                          ? field.value.toTimeString().slice(0, 5)
                          : typeof field.value === "string" && field.value
                          ? new Date(field.value).toTimeString().slice(0, 5)
                          : ""
                      }
                      onChange={(e) => {
                        const timeVal = e.target.value;
                        if (!timeVal) {
                          field.onChange(null);
                          return;
                        }
                        const [hrs, mins] = timeVal.split(':');
                        const baseDateVal = getValues("startTime");
                        const baseDate = baseDateVal ? new Date(baseDateVal) : new Date();
                        baseDate.setHours(parseInt(hrs, 10), parseInt(mins, 10), 0, 0);
                        field.onChange(baseDate);
                      }}
                    />
                  )}
                />
              </FormField>
            </FormGrid>
            <div className="mt-8">
              <FormField label="Meeting Summary" error={errors.summary?.message}>
                <MinimalTextArea
                  {...zRegister("summary")}
                  placeholder="Brief overview of the meeting purpose..."
                  rows={4}
                />
              </FormField>
            </div>
          </section>

          <section>
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-6 border-b border-slate-100 dark:border-slate-800 pb-2">
              Participants & Guests
            </h3>
            <FormGrid>
              <FormField label="Internal Attendees" labelClassName="text-[11px] font-semibold text-slate-400 uppercase tracking-widest mb-2">
                <Select
                  isMulti
                  options={allUsers.map((u) => ({
                    value: u.id,
                    label: `${u.name} (${u.email})`,
                  }))}
                  value={allUsers
                    .filter((u) => (watch("attendees") || []).includes(u.id))
                    .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }))}
                  onChange={(selected: any) => {
                    setValue("attendees", selected.map((s: any) => s.value));
                  }}
                  styles={reactSelectStyles}
                  placeholder="Select team members..."
                />
              </FormField>
              <FormField label="Guest Attendees">
                <Select
                  isMulti
                  options={allSystemUsers.map((u) => ({
                    value: u.id,
                    label: `${u.name} (${u.email})`,
                  }))}
                  value={allSystemUsers
                    .filter((u) => (watch("alsoInAttendance") || []).includes(u.id))
                    .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }))}
                  onChange={(selected: any) => {
                    setValue("alsoInAttendance", selected.map((s: any) => s.value));
                  }}
                  styles={reactSelectStyles}
                  placeholder="Select guest users..."
                />
              </FormField>
              <FormField label="Member Groups">
                <Select
                  isMulti
                  options={allGroups.map((g) => ({ value: g.id, label: g.name }))}
                  value={allGroups
                    .filter((g) => (watch("groupIds") || []).includes(g.id))
                    .map((g) => ({ value: g.id, label: g.name }))}
                  onChange={(selected: any) => {
                    setValue("groupIds", selected.map((s: any) => s.value));
                  }}
                  styles={reactSelectStyles}
                  placeholder="Select user groups..."
                />
              </FormField>
            </FormGrid>
          </section>

          <section>
            <div className="flex items-center justify-between mb-6 border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Agendas</h3>
              <button
                type="button"
                onClick={() => appendAgenda({ title: "" })}
                className="text-xs font-semibold text-[var(--color-primary)] hover:underline uppercase tracking-widest"
              >
                + Add Agenda
              </button>
            </div>
            <div className="space-y-4">
              {agendaFields.map((field, index) => (
                <div key={field.id} className="flex gap-4 items-end">
                  <div className="flex-1">
                    <MinimalInput
                      {...zRegister(`agendas.${index}.title`)}
                      placeholder={`Agenda #${index + 1}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAgenda(index)}
                    className="mb-2 text-red-500 hover:text-red-700 p-1"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-6 border-b border-slate-100 dark:border-slate-800 pb-2">
              <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Documents</h3>
              <button
                type="button"
                onClick={() => appendDocument({ title: "", description: "" })}
                className="text-xs font-semibold text-[var(--color-primary)] hover:underline uppercase tracking-widest"
              >
                + Add Document
              </button>
            </div>
            <div className="space-y-6">
              {documentFields.map((field, index) => (
                <div key={field.id} className="flex gap-4 items-start p-4 bg-[#FAF9F5] dark:bg-gray-900/50 rounded-lg">
                  <div className="flex-1 space-y-4">
                    <MinimalInput
                      {...zRegister(`documents.${index}.title`)}
                      placeholder="Document title"
                    />
                    <MinimalInput
                      {...zRegister(`documents.${index}.description`)}
                      placeholder="Short description (optional)"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDocument(index)}
                    className="text-red-500 hover:text-red-700 mt-2"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </FormSheet>
        <NotificationModal
          isOpen={showNotificationModal}
          onClose={handleNotificationCancel}
          onConfirm={handleNotificationConfirm}
          attendees={watch("attendees") || []}
          guestAttendees={watch("alsoInAttendance") || []}
          groupIds={watch("groupIds") || []}
          allUsers={allUsers}
          allGuestUsers={allSystemUsers}
          groups={allGroups}
        />
      </form>
    </div>
  );
};
