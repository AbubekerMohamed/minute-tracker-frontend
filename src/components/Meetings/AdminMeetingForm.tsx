import Select, { MultiValue } from "react-select";
import React from "react";
import { User, Group } from "../../types";
import { useForm, useFieldArray, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminMeetingSchema } from "../../types/schemas/zod.schema";
import { useAuth } from "../../hooks/useAuth";
import { z } from "zod";
import { authFetch } from "../../services/api";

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

  React.useEffect(() => {
    if (!isSuperAdmin) {
      onCancel();
    }
  }, [isSuperAdmin, onCancel]);

  const {
    control,
    watch,
    setValue,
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

  const [adminDepartments, setAdminDepartments] = React.useState<
    { id: string; name: string }[]
  >([]);

  React.useEffect(() => {
    let mounted = true;
    if ((propGroups && propGroups.length > 0) || localGroups.length > 0) return;
    (async () => {
      try {
        const res = await fetch(`/api/groups`);
        if (!mounted) return;
        if (!res.ok) {
          console.error("Failed to fetch groups:", res.status);
          setLocalGroups([]);
          return;
        }
        const data = await res.json();
        if (Array.isArray(data)) setLocalGroups(data as Group[]);
      } catch (err) {
        console.error("Failed to fetch groups", err);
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
        const res = await authFetch("/api/departments/me/memberships");
        if (!mounted) return;
        if (!res.ok) {
          setAdminDepartments([]);
          return;
        }
        const data = (await res.json()) as MembershipResp[] | unknown;
        if (!Array.isArray(data)) {
          setAdminDepartments([]);
          return;
        }
        const admins = (data as MembershipResp[])
          .filter(
            (m) => (m.role === "admin" || m.role === "owner") && m.department
          )
          .map((m) => m.department as { id: string; name: string });
        setAdminDepartments(admins);
        // If no department selected, default to first admin dept
        const currentDept = watch("departmentId");
        if ((!currentDept || currentDept === undefined) && admins.length > 0) {
          setValue("departmentId", admins[0].id);
        }
      } catch (err) {
        console.error("Failed to load admin departments", err);
        setAdminDepartments([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [setValue, watch]);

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
      } catch (err) {
        console.error("Failed to load department users", err);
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
  const allGroups = groups;

  const wrappedSubmit = (data: unknown) =>
    onSave(data as AdminMeetingFormInput);

  const readErrorMessage = (err: unknown) => {
    if (!err) return "";
    if (typeof err === "string") return err;
    if (typeof err === "object" && err !== null) {
      const e = err as Record<string, unknown>;
      if (typeof e.message === "string") return e.message;
    }
    return String(err);
  };

  if (!isSuperAdmin) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500">
          Access denied. Admin privileges required.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(wrappedSubmit)} className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-xl font-semibold mb-4">
          Create Meeting Appointment
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title *</label>
            <input
              type="text"
              {...zRegister("title")}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Meeting title"
            />
            {errors.title && (
              <p className="text-red-500 text-sm mt-1">
                {errors.title.message as string}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Reference *
            </label>
            <input
              type="text"
              {...zRegister("reference")}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Meeting reference"
            />
            {errors.reference && (
              <p className="text-red-500 text-sm mt-1">
                {errors.reference.message as string}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Start Time *
            </label>
            <input
              type="datetime-local"
              {...zRegister("startTime")}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            />
            {errors.startTime && (
              <p className="text-red-500 text-sm mt-1">
                {readErrorMessage(errors.startTime)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">End Time *</label>
            <input
              type="datetime-local"
              {...zRegister("endTime")}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            />
            {errors.endTime && (
              <p className="text-red-500 text-sm mt-1">
                {readErrorMessage(errors.endTime)}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Venue</label>
            <input
              type="text"
              {...zRegister("venue")}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Meeting location or venue"
            />
            {errors.venue && (
              <p className="text-red-500 text-sm mt-1">
                {errors.venue.message as string}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Department *
            </label>
            <select
              {...zRegister("departmentId")}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white"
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
          <label className="block text-sm font-medium mb-1">Summary *</label>
          <textarea
            {...zRegister("summary")}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[100px]"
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
            <label className="block text-sm font-medium mb-1">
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
            <label className="block text-sm font-medium mb-1">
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
            <label className="text-sm font-medium">Agendas (Optional)</label>
            <button
              type="button"
              onClick={() => appendAgenda({ title: "" })}
              className="bg-gray-100 text-gray-700 rounded px-3 py-1 text-sm hover:bg-gray-200"
            >
              + Add Agenda
            </button>
          </div>

          {agendaFields.map((field, index) => (
            <div key={field.id} className="flex gap-2 mb-2">
              <input
                type="text"
                {...zRegister(`agendas.${index}.title`)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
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
            <label className="text-sm font-medium">Documents (Optional)</label>
            <button
              type="button"
              onClick={() => appendDocument({ title: "", description: "" })}
              className="bg-gray-100 text-gray-700 rounded px-3 py-1 text-sm hover:bg-gray-200"
            >
              + Add Document
            </button>
          </div>

          {documentFields.map((field, index) => (
            <div key={field.id} className="flex gap-2 mb-2">
              <input
                type="text"
                {...zRegister(`documents.${index}.title`)}
                className="w-1/3 border border-gray-300 rounded-lg px-3 py-2"
                placeholder="Document title"
              />
              <input
                type="text"
                {...zRegister(`documents.${index}.description`)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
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
            className="bg-teal-600 text-white rounded px-4 py-2 hover:bg-teal-700 disabled:opacity-50"
            disabled={loading}
          >
            {submitButtonText}
          </button>
        </div>
      </div>
    </form>
  );
};
