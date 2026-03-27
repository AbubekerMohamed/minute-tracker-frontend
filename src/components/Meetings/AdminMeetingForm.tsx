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

export type AdminMeetingFormInput = z.infer<typeof adminMeetingSchema>;

export const AdminMeetingForm: React.FC<{
  groups?: Group[];
  onSave: SubmitHandler<AdminMeetingFormInput>;
  onCancel: () => void;
  loading: boolean;
  submitButtonText?: string;
  defaultValues?: Partial<AdminMeetingFormInput>;
}> = ({
  groups: propGroups = [],
  onSave,
  onCancel,
  loading,
  submitButtonText = "Create Meeting",
  defaultValues,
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
          // console.error("Failed to fetch groups:", res.status);
          setLocalGroups([]);
          return;
        }
        const data = await res.json();
        if (Array.isArray(data)) setLocalGroups(data as Group[]);
      } catch {
        // console.error("Failed to fetch groups", err);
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
          // Super admins can see all departments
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
            // If no department selected, default to first dept
            const currentDept = watch("departmentId");
            if (
              (!currentDept ||
                currentDept === undefined ||
                currentDept === "") &&
              data.length > 0
            ) {
              // console.log(
              //   "[AdminMeetingForm] Super admin setting default department:",
              //   data[0].id
              // );
              setValue("departmentId", data[0].id, { shouldValidate: true });
            }
          }
        } else {
          // Regular users only see departments where they are owner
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
          // If no department selected, default to first owner dept
          const currentDept = watch("departmentId");
          if (
            (!currentDept || currentDept === undefined || currentDept === "") &&
            admins.length > 0
          ) {
            // console.log(
            //   "[AdminMeetingForm] Setting default department:",
            //   admins[0].id
            // );
            setValue("departmentId", admins[0].id, { shouldValidate: true });
          }
          // If user has no owner departments, they don't have access
          if (admins.length === 0) {
            // console.log("[AdminMeetingForm] User has no owner departments");
            setHasAdminAccess(false);
          }
        }
      } catch {
        // console.error("Error fetching admin departments:", err);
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

  // Users shown in the attendees select should be limited to members of the chosen department.
  const [departmentUsers, setDepartmentUsers] = React.useState<User[]>([]);
  const departmentIdWatched = watch("departmentId") as string | undefined;

  React.useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!departmentIdWatched) {
        // no department selected -> empty users list and clear any selected attendees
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
        // members endpoint returns items like { user: { id, name, email }, role }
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
        // console.error("Failed to load department users", err);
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
        // console.error("Failed to fetch users:", error);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);
  const allGroups = groups;

  const wrappedSubmit = (data: unknown) => {
    // Intercept form submission to show notification modal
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

    // Merge notification data with form data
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
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
        <p className="mt-2 text-gray-600">Checking permissions...</p>
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500">
          Access denied. Owner privileges required.
        </p>
        <p className="text-gray-600 mt-2">
          You need to be the owner of at least one department (or be a super
          admin) to create meetings.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(wrappedSubmit)} className="space-y-6">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border">
        <h2 className="text-xl font-semibold dark:text-gray-300 mb-4">
          Create Meeting Appointment
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Title *
            </label>
            <input
              type="text"
              {...zRegister("title")}
              className="w-full border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg px-3 py-2"
              placeholder="Meeting title"
            />
            {errors.title && (
              <p className="text-red-500 text-sm mt-1 dark:text-red-500">
                {errors.title.message as string}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Reference *
            </label>
            <input
              type="text"
              {...zRegister("reference")}
              className="w-full border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg px-3 py-2"
              placeholder="Meeting reference"
            />
            {errors.reference && (
              <p className="text-red-500 text-sm mt-1 dark:text-red-500">
                {errors.reference.message as string}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Start Time *
            </label>
            <Controller
              control={control}
              name="startTime"
              render={({ field }) => (
                <input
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
                  className="w-full border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg px-3 py-2"
                />
              )}
            />
            {errors.startTime && (
              <p className="text-red-500 text-sm mt-1 dark:text-red-500">
                {readErrorMessage(errors.startTime)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              End Time *
            </label>
            <Controller
              control={control}
              name="endTime"
              render={({ field }) => {
                const timeString = field.value instanceof Date
                  ? field.value.toTimeString().slice(0, 5)
                  : typeof field.value === "string" && field.value
                  ? new Date(field.value).toTimeString().slice(0, 5)
                  : "";
                return (
                  <input
                    type="time"
                    value={timeString}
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
                    className="w-full border border-gray-300 dark:bg-gray-700 dark:text-gray-300 rounded-lg px-3 py-2"
                  />
                );
              }}
            />
            {errors.endTime && (
              <p className="text-red-500 text-sm mt-1">
                {readErrorMessage(errors.endTime)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Venue
            </label>
            <input
              type="text"
              {...zRegister("venue")}
              className="w-full border border-gray-300 dark:bg-gray-600 dark:text-gray-300 rounded-lg px-3 py-2"
              placeholder="Meeting location or venue"
            />
            {errors.venue && (
              <p className="text-red-500 text-sm mt-1">
                {errors.venue.message as string}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Department *
            </label>
            <select
              {...zRegister("departmentId")}
              className="w-full border border-gray-300 dark:bg-gray-600 dark:text-gray-300 rounded-lg px-3 py-2 bg-white"
            >
              <option value="">Select department</option>
              {adminDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {errors.departmentId && (
              <p className="text-red-500 text-sm mt-1">
                {errors.departmentId.message as string}
              </p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 dark:text-gray-300">
            Summary *
          </label>
          <textarea
            {...zRegister("summary")}
            className="w-full border border-gray-300 dark:bg-gray-600 dark:text-gray-300 rounded-lg px-3 py-2 min-h-[100px]"
            placeholder="Meeting summary"
          />
          {errors.summary && (
            <p className="text-red-500 text-sm mt-1">
              {errors.summary.message as string}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Attendees (Users)
            </label>
            <Select
              isMulti
              options={allUsers.map((u) => ({
                value: u.id,
                label: `${u.name} (${u.email})`,
              }))}
              value={allUsers
                .filter((u) => (watch("attendees") || []).includes(u.id))
                .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }))}
              onChange={(
                selected: MultiValue<{ value: string; label: string }>
              ) => {
                setValue(
                  "attendees",
                  selected.map((s) => s.value)
                );
              }}
              classNamePrefix="react-select"
              placeholder="Select individual attendees"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Guest Attendees (All Users)
            </label>
            <Select
              isMulti
              options={allSystemUsers.map((u) => ({
                value: u.id,
                label: `${u.name} (${u.email})`,
              }))}
              value={allSystemUsers
                .filter((u) => (watch("alsoInAttendance") || []).includes(u.id))
                .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }))}
              onChange={(
                selected: MultiValue<{ value: string; label: string }>
              ) => {
                setValue(
                  "alsoInAttendance",
                  selected.map((s) => s.value)
                );
              }}
              classNamePrefix="react-select"
              placeholder="Select guest attendees from all users"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 dark:text-gray-300">
              Attendees (Groups)
            </label>
            <Select
              isMulti
              options={allGroups.map((g) => ({ value: g.id, label: g.name }))}
              value={allGroups
                .filter((g) => (watch("groupIds") || []).includes(g.id))
                .map((g) => ({ value: g.id, label: g.name }))}
              onChange={(
                selected: MultiValue<{ value: string; label: string }>
              ) => {
                setValue(
                  "groupIds",
                  selected.map((s) => s.value)
                );
              }}
              classNamePrefix="react-select"
              placeholder="Select groups"
            />
          </div>
        </div>

        {errors.attendees && (
          <p className="text-red-500 text-sm mt-1">
            {errors.attendees.message}
          </p>
        )}

        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium dark:text-gray-300">
              Agendas (Optional)
            </label>
            <button
              type="button"
              onClick={() => appendAgenda({ title: "" })}
              className="bg-gray-100 dark:bg-gray-600 dark:text-gray-300 text-gray-700 rounded px-3 py-1 text-sm hover:bg-gray-200"
            >
              + Add Agenda
            </button>
          </div>

          {agendaFields.map((field, index) => (
            <div key={field.id} className="flex gap-2 mb-2">
              <input
                type="text"
                {...zRegister(`agendas.${index}.title`)}
                className="flex-1 border border-gray-300 dark:bg-gray-600 dark:text-gray-300 rounded-lg px-3 py-2"
                placeholder="Agenda title"
              />
              <button
                type="button"
                onClick={() => removeAgenda(index)}
                className="bg-red-100 text-red-700 rounded px-3 py-2 text-sm hover:bg-red-200"
              >
                Remove
              </button>
            </div>
          ))}

          {errors.agendas && (
            <p className="text-red-500 text-sm mt-1">
              {errors.agendas.message}
            </p>
          )}
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium dark:text-gray-300">
              Documents (Optional)
            </label>
            <button
              type="button"
              onClick={() => appendDocument({ title: "", description: "" })}
              className="bg-gray-100 dark:bg-gray-600 dark:text-gray-300 text-gray-700 rounded px-3 py-1 text-sm hover:bg-gray-200"
            >
              + Add Document
            </button>
          </div>

          {documentFields.map((field, index) => (
            <div key={field.id} className="flex gap-2 mb-2">
              <input
                type="text"
                {...zRegister(`documents.${index}.title`)}
                className="w-1/3 border border-gray-300 rounded-lg dark:bg-gray-600 dark:text-gray-300 px-3 py-2"
                placeholder="Document title"
              />
              <input
                type="text"
                {...zRegister(`documents.${index}.description`)}
                className="flex-1 border border-gray-300 rounded-lg dark:bg-gray-600 dark:text-gray-300 px-3 py-2"
                placeholder="Document description (optional)"
              />
              <button
                type="button"
                onClick={() => removeDocument(index)}
                className="bg-red-100 text-red-700 rounded px-3 py-2 text-sm hover:bg-red-200"
              >
                Remove
              </button>
            </div>
          ))}

          {errors.documents && (
            <p className="text-red-500 text-sm mt-1">
              {Array.isArray(errors.documents)
                ? (errors.documents as unknown[])
                    .map((d) => {
                      const dd = d as
                        | { title?: { message?: string } }
                        | undefined;
                      return dd?.title?.message || "";
                    })
                    .filter(Boolean)
                    .join(", ")
                : (errors.documents as unknown as { message?: string })
                    ?.message || ""}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onCancel}
            className="bg-gray-200 text-gray-700 rounded px-4 py-2 hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="bg-teal-600 dark:bg-teal-400 dark:hover:bg-teal-500 text-white rounded px-4 py-2 hover:bg-teal-700 disabled:opacity-50"
            disabled={loading}
          >
            {submitButtonText}
          </button>
        </div>
      </div>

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
  );
};
