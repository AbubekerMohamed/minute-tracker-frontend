import Select, { MultiValue } from "react-select";
import React from "react";
import { User, Group } from "../../types";
import {
  useForm,
  Controller,
  useFieldArray,
  SubmitHandler,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminMeetingSchema } from "../../types/schemas/zod.schema";
import { useAuth } from "../../hooks/useAuth";
import { z } from "zod";

export type AdminMeetingFormInput = z.infer<typeof adminMeetingSchema>;

export const AdminMeetingForm: React.FC<{
  users: User[];
  groups?: Group[];
  onSave: SubmitHandler<AdminMeetingFormInput>;
  onCancel: () => void;
  loading: boolean;
  submitButtonText?: string;
  defaultValues?: Partial<AdminMeetingFormInput>;
}> = ({
  users,
  groups: propGroups = [],
  onSave,
  onCancel,
  loading,
  submitButtonText = "Create Meeting",
  defaultValues,
}) => {
  const { user } = useAuth();
  const isAdmin = !!user && user.role === "admin";

  // Redirect if not admin
  React.useEffect(() => {
    if (!isAdmin) {
      onCancel();
    }
  }, [isAdmin, onCancel]);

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
      date: new Date(),
      startTime: new Date(),
      endTime: new Date(),
      reference: "",
      summary: "",
      attendees: [],
      groupIds: [],
      agendas: [],
      ...defaultValues,
    },
  });

  const {
    fields: agendaFields,
    append: appendAgenda,
    remove: removeAgenda,
  } = useFieldArray({
    control,
    name: "agendas",
  });

  // Local groups cache: if parent doesn't provide groups, fetch them once.
  const [localGroups, setLocalGroups] = React.useState<Group[]>([]);

  React.useEffect(() => {
    let mounted = true;
    // if parent provided groups, or we already loaded them, skip
    if ((propGroups && propGroups.length > 0) || localGroups.length > 0) return;
    // mark as loading (no visible UI change here)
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

  // prefer groups passed by parent; fallback to locally fetched groups
  const groups = propGroups && propGroups.length > 0 ? propGroups : localGroups;

  // only editor users should be selectable as individual attendees
  const editorUsers = users.filter((u) => u.role === "editor");

  // only include groups that have at least one editor member for attendee selection
  const groupsWithEditors = groups.filter(
    (g) => Array.isArray(g.users) && g.users.some((u) => u.role === "editor")
  );

  const wrappedSubmit = (data: unknown) => {
    return onSave(data as AdminMeetingFormInput);
  };

  if (!isAdmin) {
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
                {errors.title.message}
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
                {errors.reference.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Date *</label>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <input
                  type="date"
                  {...field}
                  value={
                    field.value instanceof Date
                      ? field.value.toISOString().slice(0, 10)
                      : typeof field.value === "string"
                      ? new Date(field.value).toISOString().slice(0, 10)
                      : ""
                  }
                  onChange={(e) =>
                    field.onChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              )}
            />
            {errors.date && (
              <p className="text-red-500 text-sm mt-1">{errors.date.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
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
                      ? field.value.toISOString().slice(0, 16)
                      : typeof field.value === "string"
                      ? new Date(field.value).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    field.onChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              )}
            />
            {errors.startTime && (
              <p className="text-red-500 text-sm mt-1">
                {errors.startTime.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">End Time *</label>
            <Controller
              control={control}
              name="endTime"
              render={({ field }) => (
                <input
                  type="datetime-local"
                  {...field}
                  value={
                    field.value instanceof Date
                      ? field.value.toISOString().slice(0, 16)
                      : typeof field.value === "string"
                      ? new Date(field.value).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) =>
                    field.onChange(
                      e.target.value ? new Date(e.target.value) : null
                    )
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              )}
            />
            {errors.endTime && (
              <p className="text-red-500 text-sm mt-1">
                {errors.endTime.message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium mb-1">Summary *</label>
          <textarea
            {...zRegister("summary")}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 h-32"
            placeholder="Meeting summary"
          />
          {errors.summary && (
            <p className="text-red-500 text-sm mt-1">
              {errors.summary.message}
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
              options={editorUsers.map((u) => ({
                value: u.id,
                label: `${u.name} (${u.email})`,
              }))}
              value={editorUsers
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
              options={groupsWithEditors.map((g) => ({
                value: g.id,
                label: g.name,
              }))}
              value={groupsWithEditors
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
