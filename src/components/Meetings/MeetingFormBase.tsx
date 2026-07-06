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
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { meetingSchema } from "../../types/schemas/zod.schema";
import { deleteDocumentFile } from "../../services/appwrite";
import { useAuth } from "../../hooks/useAuth";
import { authFetch } from "../../services/api";
import { getAvatarUrl } from "../../services/appwrite";
import useDeptRole from "../../hooks/useDeptRole";
import { ControlPanel } from "../Common/ControlPanel";
import { UserAvatar } from "../Common/UserAvatar";
import { StatusPill } from "../Common/ListView";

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

const ReadOnlyIcon: React.FC<{ show: boolean }> = ({ show }) =>
  show ? (
    <span className="ml-2 text-slate-400 group-hover:text-slate-500 transition-colors cursor-help" title="Read Only">
      <Lock className="w-3.5 h-3.5" />
    </span>
  ) : null;

export const MeetingFormBase: React.FC<{
  users: User[];
  groups?: Group[];
  onSave: SubmitHandler<MeetingFormInput>;
  onCancel: () => void;
  loading: boolean;
  submitButtonText?: string;
  defaultValues?: Partial<MeetingFormInput>;
  breadcrumbs?: { label: string; href?: string }[];
  title?: string;
  initialMode?: "view" | "edit";
}> = ({
  users,
  groups: propGroups = [],
  onSave,
  onCancel,
  loading,
  submitButtonText = "Save",
  defaultValues,
  breadcrumbs = [],
  title = "Meeting",
  initialMode = "view",
}) => {
  const { user } = useAuth();
  const [mode, setMode] = React.useState<"view" | "edit">(initialMode);
  const navigate = useNavigate();

  // Sync mode with URL if needed
  React.useEffect(() => {
    const meetingId = (defaultValues as any)?.id;
    if (!meetingId) return;

    if (mode === "edit" && !window.location.pathname.endsWith("/edit")) {
      navigate(`/meetings/${meetingId}/edit`, { replace: true });
    } else if (mode === "view" && window.location.pathname.endsWith("/edit")) {
      navigate(`/meetings/${meetingId}`, { replace: true });
    }
  }, [mode, defaultValues, navigate]);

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
    <div className="mb-8">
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
        <div className="md:col-span-2">
          <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-2 block">
            Date & Time
          </label>
          <div className="flex items-center gap-3">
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
                  className="flex-1"
                />
              )}
            />
            <span className="text-slate-400 font-medium">to</span>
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
                  className="w-32"
                />
              )}
            />
          </div>
        </div>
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
    <div className="mb-8">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 border-b border-[var(--border-input)] pb-2">
        Participants & Executive Summary
      </h3>
      <div className="space-y-8">
        <FormField label="Executive Summary" stacked>
          <MinimalTextArea
            {...zRegister("summary")}
            readOnly={makeReadOnly()}
            placeholder="Provide a high-level summary..."
            rows={3}
          />
        </FormField>
        <FormGrid>
          <FormField label="Individual Attendees">
            <Select
              isMulti
              options={editorUsers
                .filter((u) => !(watch("alsoInAttendance") || []).includes(u.id))
                .map((u) => ({ value: u.id, label: u.name }))}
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
          <div className="md:col-span-2 border-t border-slate-200 dark:border-slate-700 my-4"></div>
          <FormField label="Guest Attendees">
            <Select
              isMulti
              options={users
                .filter((u) => !(watch("attendees") || []).includes(u.id))
                .map((u) => ({ value: u.id, label: u.name }))}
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
    <div className="mt-4">
      <div className="flex items-center justify-between mb-3 border-b border-slate-200 dark:border-slate-700 pb-1.5">
        <h3 className="text-base font-bold text-gray-900 dark:text-white">
          Meeting Agendas
        </h3>
        {isAdmin && mode === "edit" && (
          <button
            type="button"
            onClick={() => appendAgenda({ title: "", comments: "", discussion: "", responses: "", resolution: "" })}
            className="text-xs font-bold text-[var(--color-primary)] hover:underline uppercase tracking-widest"
          >
            + Add a line
          </button>
        )}
      </div>
      <AgendasPanel
        fields={agendaFields}
        control={control}
        watch={watch}
        setValue={setValue}
        isAdmin={isAdmin && mode === "edit"}
        remove={removeAgenda}
        isOwner={isOwner}
      />
    </div>
  );

  const AttendanceSection = (
    (watch("status") === "in-progress" || watch("status") === "completed") ? (
      <div className="mt-4">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3 border-b border-slate-200 dark:border-slate-700 pb-1.5">
          Attendance
        </h3>
        <div className="border border-slate-200 dark:border-slate-700 rounded-[4px] overflow-hidden bg-[var(--theme-surface)] dark:bg-slate-900">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-3 py-1.5 w-1/2">Attendee</th>
                <th className="px-3 py-1.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(() => {
                const selectedUserIds = new Set<string>((watch("attendees") || []) as string[]);
                (watch("alsoInAttendance") || []).forEach((uid: string) => selectedUserIds.add(uid));
                const combinedUsers = users.filter((u) => selectedUserIds.has(u.id));
                const meetingIdForToggle = (watch("id" as any) as string) || (getValues("id" as any) as string) || "";
                const statusForToggle = (watch("status") as string) || (getValues("status") as string) || "";
                
                return combinedUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <UserAvatar name={u.name} avatar={u.avatar} size="xs" />
                        <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-1.5">
                      <AttendanceToggleRow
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
                        compact
                      />
                    </td>
                  </tr>
                ));
              })()}
            </tbody>
          </table>
        </div>
      </div>
    ) : null
  );

  const controlPanelActions = isAdmin ? (
    <div className="flex items-center gap-2">
      {mode === "view" ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMode("edit");
          }}
          className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 shadow-sm transition-all active:scale-95"
        >
          Edit
        </button>
      ) : (
        <>
          <button
            type="submit"
            form="meeting-form"
            disabled={loading}
            className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 shadow-sm transition-all active:scale-95 disabled:opacity-50"
          >
            {submitButtonText}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (initialMode === "edit") {
                await purgeStagedDocumentUploads();
                onCancel();
              } else {
                setMode("view");
                reset(mergedDefaults);
              }
            }}
            className="px-4 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold hover:bg-slate-50 transition-all active:scale-95 shadow-sm"
          >
            Discard
          </button>
        </>
      )}
    </div>
  ) : (
    <button
      type="button"
      onClick={onCancel}
      className="px-4 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold hover:bg-slate-50 transition-all shadow-sm"
    >
      Back
    </button>
  );

  const taskCount = (defaultValues as any)?.actionItems?.length || 0;

  const smartButtons = (
    <button
      type="button"
      onClick={() => navigate(`/tasks?meetingId=${(defaultValues as any)?.id}`)}
      className="flex flex-col items-center justify-center min-w-[70px] h-10 px-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700 rounded-[4px]"
    >
      <span className="text-[14px] font-bold text-slate-900 dark:text-white leading-none">{taskCount}</span>
      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Tasks</span>
    </button>
  );

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel 
        title={title}
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
        leftActions={controlPanelActions}
      />

      <form id="meeting-form" onSubmit={handleSubmit(wrappedSubmit)} className="flex-1 overflow-y-auto p-2 sm:p-4">
        <FormSheet 
          title={null as any} 
          actions={null as any} 
          pipeline={pipeline}
          smartButtons={smartButtons}
        >
          <div className="p-4">
            <div className="space-y-6">
              {/* Basic Information Section */}
              <div className="mb-4">
                <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3 border-b border-slate-200 dark:border-slate-700 pb-1.5">
                  Basic Information
                </h3>
                <FormGrid>
                  <FormField label="Meeting Title" error={errors.title?.message}>
                    {mode === "view" ? (
                      <span className="text-[14px] font-bold text-slate-800 dark:text-slate-100 py-1">{watch("title")}</span>
                    ) : (
                      <MinimalInput
                        {...zRegister("title")}
                        readOnly={makeReadOnly()}
                        placeholder="e.g. Quarterly Strategic Review"
                      />
                    )}
                  </FormField>
                  <FormField label="Reference Number" error={errors.reference?.message}>
                    {mode === "view" ? (
                      <span className="text-[14px] text-slate-600 dark:text-slate-300 py-1 font-mono">{watch("reference")}</span>
                    ) : (
                      <MinimalInput
                        {...zRegister("reference")}
                        readOnly={makeReadOnly()}
                        placeholder="REF-2024-001"
                      />
                    )}
                  </FormField>
                  <FormField label="Venue / Location" error={errors.venue?.message}>
                    {mode === "view" ? (
                      <span className="text-[14px] text-slate-600 dark:text-slate-300 py-1">{watch("venue") || "N/A"}</span>
                    ) : (
                      <MinimalInput
                        {...zRegister("venue")}
                        readOnly={makeReadOnly()}
                        placeholder="Boardroom A / Zoom"
                      />
                    )}
                  </FormField>
                  <div className="md:col-span-2">
                    <label className="text-[13px] font-medium text-slate-700 dark:text-slate-300 mb-2 block">
                      Date & Time
                    </label>
                    {mode === "view" ? (
                      <div className="flex items-center gap-3">
                        <span className="text-[14px] text-slate-600 dark:text-slate-300 py-1">
                          {watch("startTime") ? new Date(watch("startTime") as any).toLocaleString() : "N/A"}
                        </span>
                        <span className="text-slate-400 font-medium">to</span>
                        <span className="text-[14px] text-slate-600 dark:text-slate-300 py-1">
                          {watch("endTime") ? new Date(watch("endTime") as any).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "N/A"}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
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
                              className="flex-1"
                            />
                          )}
                        />
                        <span className="text-slate-400 font-medium">to</span>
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
                              className="w-32"
                            />
                          )}
                        />
                      </div>
                    )}
                  </div>
                  <FormField label="Status">
                    {mode === "view" ? (
                      <div className="py-1">
                        <StatusPill 
                          label={watch("status") || "scheduled"} 
                          type={watch("status") === 'completed' ? 'success' : watch("status") === 'in-progress' ? 'primary' : 'neutral'} 
                        />
                      </div>
                    ) : (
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
                    )}
                  </FormField>
                </FormGrid>

                <div className="mt-4">
                  <div className="flex items-center justify-between mb-3 border-b border-slate-200 dark:border-slate-700 pb-1.5">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-gray-900 dark:text-white">
                        Documents
                      </h3>
                      {documentFields.length > 0 && (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                          {documentFields.length}
                        </span>
                      )}
                    </div>
                    {isAdmin && mode === "edit" && (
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
                    isAdmin={isAdmin && mode === "edit"}
                    remove={removeDocument}
                  />
                </div>
              </div>

              {/* Participants & Executive Summary Section */}
              <div className="mb-4">
                <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3 border-b border-slate-200 dark:border-slate-700 pb-1.5">
                  Participants & Executive Summary
                </h3>
                <div className="space-y-4">
                  <FormField label="Executive Summary" stacked>
                    {mode === "view" ? (
                      <p className="text-[14px] text-slate-700 dark:text-slate-300 leading-relaxed py-1 whitespace-pre-wrap">
                        {watch("summary") || "No summary provided."}
                      </p>
                    ) : (
                      <MinimalTextArea
                        {...zRegister("summary")}
                        readOnly={makeReadOnly()}
                        placeholder="Provide a high-level summary..."
                        rows={3}
                      />
                    )}
                  </FormField>
                  <FormGrid>
                    <FormField label="Individual Attendees">
                      {mode === "view" ? (
                        <div className="flex flex-wrap gap-2 py-1">
                          {editorUsers
                            .filter((u) => (watch("attendees") || []).includes(u.id))
                            .map((u) => (
                              <span key={u.id} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-[4px] text-[12px] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                {u.name}
                              </span>
                            ))}
                        </div>
                      ) : (
                        <Select
                          isMulti
                          options={editorUsers
                            .filter((u) => !(watch("alsoInAttendance") || []).includes(u.id))
                            .map((u) => ({ value: u.id, label: u.name }))}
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
                      )}
                    </FormField>
                    <div className="md:col-span-2 border-t border-slate-200 dark:border-slate-700 my-4"></div>
                    <FormField label="Guest Attendees">
                      {mode === "view" ? (
                        <div className="flex flex-wrap gap-2 py-1">
                          {users
                            .filter((u) => (watch("alsoInAttendance") || []).includes(u.id))
                            .map((u) => (
                              <span key={u.id} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded-[4px] text-[12px] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                {u.name}
                              </span>
                            ))}
                        </div>
                      ) : (
                        <Select
                          isMulti
                          options={users
                            .filter((u) => !(watch("attendees") || []).includes(u.id))
                            .map((u) => ({ value: u.id, label: u.name }))}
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
                      )}
                    </FormField>
                  </FormGrid>
                </div>
              </div>

              {AgendasSection}
              {AttendanceSection}
            </div>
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
    </div>
  );
};

