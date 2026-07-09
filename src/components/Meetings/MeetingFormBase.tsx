import Select from "react-select";
import React from "react";
import { Lock, Info, MapPin, Clock, User as UserIcon, CheckSquare, FileText } from "lucide-react";
import { Input, Button, Select as AntSelect, DatePicker } from "antd";
import dayjs from "dayjs";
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
import { authFetch, getAttendance } from "../../services/api";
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
    defaultValues: {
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
    },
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
    if (defaultValues && Object.keys(defaultValues).length > 0) {
      reset(defaultValues as Partial<MeetingFormInput>, { 
        keepDefaultValues: false,
        keepValues: false
      });
    }
  }, [defaultValues, reset]);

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

  const [agendasExpanded, setAgendasExpanded] = React.useState(false);
  const [actionItemsExpanded, setActionItemsExpanded] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<'details' | 'participants' | 'summary' | 'agenda' | 'attendance' | 'documents' | 'actionItems'>('details');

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
        const res = await getAttendance(meetingId);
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
          {watch("startTime") && watch("endTime") && (() => {
            const start = new Date(watch("startTime"));
            const end = new Date(watch("endTime"));
            end.setFullYear(start.getFullYear(), start.getMonth(), start.getDate());
            const diffMs = end.getTime() - start.getTime();
            const diffMins = Math.round(diffMs / 60000);
            const hours = Math.floor(diffMins / 60);
            const mins = diffMins % 60;
            if (diffMins > 0) {
              return (
                <div className="mt-2 text-[11px] text-slate-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>Duration: {hours > 0 ? `${hours}h ` : ""}{mins > 0 ? `${mins}m` : ""}</span>
                </div>
              );
            }
            return null;
          })()}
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
                valueContainer: (base) => ({
                  ...base,
                  padding: "8px 0",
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
                valueContainer: (base) => ({
                  ...base,
                  padding: "8px 0",
                }),
              }}
            />
          </FormField>
        </FormGrid>
      </div>
    </div>
  );

  const AgendasSection = (
    <div>
      <Button
        type="text"
        block
        onClick={() => setActiveTab(activeTab === 'agenda' ? 'details' : 'agenda')}
        className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700"
      >
        <div className="flex items-center gap-2">
          <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Meeting Agendas
          </h3>
          <span className="text-[10px] font-medium text-slate-500">
            {agendaFields.length}
          </span>
        </div>
      </Button>
      {activeTab === 'agenda' && (
        <div className="py-2">
          <AgendasPanel
            fields={agendaFields}
            control={control}
            watch={watch}
            setValue={setValue}
            isAdmin={isAdmin && mode === "edit"}
            remove={removeAgenda}
            isOwner={isOwner}
          />
          {isAdmin && mode === "edit" && (
            <Button
              type="text"
              size="small"
              onClick={() => appendAgenda({ title: "", comments: "", discussion: "", responses: "", resolution: "" })}
              className="mt-2"
            >
              + Add a line
            </Button>
          )}
        </div>
      )}
    </div>
  );

  const ActionItemsSection = (
    <div>
      <Button
        type="text"
        block
        onClick={() => setActiveTab(activeTab === 'actionItems' ? 'details' : 'actionItems')}
        className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700"
      >
        <div className="flex items-center gap-2">
          <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Action Items
          </h3>
          <span className="text-[10px] font-medium text-slate-500">
            {actionItemFields.length}
          </span>
        </div>
      </Button>
      {activeTab === 'actionItems' && (
        <div className="py-2">
          <ActionItemsPanel
            fields={actionItemFields}
            watch={watch}
            control={control}
            setValue={setValue}
            getValues={getValues}
            append={append}
            remove={removeActionItem}
            users={users}
            groups={propGroups}
            isAdmin={isAdmin}
            isEditor={isEditor}
            user={user}
            mergedDefaults={mergedDefaults}
            zRegister={zRegister}
            isEditMode={mode === "edit"}
          />
        </div>
      )}
    </div>
  );

  const AttendanceSection = (
    (watch("status") === "in-progress" || watch("status") === "completed") ? (
      <div>
        <button
          type="button"
          onClick={() => setActiveTab(activeTab === 'attendance' ? 'details' : 'attendance')}
          className="w-full flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700"
        >
          <div className="flex items-center gap-2">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Attendance
            </h3>
            {(() => {
              const selectedUserIds = new Set<string>((watch("attendees") || []) as string[]);
              (watch("alsoInAttendance") || []).forEach((uid: string) => selectedUserIds.add(uid));
              const combinedUsers = users.filter((u) => selectedUserIds.has(u.id));
              const presentCount = combinedUsers.filter(u => attendanceByUser[u.id]?.status === "present").length;
              const totalCount = combinedUsers.length;
              return totalCount > 0 ? (
                <span className="text-[10px] font-medium text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                  {presentCount}/{totalCount} Present
                </span>
              ) : null;
            })()}
          </div>
        </button>
        {activeTab === 'attendance' && (
          <div className="py-2">
            {/* Attendance Statistics */}
            {(() => {
              const selectedUserIds = new Set<string>((watch("attendees") || []) as string[]);
              (watch("alsoInAttendance") || []).forEach((uid: string) => selectedUserIds.add(uid));
              const combinedUsers = users.filter((u) => selectedUserIds.has(u.id));
              const stats = {
                present: combinedUsers.filter(u => attendanceByUser[u.id]?.status === "present").length,
                absent: combinedUsers.filter(u => attendanceByUser[u.id]?.status === "absent").length,
                late: combinedUsers.filter(u => attendanceByUser[u.id]?.status === "late").length,
                excused: combinedUsers.filter(u => attendanceByUser[u.id]?.status === "excused").length,
                total: combinedUsers.length,
              };
              return stats.total > 0 ? (
                <div className="grid grid-cols-4 gap-2 mb-3">
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded p-2 text-center border border-emerald-100 dark:border-emerald-800">
                    <div className="text-[16px] font-bold text-emerald-600 dark:text-emerald-400">{stats.present}</div>
                    <div className="text-[9px] font-medium text-emerald-600/70 dark:text-emerald-400/70 uppercase">Present</div>
                  </div>
                  <div className="bg-rose-50 dark:bg-rose-900/20 rounded p-2 text-center border border-rose-100 dark:border-rose-800">
                    <div className="text-[16px] font-bold text-rose-600 dark:text-rose-400">{stats.absent}</div>
                    <div className="text-[9px] font-medium text-rose-600/70 dark:text-rose-400/70 uppercase">Absent</div>
                  </div>
                  <div className="bg-amber-50 dark:bg-amber-900/20 rounded p-2 text-center border border-amber-100 dark:border-amber-800">
                    <div className="text-[16px] font-bold text-amber-600 dark:text-amber-400">{stats.late}</div>
                    <div className="text-[9px] font-medium text-amber-600/70 dark:text-amber-400/70 uppercase">Late</div>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded p-2 text-center border border-slate-200 dark:border-slate-700">
                    <div className="text-[16px] font-bold text-slate-600 dark:text-slate-400">{stats.excused}</div>
                    <div className="text-[9px] font-medium text-slate-600/70 dark:text-slate-400/70 uppercase">Excused</div>
                  </div>
                </div>
              ) : null;
            })()}

            <div className="border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden bg-[var(--theme-surface)] dark:bg-slate-900">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="px-2 py-1 w-1/2">Attendee</th>
                    <th className="px-2 py-1">Status</th>
                    <th className="px-2 py-1 w-24">Check-in</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(() => {
                    const selectedUserIds = new Set<string>((watch("attendees") || []) as string[]);
                    (watch("alsoInAttendance") || []).forEach((uid: string) => selectedUserIds.add(uid));
                    const combinedUsers = users.filter((u) => selectedUserIds.has(u.id));
                    const meetingIdForToggle = (watch("id" as any) as string) || (getValues("id" as any) as string) || "";
                    const statusForToggle = (watch("status") as string) || (getValues("status") as string) || "";

                    return combinedUsers.map((u) => {
                      const attendance = attendanceByUser[u.id];
                      const checkInTime = attendance?.checkedInAt ? new Date(attendance.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-';
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="px-2 py-1">
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[8px] font-black text-slate-600 dark:text-slate-300 flex items-center justify-center">
                                {u.name ? u.name.split(" ").map((n) => n[0]).join("").substring(0, 2).toUpperCase() : "?"}
                              </div>
                              <span className="text-[10px] font-medium text-slate-700 dark:text-slate-200">{u.name}</span>
                            </div>
                          </td>
                          <td className="px-2 py-1">
                            <AttendanceToggleRow
                              user={u}
                              initialStatus={attendance?.status}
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
                          <td className="px-2 py-1 text-[10px] text-slate-500 font-mono">
                            {checkInTime}
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    ) : null
  );

  const controlPanelActions = isAdmin ? (
    <div className="flex items-center gap-2">
      {mode === "view" ? (
        <Button
          type="primary"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMode("edit");
          }}
          size="small"
        >
          Edit
        </Button>
      ) : (
        <>
          <Button
            type="primary"
            htmlType="submit"
            form="meeting-form"
            disabled={loading}
            size="small"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {submitButtonText}
          </Button>
          <Button
            onClick={async () => {
              if (initialMode === "edit") {
                await purgeStagedDocumentUploads();
                onCancel();
              } else {
                setMode("view");
                reset(mergedDefaults);
              }
            }}
            size="small"
          >
            Discard
          </Button>
        </>
      )}
    </div>
  ) : (
    <Button
      onClick={onCancel}
      size="small"
    >
      Back
    </Button>
  );

  const taskCount = (defaultValues as any)?.actionItems?.length || 0;

  const smartButtons = (
    <Button
      type="text"
      onClick={() => navigate(`/tasks?meetingId=${(defaultValues as any)?.id}`)}
      className="flex flex-col items-center justify-center min-w-[70px] h-10 px-2 border-[var(--smart-button-border)]"
    >
      <span className="text-[14px] font-bold text-slate-900 dark:text-white leading-none">{taskCount}</span>
      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">Tasks</span>
    </Button>
  );

  return (
    <div className="h-screen flex flex-col bg-[var(--form-bg)] overflow-hidden">
      <ControlPanel 
        title={title}
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
      />

      <form id="meeting-form" onSubmit={handleSubmit(wrappedSubmit)} className="flex-1 overflow-hidden flex flex-col">
        <FormSheet 
          title={null as any} 
          actions={controlPanelActions} 
          pipeline={pipeline}
          smartButtons={smartButtons}
        >
          <div className="flex-1 overflow-y-auto p-3">
            <div className="space-y-3">
              {/* Basic Information Section - compact grid */}
              <div>
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Meeting Title</label>
                    {mode === "view" ? (
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200 py-1 block">{watch("title")}</span>
                    ) : (
                      <Controller
                        control={control}
                        name="title"
                        render={({ field }) => (
                          <Input
                            {...field}
                            readOnly={makeReadOnly()}
                            placeholder="e.g. Quarterly Strategic Review"
                            size="small"
                            className="text-xs"
                          />
                        )}
                      />
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Reference</label>
                    {mode === "view" ? (
                      <span className="text-xs text-slate-600 dark:text-slate-400 py-1 font-mono block">{watch("reference")}</span>
                    ) : (
                      <Controller
                        control={control}
                        name="reference"
                        render={({ field }) => (
                          <Input
                            {...field}
                            readOnly={makeReadOnly()}
                            placeholder="REF-2024-001"
                            size="small"
                            className="text-xs"
                          />
                        )}
                      />
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Venue</label>
                    {mode === "view" ? (
                      <span className="text-xs text-slate-600 dark:text-slate-400 py-1 block">{watch("venue") || "N/A"}</span>
                    ) : (
                      <Controller
                        control={control}
                        name="venue"
                        render={({ field }) => (
                          <Input
                            {...field}
                            readOnly={makeReadOnly()}
                            placeholder="Boardroom A / Zoom"
                            size="small"
                            className="text-xs"
                          />
                        )}
                      />
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Date & Time</label>
                    {mode === "view" ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          {watch("startTime") ? new Date(watch("startTime") as any).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : "N/A"}
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          {watch("endTime") ? new Date(watch("endTime") as any).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "N/A"}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Controller
                          control={control}
                          name="startTime"
                          render={({ field }) => (
                            <DatePicker
                              showTime
                              format="YYYY-MM-DD HH:mm"
                              value={field.value ? dayjs(field.value) : null}
                              onChange={(date) => {
                                const newDate = date ? date.toDate() : null;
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
                              className="flex-1 text-xs"
                              size="small"
                            />
                          )}
                        />
                        <span className="text-slate-400 text-xs">→</span>
                        <Controller
                          control={control}
                          name="endTime"
                          render={({ field }) => (
                            <DatePicker.TimePicker
                              format="HH:mm"
                              value={field.value ? dayjs(field.value) : null}
                              onChange={(time) => {
                                if (time) {
                                  const base = getValues("startTime")
                                    ? new Date(getValues("startTime")!)
                                    : new Date();
                                  const [h, m] = [time.hour(), time.minute()];
                                  base.setHours(h, m, 0, 0);
                                  field.onChange(base);
                                }
                              }}
                              disabled={!isAdmin}
                              className="w-24 text-xs"
                              size="small"
                            />
                          )}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Status</label>
                    {mode === "view" ? (
                      <div className="py-1">
                        <StatusPill 
                          label={watch("status") || "scheduled"} 
                          type={watch("status") === 'completed' ? 'success' : watch("status") === 'in-progress' ? 'primary' : 'neutral'} 
                        />
                      </div>
                    ) : (
                      <Controller
                        control={control}
                        name="status"
                        render={({ field }) => (
                          <AntSelect
                            {...field}
                            disabled={!isAdmin}
                            value={watch("status") || "scheduled"}
                            className="text-xs"
                            size="small"
                            style={{ padding: '4px 8px' }}
                            options={[
                              { value: "scheduled", label: "Scheduled" },
                              { value: "in-progress", label: "In Progress" },
                              { value: "completed", label: "Completed" },
                              { value: "cancelled", label: "Cancelled" },
                            ]}
                          />
                        )}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Sections Grid - 2 columns on md+ screens */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Executive Summary Section */}
              <div>
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'summary' ? 'details' : 'summary')}
                  className="w-full flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700"
                >
                  <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Executive Summary
                  </h3>
                </button>
                {activeTab === 'summary' && (
                  <div className="py-2">
                    {mode === "view" ? (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                        {watch("summary") || "No summary provided."}
                      </p>
                    ) : (
                      <Controller
                        control={control}
                        name="summary"
                        render={({ field }) => (
                          <Input.TextArea
                            {...field}
                            readOnly={makeReadOnly()}
                            placeholder="Provide a high-level summary..."
                            autoSize={{ minRows: 2, maxRows: 4 }}
                            className="text-xs"
                          />
                        )}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Participants Section */}
              <div>
                <button
                  type="button"
                  onClick={() => setActiveTab(activeTab === 'participants' ? 'details' : 'participants')}
                  className="w-full flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700"
                >
                  <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Participants
                  </h3>
                </button>
                {activeTab === 'participants' && (
                  <div className="py-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Individual Attendees</label>
                      {mode === "view" ? (
                        <div className="flex flex-wrap gap-1.5">
                          {editorUsers
                            .filter((u) => (watch("attendees") || []).includes(u.id))
                            .map((u) => (
                              <span key={u.id} className="px-2 py-0.5 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-400">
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
                    </div>
                    <div>
                      <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">Guest Attendees</label>
                      {mode === "view" ? (
                        <div className="flex flex-wrap gap-1.5">
                          {users
                            .filter((u) => (watch("alsoInAttendance") || []).includes(u.id))
                            .map((u) => (
                              <span key={u.id} className="px-2 py-0.5 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-400">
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
                    </div>
                  </div>
                )}
              </div>

              {/* Documents Section */}
              <div>
                <Button
                  type="text"
                  block
                  onClick={() => setActiveTab(activeTab === 'documents' ? 'details' : 'documents')}
                  className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-700"
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Documents
                    </h3>
                    <span className="text-[10px] font-medium text-slate-500">
                      {documentFields.length}
                    </span>
                  </div>
                </Button>
                {activeTab === 'documents' && (
                  <div className="py-2">
                    <DocumentsPanel
                      fields={documentFields}
                      watch={watch}
                      setValue={setValue}
                      isAdmin={isAdmin && mode === "edit"}
                      remove={removeDocument}
                      append={appendDocument}
                    />
                  </div>
                )}
              </div>

              {/* Attendance Section */}
              {AttendanceSection}
              </div>

              {/* Meeting Agendas Section - full width */}
              {AgendasSection}

              {/* Action Items Section - full width */}
              {ActionItemsSection}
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
          { id: 'present', label: 'P', color: 'bg-green-500 text-white', inactive: 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 hover:bg-green-100' },
          { id: 'absent', label: 'A', color: 'bg-red-500 text-white', inactive: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 hover:bg-red-100' },
          { id: 'late', label: 'L', color: 'bg-slate-500 text-white', inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200' },
          { id: 'excused', label: 'E', color: 'bg-slate-500 text-white', inactive: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200' }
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
              className={`w-6 h-6 rounded-md flex items-center justify-center text-[9px] font-black transition-all ${isActive ? opt.color : opt.inactive} ${!canToggle ? 'opacity-50 cursor-not-allowed' : ''}`}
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
