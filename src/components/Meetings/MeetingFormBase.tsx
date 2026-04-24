import Select from "react-select";
import React from "react";
import { Lock, Info, MapPin, Clock, User as UserIcon, CheckSquare, FileText } from "lucide-react";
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

import { z } from "zod";
import ActionItemsPanel from "./ActionItemsPanel";
import AgendasPanel from "./AgendasPanel";
import DocumentsPanel from "./DocumentsPanel";
import { ActionItemNotificationModal } from "./ActionItemNotificationModal";
import { FormSheet } from "../Common/FormSheet";
import {
  FormGrid,
  FormField,
  MinimalInput,
  MinimalSelect,
  MinimalTextArea,
} from "../Common/FormFields";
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
    resolver: zodResolver(meetingSchema) as any,
    defaultValues,
  });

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

  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  const { getMyRole, getAdminIds } = useDeptRole();

  const watchedDepartmentId = watch("departmentId" as any);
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
  const isAdmin = canEdit;
  const isEditor = false;
  const isViewer = !canEdit;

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
    remove: removeActionItem,
  } = useFieldArray({ control, name: "actionItems" });

  const {
    fields: agendaFields,
    append: appendAgenda,
    remove: removeAgenda,
  } = useFieldArray({
    control,
    name: "agendas",
  });

  const { fields: documentFields, append: appendDocument, remove: removeDocument } = useFieldArray({
    control,
    name: "documents",
  });

  React.useEffect(() => {
    if (defaultValues) {
      reset({
        ...mergedDefaults,
      });
    }
  }, [mergedDefaults, reset, defaultValues]);

  const [localGroups, setLocalGroups] = React.useState<Group[]>([]);

  React.useEffect(() => {
    let mounted = true;
    if ((propGroups && propGroups.length > 0) || localGroups.length > 0) return;
    (async () => {
      try {
        const res = await authFetch(`/api/groups`);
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

  const groups = propGroups && propGroups.length > 0 ? propGroups : localGroups;
  const editorUsers = users;

  React.useEffect(() => {
    const attendeeSet = new Set<string>((watch("attendees") || []) as string[]);
    (watch("alsoInAttendance") || []).forEach((uid: string) => attendeeSet.add(uid));

    (watch("groupIds" as any) || []).forEach((gid: string) => {
      const g = groups.find((gr) => gr.id === gid);
      if (!g || !g.users) return;

      const deptId = (getValues("departmentId" as any) as string) || (mergedDefaults && (mergedDefaults.departmentId as string));

      if (!deptId) {
        g.users?.forEach((u) => attendeeSet.add(u.id));
        return;
      }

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
          g.users?.forEach((u) => attendeeSet.add(u.id));
        }
      })();
    });

    actionItemFields.forEach((_, idx) => {
      const currentAssignees = (watch(`actionItems.${idx}.assigneeIds`) || []) as string[];
      const filtered = currentAssignees.filter((id) => attendeeSet.has(id));
      if (filtered.length !== currentAssignees.length || filtered.some((v, i) => v !== currentAssignees[i])) {
        setValue(`actionItems.${idx}.assigneeIds`, filtered);
      }
    });
  }, [
    watch("attendees"),
    watch("alsoInAttendance"),
    watch("groupIds" as any),
    actionItemFields.length,
    actionItemFields,
    groups,
    setValue,
    watch,
    getValues,
    mergedDefaults,
    getAdminIds,
  ]);

  const makeReadOnly = () => {
    if (isViewer) return true;
    if (isEditor) return true;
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

  const [agendasExpanded, setAgendasExpanded] = React.useState(true);
  const [actionItemsExpanded, setActionItemsExpanded] = React.useState(true);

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

  React.useEffect(() => {
    const meetingId = (getValues("id") as string) || "";
    const meetingStatus = getValues("status") as string | undefined;
    let cancelled = false;
    if (!meetingId || (meetingStatus !== "in-progress" && meetingStatus !== "completed")) return;
    (async () => {
      try {
        const res = await (await import("../../services/api")).getAttendance(meetingId);
        if (cancelled) return;
        if (Array.isArray(res)) {
          const map: Record<string, any> = {};
          res.forEach((r) => {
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
    return () => { cancelled = true; };
  }, [watch("status"), getValues]);

  const [showActionItemNotificationModal, setShowActionItemNotificationModal] = React.useState(false);
  const [pendingFormData, setPendingFormData] = React.useState<MeetingFormInput | null>(null);

  const wrappedSubmit = (data: unknown) => {
    const formData = data as MeetingFormInput;
    const actionItems = formData.actionItems || [];
    const newActionItems = actionItems.filter((item) => !item.id && item.assigneeIds && item.assigneeIds.length > 0);
    if (newActionItems.length > 0) {
      setPendingFormData(formData);
      setShowActionItemNotificationModal(true);
      return;
    }
    return onSave(formData);
  };

  const handleActionItemNotificationConfirm = (notificationData: {
    notifyOption: "none" | "all" | "selected";
    notifyAssignees?: string[];
  }) => {
    if (!pendingFormData) return;
    const finalData: MeetingFormInput = {
      ...pendingFormData,
      notifyActionItemsOption: notificationData.notifyOption as any,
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

  const purgeStagedDocumentUploads = async () => {
    try {
      const docs = (getValues("documents") as any[]) || [];
      const stagedIds = new Set<string>();
      for (const d of docs) {
        if (!d || d.id) continue;
        const att: string[] = Array.isArray(d?.attachments) ? d.attachments : [];
        for (const fid of att) stagedIds.add(fid);
      }
      if (stagedIds.size === 0) return;
      await Promise.allSettled(Array.from(stagedIds).map((fid) => deleteDocumentFile(fid)));
    } catch { /* best-effort */ }
  };

  React.useEffect(() => {
    const onBeforeUnload = () => { void purgeStagedDocumentUploads(); };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const pipeline = [
    {
      id: "scheduled",
      label: "Scheduled",
      isActive: watch("status") === "scheduled" || !watch("status"),
      isCompleted: ["in-progress", "completed"].includes(watch("status") || ""),
    },
    {
      id: "in-progress",
      label: "In Progress",
      isActive: watch("status") === "in-progress",
      isCompleted: watch("status") === "completed",
    },
    {
      id: "completed",
      label: "Completed",
      isActive: watch("status") === "completed",
      isCompleted: false,
    },
  ];

  const BasicInformationSection = (
    <div className="mb-12">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 border-b border-[var(--border-input)] pb-2">
        Basic Information
      </h3>
      <FormGrid>
        <FormField label="Meeting Title" error={errors.title?.message}>
          <MinimalInput
            {...zRegister("title")}
            readOnly={makeReadOnly()}
            placeholder="e.g. Quarterly Strategic Review"
          />
        </FormField>
        <FormField label="Reference Number" error={errors.reference?.message}>
          <MinimalInput
            {...zRegister("reference")}
            readOnly={makeReadOnly()}
            placeholder="REF-2024-001"
          />
        </FormField>
        <FormField label="Venue / Location" error={errors.venue?.message}>
          <MinimalInput
            {...zRegister("venue")}
            readOnly={makeReadOnly()}
            placeholder="Boardroom A / Zoom"
          />
        </FormField>
        <FormField label="Start Date & Time">
          <Controller
            control={control}
            name="startTime"
            render={({ field }) => (
              <MinimalInput
                type="datetime-local"
                {...field}
                value={
                  field.value instanceof Date
                    ? new Date(
                        field.value.getTime() -
                          field.value.getTimezoneOffset() * 60000
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ""
                }
                onChange={(e) => {
                  const newDate = e.target.value
                    ? new Date(e.target.value)
                    : null;
                  field.onChange(newDate);
                  if (newDate) {
                    const currentEnd = getValues("endTime");
                    const end = currentEnd
                      ? new Date(currentEnd)
                      : new Date(newDate);
                    if (!currentEnd) end.setHours(end.getHours() + 1);
                    end.setFullYear(
                      newDate.getFullYear(),
                      newDate.getMonth(),
                      newDate.getDate()
                    );
                    setValue("endTime", end, {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                  }
                }}
                disabled={!isAdmin}
              />
            )}
          />
        </FormField>
        <FormField label="End Time">
          <Controller
            control={control}
            name="endTime"
            render={({ field }) => (
              <MinimalInput
                type="time"
                value={
                  field.value instanceof Date
                    ? field.value.toTimeString().slice(0, 5)
                    : ""
                }
                onChange={(e) => {
                  const [h, m] = e.target.value.split(":");
                  const base = getValues("startTime")
                    ? new Date(getValues("startTime")!)
                    : new Date();
                  base.setHours(parseInt(h, 10), parseInt(m, 10), 0, 0);
                  field.onChange(base);
                }}
                disabled={!isAdmin}
              />
            )}
          />
        </FormField>
        <FormField label="Status">
          <MinimalSelect
            {...zRegister("status")}
            disabled={!isAdmin}
            value={watch("status") || "scheduled"}
          >
            <option value="scheduled">Scheduled</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </MinimalSelect>
        </FormField>
      </FormGrid>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-md font-bold text-gray-700 dark:text-gray-300">
            Documents
          </h3>
          {isAdmin && (
            <button
              type="button"
              onClick={() => appendDocument({ title: "", description: "" })}
              className="text-xs font-bold text-[var(--color-primary)] hover:underline uppercase tracking-widest"
            >
              + Add Document
            </button>
          )}
        </div>
        <DocumentsPanel
          fields={documentFields}
          watch={watch}
          setValue={setValue}
          isAdmin={isAdmin}
          remove={removeDocument}
        />
      </div>
    </div>
  );

  const ParticipantsSummarySection = (
    <div className="mb-12">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 border-b border-[var(--border-input)] pb-2">
        Participants & Executive Summary
      </h3>
      <div className="space-y-8">
        <FormField label="Executive Summary">
          <MinimalTextArea
            {...zRegister("summary")}
            readOnly={makeReadOnly()}
            placeholder="Provide a high-level summary..."
            rows={5}
          />
        </FormField>
        <FormGrid>
          <FormField label="Individual Attendees">
            <Select
              isMulti
              options={editorUsers.map((u) => ({ value: u.id, label: u.name }))}
              value={editorUsers
                .filter((u) => (watch("attendees") || []).includes(u.id))
                .map((u) => ({ value: u.id, label: u.name }))}
              onChange={(s) =>
                !makeReadOnly() &&
                setValue("attendees", s ? s.map((x) => x.value) : [])
              }
              isDisabled={makeReadOnly()}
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
          <FormField label="Guest Attendees">
            <Select
              isMulti
              options={users.map((u) => ({ value: u.id, label: u.name }))}
              value={users
                .filter((u) => (watch("alsoInAttendance") || []).includes(u.id))
                .map((u) => ({ value: u.id, label: u.name }))}
              onChange={(s) =>
                !makeReadOnly() &&
                setValue("alsoInAttendance", s ? s.map((x) => x.value) : [])
              }
              isDisabled={makeReadOnly()}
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
        </FormGrid>
      </div>
    </div>
  );

  const AgendasSection = (
    <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 border border-gray-100 dark:border-gray-700 shadow-sm">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50 dark:border-gray-700/50">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setAgendasExpanded(s=>!s)} className={`p-2 rounded-xl transition-all ${agendasExpanded ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-600' : 'bg-gray-50 text-gray-400'}`}>
            <CheckSquare className="w-5 h-5" />
          </button>
          <div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">Meeting Agendas <ReadOnlyIcon show={makeReadOnly()} /></h3>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">Discussion points and resolutions</p>
          </div>
        </div>
        {isAdmin && (
          <button type="button" onClick={() => appendAgenda({ title: "", comments: "", discussion: "", responses: "", resolution: "" })} className="px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-black uppercase tracking-widest">
            + Add Agenda
          </button>
        )}
      </div>
      <div className={`overflow-hidden transition-all duration-500 ${agendasExpanded ? "max-h-[100000px] opacity-100" : "max-h-0 opacity-0"}`}>
        <AgendasPanel fields={agendaFields} control={control} watch={watch} setValue={setValue} isAdmin={isAdmin} remove={removeAgenda} isOwner={isOwner} />
      </div>
    </div>
  );

  const ActionItemsSection = (
    <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 border border-gray-100 dark:border-gray-700 shadow-sm">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50 dark:border-gray-700/50">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setActionItemsExpanded(s=>!s)} className={`p-2 rounded-xl transition-all ${actionItemsExpanded ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600' : 'bg-gray-50 text-gray-400'}`}>
            <CheckSquare className="w-5 h-5" />
          </button>
          <div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">Action Items <ReadOnlyIcon show={makeReadOnly()} /></h3>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">Operational tasks and assignments</p>
          </div>
        </div>
      </div>
      <div className={`overflow-hidden transition-all duration-500 ${actionItemsExpanded ? "max-h-[100000px] opacity-100" : "max-h-0 opacity-0"}`}>
        <ActionItemsPanel fields={actionItemFields} watch={watch} control={control} setValue={setValue} getValues={getValues} append={append} remove={removeActionItem} users={users} groups={groups} isAdmin={isAdmin} isEditor={isEditor} user={user} mergedDefaults={mergedDefaults} zRegister={zRegister} />
      </div>
    </div>
  );

  const AttendanceSection = (
    (watch("status") === "in-progress" || watch("status") === "completed") ? (
      <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 border border-gray-100 dark:border-gray-700 shadow-sm">
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-50 dark:border-gray-700/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-green-50 dark:bg-green-900/30 rounded-xl text-green-600 dark:text-green-400">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900 dark:text-white tracking-tight">Real-time Attendance</h3>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-0.5">Live participation tracking</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {(() => {
            const selectedUserIds = new Set<string>((watch("attendees") || []) as string[]);
            (watch("alsoInAttendance") || []).forEach((uid: string) => selectedUserIds.add(uid));
            const combinedIds = new Set<string>([...Array.from(selectedUserIds)]);
            const combinedUsers = users.filter((u) => combinedIds.has(u.id));
            const meetingIdForToggle = (watch("id" as any) as string) || (getValues("id" as any) as string) || "";
            const statusForToggle = (watch("status") as string) || (getValues("status") as string) || "";
            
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
    ) : null
  );

  const actions = isAdmin ? (
    <div className="flex gap-2">
      <button
        type="submit"
        disabled={loading}
        className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded font-medium hover:opacity-90 disabled:opacity-50 text-sm"
      >
        {submitButtonText}
      </button>
      <button
        type="button"
        onClick={async () => {
          await purgeStagedDocumentUploads();
          onCancel();
        }}
        className="px-4 py-1.5 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded font-medium hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors text-sm"
      >
        Discard
      </button>
    </div>
  ) : null;

  return (
    <form onSubmit={handleSubmit(wrappedSubmit)}>
      <FormSheet title="Meeting Details" actions={actions} pipeline={pipeline}>
        <div className="space-y-12">
          {BasicInformationSection}
          {ParticipantsSummarySection}
          {AgendasSection}
          {ActionItemsSection}
          {AttendanceSection}
        </div>
      </FormSheet>

      <ActionItemNotificationModal
        isOpen={showActionItemNotificationModal}
        onClose={handleActionItemNotificationCancel}
        onConfirm={handleActionItemNotificationConfirm}
        newActionItems={
          pendingFormData?.actionItems?.filter(
            (item) => !item.id && item.assigneeIds && item.assigneeIds.length > 0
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
  const [status, setStatus] = React.useState<"present" | "absent" | "late" | "excused" | undefined>(initialStatus);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { setStatus(initialStatus); }, [initialStatus]);

  const initials = user.name ? user.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase() : "?";

  return (
    <div className="flex items-center justify-between p-4 bg-gray-50/50 dark:bg-gray-900/30 rounded-2xl border border-gray-100 dark:border-gray-700 transition-all hover:bg-white dark:hover:bg-gray-800 shadow-sm">
      <div className="flex items-center gap-4 min-w-0">
        <div className="relative">
          {user.avatar ? (
            <img src={getAvatarUrl(user.avatar) || user.avatar} alt={user.name} className="h-10 w-10 rounded-full object-cover border-2 border-white dark:border-gray-600 shadow-sm" />
          ) : (
            <div className="h-10 w-10 rounded-full bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200 border-2 border-white dark:border-gray-600 flex items-center justify-center text-xs font-black shadow-sm">{initials}</div>
          )}
          <div className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-gray-800 ${status === "present" ? "bg-green-500" : status === "late" ? "bg-yellow-500" : status === "excused" ? "bg-blue-500" : "bg-gray-400"}`} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-black truncate text-gray-900 dark:text-white capitalize">{user.name}</div>
          <div className="text-[10px] font-bold text-gray-400 truncate uppercase tracking-widest mt-0.5">{status || "Absent"}</div>
        </div>
      </div>
      
      {canToggle && (
        <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-xl gap-1 ml-4">
          {[
            { id: 'present', label: 'P', color: 'text-green-600 dark:text-green-400 bg-white dark:bg-gray-800 shadow-sm' },
            { id: 'absent', label: 'A', color: 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-800/50' },
            { id: 'late', label: 'L', color: 'text-yellow-600 dark:text-yellow-400 hover:bg-white/50 dark:hover:bg-gray-800/50' },
            { id: 'excused', label: 'E', color: 'text-blue-600 dark:text-blue-400 hover:bg-white/50 dark:hover:bg-gray-800/50' }
          ].map((opt) => {
            const isActive = status === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={async () => {
                  if (!meetingId || busy) return;
                  const next = opt.id as any;
                  setStatus(next);
                  if (onStatusChange) onStatusChange(next);
                  setBusy(true);
                  try {
                    await (await import("../../services/api")).markAttendance(meetingId, user.id, {
                      status: next,
                      checkIn: next === "present",
                      checkOut: next !== "present",
                      source: "manual",
                    });
                  } finally { setBusy(false); }
                }}
                className={`w-8 h-8 flex items-center justify-center rounded-lg text-[10px] font-black transition-all ${isActive ? opt.color : 'text-gray-400 dark:text-gray-500 hover:bg-white/30 dark:hover:bg-gray-800/30'}`}
                title={opt.id.charAt(0).toUpperCase() + opt.id.slice(1)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