const AttendanceToggleRow: React.FC<{
  user: User;
  initialStatus?: "present" | "absent" | "late" | "excused";
  meetingId: string;
  canToggle: boolean;
  onStatusChange?: (status: "present" | "absent" | "late" | "excused") => void;
  compact?: boolean;
}> = ({ user, initialStatus, meetingId, canToggle, onStatusChange, compact }) => {
  const [status, setStatus] = React.useState<"present" | "absent" | "late" | "excused" | undefined>(initialStatus);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { setStatus(initialStatus); }, [initialStatus]);

  if (compact) {
    return (
      <div className="flex items-center gap-1">
        {[
          { id: 'present', label: 'P', color: 'bg-emerald-500 text-white', inactive: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 hover:bg-emerald-100' },
          { id: 'absent', label: 'A', color: 'bg-rose-500 text-white', inactive: 'bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 hover:bg-rose-100' },
          { id: 'late', label: 'L', color: 'bg-amber-500 text-white', inactive: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 hover:bg-amber-100' },
          { id: 'excused', label: 'E', color: 'bg-blue-500 text-white', inactive: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 hover:bg-blue-100' }
        ].map((opt) => {
          const isActive = status === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={!canToggle || busy}
              onClick={async () => {
                if (!meetingId || busy) return;
                const next = opt.id as any;
                setStatus(next);
                setBusy(true);
                try {
                  await authFetch(`/api/meetings/${meetingId}/attendance/${user.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ status: next }),
                  });
                  onStatusChange?.(next);
                } catch (e) {
                  console.error(e);
                  setStatus(status);
                } finally {
                  setBusy(false);
                }
              }}
              title={opt.id.toUpperCase()}
              className={`w-7 h-7 rounded-[4px] flex items-center justify-center text-[10px] font-black transition-all ${isActive ? opt.color : opt.inactive} ${!canToggle ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  const initials = user.name ? user.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase() : "?";

  return (
    <div className="flex items-center justify-between p-4 bg-[#FAF9F5]/50 dark:bg-gray-900/30 rounded-2xl border border-gray-100 dark:border-gray-700 transition-all hover:bg-[var(--theme-surface)] dark:hover:bg-gray-800 shadow-sm">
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
            { id: 'present', label: 'P', color: 'text-green-600 dark:text-green-400 bg-[var(--theme-surface)] dark:bg-gray-800 shadow-sm' },
            { id: 'absent', label: 'A', color: 'text-gray-500 dark:text-gray-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50' },
            { id: 'late', label: 'L', color: 'text-yellow-600 dark:text-yellow-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50' },
            { id: 'excused', label: 'E', color: 'text-blue-600 dark:text-blue-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50' }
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
                  setBusy(true);
                  try {
                    await authFetch(`/api/meetings/${meetingId}/attendance/${user.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ status: next }),
                    });
                    onStatusChange?.(next);
                  } catch (e) {
                    console.error(e);
                    setStatus(status);
                  } finally {
                    setBusy(false);
                  }
                }}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black transition-all ${isActive ? opt.color : 'text-gray-400 hover:bg-[var(--theme-surface)]/50 dark:hover:bg-gray-800/50'}`}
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
