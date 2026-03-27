import Select, { MultiValue } from "react-select";
import React from "react";
import { Lock, ChevronDown } from "lucide-react";
import { User, Group } from "../../types";
import {
  useForm,
  Controller,
  useFieldArray,
  SubmitHandler,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { meetingSchema } from "../../types/schemas/zod.schema";
import { deleteDocumentFile } from "../../services/appwrite";
import { useAuth } from "../../hooks/useAuth";
import { authFetch } from "../../services/api";
import { getAvatarUrl } from "../../services/appwrite";
import useDeptRole from "../../hooks/useDeptRole";
// n8n suggestions are handled inside ActionItemsPanel

import { z } from "zod";
import ActionItemsPanel from "./ActionItemsPanel";
import AgendasPanel from "./AgendasPanel";
import DocumentsPanel from "./DocumentsPanel";
import { ActionItemNotificationModal } from "./ActionItemNotificationModal";
export type MeetingFormInput = z.infer<typeof meetingSchema>;

export const MeetingFormBase: React.FC<{
  users: User[];
  groups?: Group[];
  onSave: SubmitHandler<MeetingFormInput>;
  onCancel: () => void;
  loading: boolean;
  submitButtonText?: string;
  defaultValues?: Partial<MeetingFormInput>;
}> = ({
  users,
  groups: propGroups = [],
  onSave,
  onCancel,
  loading,
  submitButtonText = "Save",
  defaultValues,
}) => {
  const { user } = useAuth();

  const {
    control,
    watch,
    setValue,
    reset,
    register: zRegister,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({
    // cast resolver to any to avoid react-hook-form generic incompatibility in different modules
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(meetingSchema) as any,
    defaultValues,
  });

  // mergedDefaults is used later when resetting; create a stable merged defaults object
  const mergedDefaults: MeetingFormInput = React.useMemo(() => {
    return {
      title: "",
      startTime: new Date(),
      reference: "",
      summary: "",
      status: "scheduled",
      attendees: [],
      alsoInAttendance: [],
      actionItems: [],
      agendas: [],
      documents: [],
      ...(defaultValues as Partial<MeetingFormInput>),
    } as MeetingFormInput;
  }, [defaultValues]);

  // Permission setup: super admin or department admin/owner can edit
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  const { getMyRole } = useDeptRole();

  // Prefer live watched department over defaults
  const watchedDepartmentId = (watch as unknown as (n: string) => unknown)(
    "departmentId"
  ) as string | undefined;
  const departmentId =
    watchedDepartmentId ||
    (mergedDefaults && (mergedDefaults.departmentId as string)) ||
    undefined;

  const [deptRole, setDeptRole] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!departmentId) {
        setDeptRole(undefined);
        return;
      }
      const role = await getMyRole(departmentId);
      if (!cancelled) setDeptRole(role);
    })();
    return () => {
      cancelled = true;
    };
  }, [departmentId, getMyRole]);

  const canEdit = isSuperAdmin || deptRole === "admin" || deptRole === "owner";

  // Keep existing names used elsewhere
  const isAdmin = canEdit;
  const isEditor = false;
  const isViewer = !canEdit;

  // Check if current user is the meeting owner (creator)
  const meetingCreatedById =
    (defaultValues as { createdBy?: { id?: string }; createdById?: string })
      ?.createdBy?.id ||
    (defaultValues as { createdById?: string })?.createdById;
  const isMeetingOwner = Boolean(
    user?.id && meetingCreatedById && user.id === meetingCreatedById
  );
  const isOwner = isSuperAdmin || isMeetingOwner;

  const {
    fields: actionItemFields,
    append,
    remove,
  } = useFieldArray({ control, name: "actionItems" });

  const {
    fields: agendaFields,
    append: appendAgenda,
    remove: removeAgenda,
  } = useFieldArray({
    control,
    name: "agendas",
  });

  const { fields: documentFields, append: appendDocument } = useFieldArray({
    control,
    name: "documents",
  });

  // Reset form when the incoming defaultValues (mergedDefaults) change.
  // This ensures editing an existing meeting populates Date objects correctly
  // and runs only when mergedDefaults changes, avoiding reset triggers from field-array changes.
  React.useEffect(() => {
    if (defaultValues) {
      reset({
        ...mergedDefaults,
      });
    }
  }, [mergedDefaults, reset, defaultValues]);

  // (Some panels handle their own local UI options)

  // Auto-sync assignees: when attendees or groups change, remove assigneeIds that are no longer in the allowed attendee set
  const watchedAttendees = watch("attendees");
  const watchedAlsoGuests = watch("alsoInAttendance");
  const watchedGroupIds = watch("groupIds");
  const { getAdminIds } = useDeptRole();

  // Local groups cache: if parent doesn't provide groups, fetch them once.
  const [localGroups, setLocalGroups] = React.useState<Group[]>([]);

  React.useEffect(() => {
    let mounted = true;
    // if parent provided groups, or we already loaded them, skip
    if ((propGroups && propGroups.length > 0) || localGroups.length > 0) return;
    // mark as loading (no visible UI change here)
    (async () => {
      try {
        const res = await authFetch(`/api/groups`);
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
      } finally {
        // no-op
      }
    })();
    return () => {
      mounted = false;
    };
  }, [propGroups, localGroups.length]);

  // prefer groups passed by parent; fallback to locally fetched groups
  const groups = propGroups && propGroups.length > 0 ? propGroups : localGroups;

  // only editor users should be selectable as individual attendees
  const editorUsers = users;

  // only include groups that have at least one editor member for attendee selection
  const groupsWithEditors = groups;

  // derive a normalized Date value for the form's date field (handled in panels when needed)

  React.useEffect(() => {
    // build a set of allowed attendee ids from selected individual attendees + users in selected groups
    const attendeeSet = new Set<string>((watchedAttendees || []) as string[]);
    // Include guests with full parity
    (watchedAlsoGuests || []).forEach((uid: string) => attendeeSet.add(uid));

    (watchedGroupIds || []).forEach((gid) => {
      const g = groups.find((gr) => gr.id === gid);
      if (!g || !g.users) return;

      const deptId =
        (getValues("departmentId") as string) ||
        (mergedDefaults && (mergedDefaults.departmentId as string));

      if (!deptId) {
        // If no department context, fall back to including all users
        g.users?.forEach((u) => attendeeSet.add(u.id));
        return;
      }

      // Use centralized hook to get admin ids and exclude them
      (async () => {
        try {
          const adminIds = await getAdminIds(deptId);
          if (!adminIds || adminIds.size === 0) {
            g.users?.forEach((u) => attendeeSet.add(u.id));
          } else {
            g.users?.forEach((u) => {
              if (!adminIds.has(u.id)) attendeeSet.add(u.id);
            });
          }
        } catch {
          // on error, include all users
          g.users?.forEach((u) => attendeeSet.add(u.id));
        }
      })();
    });

    actionItemFields.forEach((_, idx) => {
      const currentAssignees = (watch(`actionItems.${idx}.assigneeIds`) ||
        []) as string[];
      const filtered = currentAssignees.filter((id) => attendeeSet.has(id));
      // only update if different
      if (
        filtered.length !== currentAssignees.length ||
        filtered.some((v, i) => v !== currentAssignees[i])
      ) {
        setValue(`actionItems.${idx}.assigneeIds`, filtered);
      }
    });
  }, [
    watchedAttendees,
    watchedAlsoGuests,
    watchedGroupIds,
    actionItemFields.length,
    actionItemFields,
    groups,
    setValue,
    watch,
    getValues,
    mergedDefaults,
    getAdminIds,
  ]);
  // helper flags
  const makeReadOnly = () => {
    // viewer => all readonly
    if (isViewer) return true;
    // editor => top-level fields readonly
    if (isEditor) return true;
    // admin => editable
    return false;
  };

  const ReadOnlyIcon: React.FC<{ show: boolean; className?: string }> = ({
    show,
    className = "",
  }) =>
    show ? (
      <span title="Read-only">
        <Lock
          className={`inline-block align-middle ml-2 text-gray-400 h-3 w-3 ${className}`}
        />
      </span>
    ) : null;

  // Collapsible panels state
  const [agendasExpanded, setAgendasExpanded] = React.useState(false);
  const [documentsExpanded, setDocumentsExpanded] = React.useState(false);
  const [actionItemsExpanded, setActionItemsExpanded] = React.useState(false);

  // Attendance preload state keyed by userId
  const [attendanceByUser, setAttendanceByUser] = React.useState<
    Record<
      string,
      {
        status?: "present" | "absent" | "late" | "excused";
        checkedInAt?: string | null;
        checkedOutAt?: string | null;
      }
    >
  >({});

  // Preload attendance when meeting is in-progress or completed and we have an id
  React.useEffect(() => {
    const meetingId = (getValues("id") as string) || "";
    const meetingStatus = getValues("status") as string | undefined;
    let cancelled = false;
    if (
      !meetingId ||
      (meetingStatus !== "in-progress" && meetingStatus !== "completed")
    )
      return;
    (async () => {
      try {
        const res = await (
          await import("../../services/api")
        ).getAttendance(meetingId);
        if (cancelled) return;
        if (Array.isArray(res)) {
          type AttendanceDTO = {
            userId: string;
            status?: "present" | "absent" | "late" | "excused";
            checkedInAt?: string | null;
            checkedOutAt?: string | null;
          };
          type AttendanceUI = {
            status?: "present" | "absent" | "late" | "excused";
            checkedInAt?: string | null;
            checkedOutAt?: string | null;
          };
          const map: Record<string, AttendanceUI> = {};
          (res as AttendanceDTO[]).forEach((r) => {
            if (r && r.userId) {
              map[r.userId] = {
                status: r.status,
                checkedInAt: r.checkedInAt || null,
                checkedOutAt: r.checkedOutAt || null,
              };
            }
          });
          setAttendanceByUser(map);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch("status"), getValues]);

  const [showActionItemNotificationModal, setShowActionItemNotificationModal] =
    React.useState(false);
  const [pendingFormData, setPendingFormData] =
    React.useState<MeetingFormInput | null>(null);

  const wrappedSubmit = (data: unknown) => {
    const formData = data as MeetingFormInput;

    // Check if there are new action items (items without IDs)
    const actionItems = formData.actionItems || [];
    const newActionItems = actionItems.filter(
      (item) => !item.id && item.assigneeIds && item.assigneeIds.length > 0
    );

    // If there are new action items with assignees, show notification modal
    if (newActionItems.length > 0) {
      setPendingFormData(formData);
      setShowActionItemNotificationModal(true);
      return;
    }

    // Otherwise, proceed with normal submission
    return onSave(formData);
  };

  const handleActionItemNotificationConfirm = (notificationData: {
    notifyOption: "none" | "all" | "selected";
    notifyAssignees?: string[];
  }) => {
    if (!pendingFormData) return;

    // Merge notification data with form data
    const finalData: MeetingFormInput = {
      ...pendingFormData,
      notifyActionItemsOption: notificationData.notifyOption,
      notifyActionItemAssignees: notificationData.notifyAssignees,
    };

    setShowActionItemNotificationModal(false);
    setPendingFormData(null);
    onSave(finalData);
  };

  const handleActionItemNotificationCancel = () => {
    setShowActionItemNotificationModal(false);
    setPendingFormData(null);
  };

  // Purge staged document uploads (those attached to documents without ids)
  const purgeStagedDocumentUploads = async () => {
    try {
      const docs =
        (getValues("documents") as Array<{
          id?: string;
          attachments?: string[];
        }>) || [];
      const stagedIds = new Set<string>();
      for (const d of docs) {
        if (!d || d.id) continue; // only documents not yet saved
        const att: string[] = Array.isArray(d?.attachments)
          ? d.attachments || []
          : [];
        for (const fid of att) stagedIds.add(fid);
      }
      if (stagedIds.size === 0) return;
      await Promise.allSettled(
        Array.from(stagedIds).map((fid) => deleteDocumentFile(fid))
      );
    } catch {
      // best-effort
    }
  };

  // Best-effort purge on page unload (only affects staged files that never got saved)
  React.useEffect(() => {
    const onBeforeUnload = () => {
      void purgeStagedDocumentUploads();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <form onSubmit={handleSubmit(wrappedSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm text-black dark:text-gray-300 font-medium mb-1">
            Title
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>
          <input
            type="text"
            {...zRegister("title")}
            readOnly={makeReadOnly()}
            className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white  rounded-lg px-3 py-2"
          />
          {errors.title && (
            <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            Reference
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>
          <input
            type="text"
            {...zRegister("reference")}
            readOnly={makeReadOnly()}
            className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white rounded-lg px-3 py-2"
          />
          {errors.reference && (
            <p className="text-red-500 text-sm mt-1">
              {errors.reference.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            Venue
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>
          <input
            type="text"
            {...zRegister("venue")}
            readOnly={makeReadOnly()}
            className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white rounded-lg px-3 py-2"
            placeholder="Meeting location or venue"
          />
          {errors.venue && (
            <p className="text-red-500 text-sm mt-1">{errors.venue.message}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            Start Time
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
                disabled={!isAdmin}
                className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white rounded-lg px-3 py-2"
              />
            )}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            End Time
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
                  disabled={!isAdmin}
                  className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white rounded-lg px-3 py-2"
                />
              );
            }}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            Status
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>
          {/* Removed select dropdown and added a status badge */}
          <div
            className={`inline-block px-3 py-1 rounded-full font-semibold text-xs capitalize
              ${(() => {
                const status = watch("status") || mergedDefaults.status;
                if (status === "completed")
                  return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
                if (status === "cancelled")
                  return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
                if (status === "in-progress")
                  return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
                return "bg-gray-200 text-gray-800 dark:bg-gray-800 dark:text-gray-300";
              })()}
            `}
            title={watch("status") || mergedDefaults.status}
          >
            {watch("status") || mergedDefaults.status || "-"}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            Summary
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>
          <textarea
            {...zRegister("summary")}
            readOnly={makeReadOnly()}
            className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white rounded-lg px-3 py-2 h-40"
          />
          {errors.summary && (
            <p className="text-red-500 text-sm mt-1">
              {errors.summary.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-black dark:text-gray-300">
            Attendees (Users)
            <ReadOnlyIcon show={makeReadOnly()} />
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
              if (makeReadOnly()) return;
              setValue(
                "attendees",
                selected.map((s) => s.value)
              );
            }}
            isDisabled={makeReadOnly()}
            classNamePrefix="react-select"
            placeholder="Select individual attendees (optional)"
            // className="bg-white dark:bg-gray-800 text-black dark:text-white"
          />
          {errors.attendees && (
            <p className="text-red-500 text-sm mt-1">
              {errors.attendees.message}
            </p>
          )}
          <label className="block text-sm font-medium mb-1 mt-4 text-black dark:text-gray-300">
            Guest Attendees (All Users)
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>
          <Select
            isMulti
            options={users.map((u) => ({
              value: u.id,
              label: `${u.name} (${u.email})`,
            }))}
            value={users
              .filter((u) => (watch("alsoInAttendance") || []).includes(u.id))
              .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }))}
            onChange={(
              selected: MultiValue<{ value: string; label: string }>
            ) => {
              if (makeReadOnly()) return;
              setValue(
                "alsoInAttendance",
                selected.map((s) => s.value)
              );
            }}
            isDisabled={makeReadOnly()}
            classNamePrefix="react-select"
            placeholder="Select guest attendees from all users (optional)"
            // className="bg-white dark:bg-gray-800 text-black dark:text-white"
          />
          <label className="block text-sm font-medium mb-1 mt-4 text-black dark:text-gray-300">
            Attendees (Groups)
            <ReadOnlyIcon show={makeReadOnly()} />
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
              if (makeReadOnly()) return;
              setValue(
                "groupIds",
                selected.map((s) => s.value)
              );
            }}
            isDisabled={makeReadOnly()}
            classNamePrefix="react-select"
            placeholder="Select groups (optional)"
            // className="bg-white dark:bg-gray-800 text-black dark:text-white"
          />
        </div>
      </div>

      {/* Attendance panel: visible when status is in-progress or completed */}
      {(watch("status") === "in-progress" ||
        watch("status") === "completed") && (
        <div className="mt-2 border border-gray-200 dark:border-gray-700 rounded-lg">
          <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800 text-black dark:text-gray-50 rounded-t-lg">
            <div className="text-sm font-medium">Attendance</div>
            {/* <button
              type="button"
              className="text-xs px-2 py-1 rounded bg-blue-600 text-white"
              onClick={async () => {
                const meetingId = (getValues("id") as string) || "";
                if (!meetingId) return;
                try {
                  await (
                    await import("../../services/api")
                  ).initAttendance(meetingId);
                } catch (e) {
                  // swallow
                  console.log("Error ", e);
                }
              }}
            >
              Initialize
            </button> */}
          </div>
          <div className="divide-y">
            {(() => {
              // Build unique eligible attendees from selected users and selected groups' editor users
              const selectedUserIds = new Set<string>(
                (watch("attendees") || []) as string[]
              );
              // include guests
              (watch("alsoInAttendance") || []).forEach((uid: string) =>
                selectedUserIds.add(uid)
              );
              const selectedGroupIds = (watch("groupIds") || []) as string[];
              const groupUserIds = new Set<string>();
              selectedGroupIds.forEach((gid) => {
                const g = groupsWithEditors.find((gr) => gr.id === gid);
                if (g && Array.isArray(g.users)) {
                  g.users.forEach((u) => groupUserIds.add(u.id));
                }
              });
              const combinedIds = new Set<string>([
                ...Array.from(selectedUserIds),
                ...Array.from(groupUserIds),
              ]);
              const combinedUsers = editorUsers.filter((u) =>
                combinedIds.has(u.id)
              );
              const meetingIdForToggle =
                ((watch as unknown as (n: string) => unknown)("id") as
                  | string
                  | undefined) ||
                (getValues("id") as string) ||
                "";
              const statusForToggle =
                ((watch as unknown as (n: string) => unknown)("status") as
                  | string
                  | undefined) ||
                (getValues("status") as string) ||
                "";
              return combinedUsers.map((u) => (
                <AttendanceToggleRow
                  key={u.id}
                  user={u}
                  initialStatus={attendanceByUser[u.id]?.status}
                  meetingId={meetingIdForToggle}
                  canToggle={statusForToggle === "in-progress"}
                  onStatusChange={(newStatus) => {
                    setAttendanceByUser((prev) => ({
                      ...prev,
                      [u.id]: { ...prev[u.id], status: newStatus },
                    }));
                  }}
                />
              ));
            })()}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <label className=" text-sm font-medium mb-1 flex items-center text-black dark:text-gray-300">
            <button
              type="button"
              onClick={() => setAgendasExpanded((s) => !s)}
              aria-expanded={agendasExpanded}
              className="flex items-center gap-2 text-left p-0 mr-2"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  agendasExpanded ? "rotate-0" : "-rotate-90"
                } text-gray-600 dark:text-gray-300`}
              />
            </button>
            Agendas
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>

          {isAdmin && (
            <div>
              <button
                type="button"
                onClick={() =>
                  appendAgenda({
                    title: "",
                    comments: "",
                    discussion: "",
                    responses: "",
                    resolution: "",
                  })
                }
                className="mt-0 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded px-3 py-1 text-sm"
              >
                + Add Agenda
              </button>
            </div>
          )}
        </div>

        <div
          className={`overflow-hidden transition-all duration-300 ${
            agendasExpanded ? "max-h-[1000000px] mt-2" : "max-h-0"
          }`}
        >
          <AgendasPanel
            fields={agendaFields}
            control={control}
            watch={watch}
            setValue={setValue}
            isAdmin={isAdmin}
            remove={removeAgenda}
            isOwner={isOwner}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className=" text-sm font-medium mb-1 flex items-center text-black dark:text-gray-300">
            <button
              type="button"
              onClick={() => setDocumentsExpanded((s) => !s)}
              aria-expanded={documentsExpanded}
              className="flex items-center gap-2 text-left p-0 mr-2"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  documentsExpanded ? "rotate-0" : "-rotate-90"
                } text-gray-600 dark:text-gray-300`}
              />
            </button>
            Documents
          </label>

          {isAdmin && (
            <div>
              <button
                type="button"
                onClick={() => appendDocument({ title: "", description: "" })}
                className="mt-0 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded px-3 py-1 text-sm"
              >
                + Add Document
              </button>
            </div>
          )}
        </div>

        <div
          className={`overflow-hidden transition-all duration-300 ${
            documentsExpanded ? "max-h-[1000000px] mt-2" : "max-h-0"
          }`}
        >
          <DocumentsPanel
            fields={documentFields}
            watch={watch}
            setValue={setValue}
            isAdmin={isAdmin}
            remove={remove}
          />
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label className=" text-sm font-medium mb-1 flex items-center text-black dark:text-gray-300">
            <button
              type="button"
              onClick={() => setActionItemsExpanded((s) => !s)}
              aria-expanded={actionItemsExpanded}
              className="flex items-center gap-2 text-left p-0 mr-2"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${
                  actionItemsExpanded ? "rotate-0" : "-rotate-90"
                } text-gray-600 dark:text-gray-300`}
              />
            </button>
            Action Items (Optional)
            <ReadOnlyIcon show={makeReadOnly()} />
          </label>

          <div />
        </div>

        <div
          className={`overflow-hidden transition-all duration-300 ${
            actionItemsExpanded ? "mt-2" : "max-h-0"
          }`}
        >
          <ActionItemsPanel
            fields={actionItemFields}
            watch={watch}
            control={control}
            setValue={setValue}
            getValues={getValues}
            append={append}
            remove={remove}
            users={users}
            groups={groups}
            isAdmin={isAdmin}
            isEditor={isEditor}
            user={user}
            mergedDefaults={mergedDefaults}
            zRegister={zRegister}
          />
        </div>
      </div>
      {isAdmin && (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={async () => {
              await purgeStagedDocumentUploads();
              onCancel();
            }}
            className="bg-gray-200 text-gray-700 dark:text-gray-300 rounded px-4 py-2"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="bg-teal-600 text-white rounded px-4 py-2"
            disabled={loading}
          >
            {submitButtonText}
          </button>
        </div>
      )}

      <ActionItemNotificationModal
        isOpen={showActionItemNotificationModal}
        onClose={handleActionItemNotificationCancel}
        onConfirm={handleActionItemNotificationConfirm}
        newActionItems={
          pendingFormData?.actionItems?.filter(
            (item) =>
              !item.id && item.assigneeIds && item.assigneeIds.length > 0
          ) || []
        }
        allUsers={users}
      />
    </form>
  );
};

const AttendanceToggleRow: React.FC<{
  user: User;
  initialStatus?: "present" | "absent" | "late" | "excused";
  meetingId: string;
  canToggle: boolean;
  onStatusChange?: (status: "present" | "absent" | "late" | "excused") => void;
}> = ({ user, initialStatus, meetingId, canToggle, onStatusChange }) => {
  const [status, setStatus] = React.useState<
    "present" | "absent" | "late" | "excused" | undefined
  >(initialStatus);
  const [busy, setBusy] = React.useState(false);
  // React to any change from parent-provided initial status

  React.useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  const toggle = async () => {
    if (!meetingId || busy || !canToggle) return;
    setBusy(true);
    try {
      const next: "present" | "absent" =
        status === "present" ? "absent" : "present";
      const response = await (
        await import("../../services/api")
      ).markAttendance(meetingId, user.id, {
        status: next,
        checkIn: next === "present",
        checkOut: next !== "present",
        source: "manual",
      });
      const savedStatus = (response?.status as typeof next) || next;
      setStatus(savedStatus);
      if (onStatusChange) onStatusChange(savedStatus);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center justify-between px-3 py-2">
      <div className="flex items-center gap-3 min-w-0">
        {user.avatar ? (
          <img
            src={getAvatarUrl(user.avatar) || user.avatar}
            alt={user.name}
            className="h-8 w-8 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div className="h-8 w-8 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center text-xs text-gray-700 dark:text-gray-300 flex-shrink-0">
            {user.name?.slice(0, 1).toUpperCase() || "?"}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-sm font-medium truncate dark:text-gray-300">
            {user.name}
          </div>
          <div className="text-xs text-gray-500 truncate dark:text-gray-300">
            {user.email}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={!meetingId || busy || !canToggle}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
          status === "present" ? "bg-green-500" : "bg-gray-300 dark:bg-gray-700"
        }`}
        aria-pressed={status === "present"}
        title={
          canToggle
            ? "Toggle attendance"
            : "Attendance can only be modified while meeting is in-progress"
        }
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white dark:bg-gray-700 transition-transform duration-200 ${
            status === "present" ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
};
