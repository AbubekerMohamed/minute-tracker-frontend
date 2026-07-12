import Select from "react-select";
import React from "react";
import { User, Group } from "../../types";
import {
  useForm,
  useFieldArray,
  SubmitHandler,
  Controller,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { adminMeetingSchema } from "../../types/schemas/zod.schema";
import { useAuth } from "../../hooks/useAuth";
import { z } from "zod";
import { authFetch } from "../../services/api";
import { filterAssignableUsers } from "../../utils/userFilter";
import { NotificationModal } from "./NotificationModal";
import { MeetingTemplateModal } from "./MeetingTemplateModal";
import { AvailabilityConflictModal } from "./AvailabilityConflictModal";
import { Button, DatePicker } from "antd";
import dayjs from "dayjs";
import { ControlPanel } from "../Common/ControlPanel";
import { ChevronDown, ChevronRight } from "lucide-react";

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
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );

  const [adminDepartments, setAdminDepartments] = React.useState<
    { id: string; name: string }[]
  >([]);
  const [hasAdminAccess, setHasAdminAccess] = React.useState(false);
  const [accessCheckLoading, setAccessCheckLoading] = React.useState(true);
  const [showNotificationModal, setShowNotificationModal] =
    React.useState(false);
  const [showTemplateModal, setShowTemplateModal] = React.useState(false);
  const [pendingFormData, setPendingFormData] =
    React.useState<AdminMeetingFormInput | null>(null);
  const [showConflictModal, setShowConflictModal] = React.useState(false);
  const [conflictData, setConflictData] = React.useState<any>(null);
  const [pendingAttendees, setPendingAttendees] = React.useState<{
    field: "attendees" | "alsoInAttendance" | "groupIds";
    value: string[];
  } | null>(null);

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

  // Track if meeting time is set to enable/disable attendee fields
  const startTime = watch("startTime");
  const endTime = watch("endTime");
  const isTimeSet = startTime && endTime && startTime instanceof Date && endTime instanceof Date;

  // Clear attendees when time changes to force re-check of availability
  React.useEffect(() => {
    if (isTimeSet) {
      // Time is set, attendees can be selected
    } else {
      // Time is not set, clear attendees
      setValue("attendees", []);
      setValue("alsoInAttendance", []);
      setValue("groupIds", []);
    }
  }, [isTimeSet, setValue]);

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
            .filter(
              (m) => (m.role === "owner" || m.role === "admin") && m.department,
            )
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
          `/api/departments/${encodeURIComponent(departmentIdWatched)}/members`,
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

  const checkAvailability = async (userIds: string[]) => {
    if (!startTime || !endTime) return null;
    if (!(startTime instanceof Date) || !(endTime instanceof Date)) return null;
    
    try {
      const res = await authFetch("/api/meetings/check-availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userIds,
          startTime: (startTime as Date).toISOString(),
          endTime: (endTime as Date).toISOString(),
        }),
      });
      
      if (!res.ok) return null;
      const data = await res.json();
      return data.conflicts || [];
    } catch (err) {
      console.error("Availability check failed:", err);
      return null;
    }
  };

  const handleConflictConfirm = () => {
    if (!pendingAttendees) return;
    
    setValue(pendingAttendees.field, pendingAttendees.value);
    setShowConflictModal(false);
    setConflictData(null);
    setPendingAttendees(null);
  };

  const handleConflictCancel = () => {
    setShowConflictModal(false);
    setConflictData(null);
    setPendingAttendees(null);
  };

  const handleAttendeeChange = async (
    field: "attendees" | "alsoInAttendance" | "groupIds",
    selectedIds: string[]
  ) => {
    if (!isTimeSet) {
      // Don't allow selection without time set
      return;
    }

    // For groups, we need to fetch group members first
    let userIdsToCheck = selectedIds;
    if (field === "groupIds") {
      const groupMembers = new Set<string>();
      await Promise.all(
        selectedIds.map(async (groupId) => {
          try {
            const res = await authFetch(`/api/groups/${groupId}`);
            if (res.ok) {
              const group: Group = await res.json();
              if (group.users && Array.isArray(group.users)) {
                group.users.forEach((user) => groupMembers.add(user.id));
              }
            }
          } catch (err) {
            console.error(`Error fetching group ${groupId}:`, err);
          }
        })
      );
      userIdsToCheck = Array.from(groupMembers);
    }

    if (userIdsToCheck.length === 0) {
      setValue(field, selectedIds);
      return;
    }

    const conflicts = await checkAvailability(userIdsToCheck);
    
    if (conflicts && conflicts.length > 0) {
      setConflictData(conflicts);
      setPendingAttendees({ field, value: selectedIds });
      setShowConflictModal(true);
    } else {
      setValue(field, selectedIds);
    }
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

  // Collapsible section state — agendas/documents collapsed until items are added
  const [agendasOpen, setAgendasOpen] = React.useState(
    (defaultValues?.agendas?.length ?? 0) > 0,
  );
  const [documentsOpen, setDocumentsOpen] = React.useState(
    (defaultValues?.documents?.length ?? 0) > 0,
  );

  if (accessCheckLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--color-primary)] mx-auto"></div>
        <p className="mt-4 text-gray-500 font-medium">
          Checking permissions...
        </p>
      </div>
    );
  }

  if (!hasAdminAccess) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 font-bold">
          Access denied. Owner privileges required.
        </p>
        <p className="text-gray-500 mt-2">
          You need to be the owner of at least one department (or be a super
          admin) to create meetings.
        </p>
      </div>
    );
  }

  const controlPanelActions = (
    <div className="flex items-center gap-2">
      <Button
        type="primary"
        htmlType="submit"
        form="admin-meeting-form"
        disabled={loading}
      >
        {submitButtonText}
      </Button>
      <Button onClick={onCancel}>Discard</Button>
    </div>
  );

  const inputCls =
    "w-full bg-[#FAF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-[4px] text-[13px] outline-none focus:border-[var(--color-primary)]";
  const labelCls =
    "block text-[11px] font-bold text-slate-500 uppercase tracking-tight mb-1";
  const errorCls = "text-[11px] text-rose-500 mt-1";

  const reactSelectStyles = {
    control: (base: any, state: any) => ({
      ...base,
      border: "none",
      borderBottom: state.isFocused
        ? "1px solid var(--color-primary)"
        : "1px solid transparent",
      borderRadius: 0,
      boxShadow: "none",
      backgroundColor: "transparent",
      minHeight: "32px",
      "&:hover": {
        borderBottom: state.isFocused
          ? "1px solid var(--color-primary)"
          : "1px solid var(--border-input)",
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
    <div className="flex flex-col h-screen bg-[var(--form-bg)]">
      <ControlPanel
        title={title}
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
        leftActions={controlPanelActions}
      />

      <form
        id="admin-meeting-form"
        onSubmit={handleSubmit(wrappedSubmit)}
        className="flex-1 overflow-y-auto"
      >
        {/* Sheet card */}
        <div className="max-w-5xl mx-auto w-full mt-2 mb-6">
          <div className="bg-[var(--theme-surface)] border border-slate-200 dark:border-slate-700 rounded-[6px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none">
            <div className="space-y-4 p-3 sm:p-5">
              {/* ── Basic Information ── */}
              <section>
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                  Basic Information
                </h3>
                {/* 2-col grid — row 1: Title | Reference, row 2: Venue | Dept, row 3: Start | Duration, row 4: End Time (left) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-1">
                  <div>
                    <label className={labelCls}>Meeting Title *</label>
                    <input
                      className={inputCls}
                      {...zRegister("title")}
                      placeholder="e.g. Weekly Strategy Sync"
                    />
                    {errors.title?.message && (
                      <p className={errorCls}>{errors.title.message}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Reference</label>
                    <input
                      className={inputCls}
                      {...zRegister("reference")}
                      placeholder="e.g. MTG-2024-001"
                    />
                    {errors.reference?.message && (
                      <p className={errorCls}>{errors.reference.message}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Venue</label>
                    <input
                      className={inputCls}
                      {...zRegister("venue")}
                      placeholder="e.g. Conference Room A"
                    />
                    {errors.venue?.message && (
                      <p className={errorCls}>{errors.venue.message}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Department *</label>
                    <Controller
                      control={control}
                      name="departmentId"
                      render={({ field }) => (
                        <select
                          className={inputCls}
                          {...field}
                        >
                          <option value="">Select department</option>
                          {adminDepartments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      )}
                    />
                    {errors.departmentId?.message && (
                      <p className={errorCls}>{errors.departmentId.message}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Start Date & Time *</label>
                    <Controller
                      control={control}
                      name="startTime"
                      render={({ field }) => (
                        <DatePicker
                          showTime
                          format="YYYY-MM-DD hh:mm A"
                          style={{ width: "100%" }}
                          className="ant-picker-styled"
                          value={field.value ? dayjs(field.value) : null}
                          onChange={(date) => {
                            const newDate = date ? date.toDate() : null;
                            field.onChange(newDate);
                            if (newDate) {
                              const currentEndTime = getValues("endTime");
                              const end = currentEndTime
                                ? new Date(currentEndTime)
                                : new Date(newDate);
                              if (!currentEndTime)
                                end.setHours(end.getHours() + 1);
                              end.setFullYear(
                                newDate.getFullYear(),
                                newDate.getMonth(),
                                newDate.getDate(),
                              );
                              setValue("endTime", end, {
                                shouldValidate: true,
                                shouldDirty: true,
                              });
                            }
                          }}
                        />
                      )}
                    />
                    {errors.startTime && (
                      <p className={errorCls}>{readErrorMessage(errors.startTime)}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelCls}>Duration</label>
                    <select
                      className={inputCls}
                      value={(() => {
                        const s = watch("startTime");
                        const e = watch("endTime");
                        if (!s || !e) return "custom";
                        const diff = Math.round(
                          (new Date(e).getTime() - new Date(s).getTime()) /
                            60000,
                        );
                        const predefined = [
                          15, 30, 45, 60, 90, 120, 180, 240, 300, 480,
                        ];
                        return predefined.includes(diff)
                          ? diff.toString()
                          : "custom";
                      })()}
                      onChange={(e) => {
                        const mins = parseInt(e.target.value, 10);
                        if (isNaN(mins)) return;
                        const startVal = getValues("startTime");
                        if (!startVal) return;
                        const end = new Date(
                          new Date(startVal).getTime() + mins * 60000,
                        );
                        setValue("endTime", end, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                      }}
                    >
                      <option value="custom" disabled>
                        Custom
                      </option>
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
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>End Time *</label>
                    <Controller
                      control={control}
                      name="endTime"
                      render={({ field }) => (
                        <DatePicker.TimePicker
                          format="hh:mm A"
                          style={{ width: "100%" }}
                          className="ant-picker-styled"
                          value={field.value ? dayjs(field.value) : null}
                          onChange={(time) => {
                            if (!time) {
                              field.onChange(null);
                              return;
                            }
                            const baseDateVal = getValues("startTime");
                            const baseDate = baseDateVal
                              ? new Date(baseDateVal)
                              : new Date();
                            baseDate.setHours(time.hour(), time.minute(), 0, 0);
                            field.onChange(baseDate);
                          }}
                        />
                      )}
                    />
                    {errors.endTime && (
                      <p className={errorCls}>{readErrorMessage(errors.endTime)}</p>
                    )}
                  </div>
                </div>

                {/* Meeting Summary — label stacked above the textarea */}
                <div className="mt-2">
                  <label className={labelCls}>Meeting Summary</label>
                  <textarea
                    className={inputCls}
                    {...zRegister("summary")}
                    placeholder="Brief overview of the meeting purpose..."
                    rows={3}
                  />
                  {errors.summary?.message && (
                    <p className={errorCls}>{errors.summary.message}</p>
                  )}
                </div>
              </section>

              {/* ── Participants & Guests ── */}
              <section>
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                  Participants & Guests
                </h3>
                {/* 3-col grid on md+ so all three participant selects align side-by-side */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-1">
                  <div>
                    <label className={labelCls}>Internal Attendees</label>
                    <Select
                      isMulti
                      isDisabled={!isTimeSet}
                      options={allUsers.map((u) => ({
                        value: u.id,
                        label: `${u.name} (${u.email})`,
                      }))}
                      value={allUsers
                        .filter((u) =>
                          (watch("attendees") || []).includes(u.id),
                        )
                        .map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.email})`,
                        }))}
                      onChange={(selected: any) => {
                        handleAttendeeChange(
                          "attendees",
                          selected.map((s: any) => s.value),
                        );
                      }}
                      styles={reactSelectStyles}
                      placeholder={!isTimeSet ? "Set meeting time first" : "Select team members..."}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Guest Attendees</label>
                    <Select
                      isMulti
                      isDisabled={!isTimeSet}
                      options={allSystemUsers.map((u) => ({
                        value: u.id,
                        label: `${u.name} (${u.email})`,
                      }))}
                      value={allSystemUsers
                        .filter((u) =>
                          (watch("alsoInAttendance") || []).includes(u.id),
                        )
                        .map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.email})`,
                        }))}
                      onChange={(selected: any) => {
                        handleAttendeeChange(
                          "alsoInAttendance",
                          selected.map((s: any) => s.value),
                        );
                      }}
                      styles={reactSelectStyles}
                      placeholder={!isTimeSet ? "Set meeting time first" : "Select guest users..."}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Member Groups</label>
                    <Select
                      isMulti
                      isDisabled={!isTimeSet}
                      options={allGroups.map((g) => ({
                        value: g.id,
                        label: g.name,
                      }))}
                      value={allGroups
                        .filter((g) => (watch("groupIds") || []).includes(g.id))
                        .map((g) => ({ value: g.id, label: g.name }))}
                      onChange={(selected: any) => {
                        handleAttendeeChange(
                          "groupIds",
                          selected.map((s: any) => s.value),
                        );
                      }}
                      styles={reactSelectStyles}
                      placeholder={!isTimeSet ? "Set meeting time first" : "Select user groups..."}
                    />
                  </div>
                </div>
              </section>

              {/* ── Agendas (collapsible) ── */}
              <section>
                <div className="flex items-center justify-between mb-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <button
                    type="button"
                    onClick={() => setAgendasOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
                  >
                    {agendasOpen ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Agendas
                    {agendaFields.length > 0 && (
                      <span className="ml-1 text-[9px] bg-slate-100 dark:bg-slate-700 text-slate-500 rounded px-1.5 py-0.5">
                        {agendaFields.length}
                      </span>
                    )}
                  </button>
                  {/* Neutral outline "Use Template" button — no color accent */}
                  <button
                    type="button"
                    onClick={() => setShowTemplateModal(true)}
                    className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-500 border border-slate-200 dark:border-slate-600 rounded-[4px] hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Use Template
                  </button>
                </div>
                {agendasOpen && (
                  <div>
                    <div className="space-y-2">
                      {agendaFields.map((field, index) => (
                        <div key={field.id} className="flex gap-3 items-center">
                          <span className="text-[11px] text-slate-400 w-4 shrink-0 text-right">
                            {index + 1}.
                          </span>
                          <div className="flex-1">
                            <input
                              className={inputCls}
                              {...zRegister(`agendas.${index}.title`)}
                              placeholder={`Agenda item ${index + 1}`}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeAgenda(index)}
                            className="text-[11px] text-slate-400 hover:text-red-500 transition-colors px-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => appendAgenda({ title: "" })}
                      className="mt-2 flex items-center gap-1 text-[12px] font-medium text-slate-400 hover:text-[var(--color-primary)] transition-colors"
                    >
                      <span className="text-base leading-none">+</span> Add
                      Agenda Item
                    </button>
                  </div>
                )}
                {!agendasOpen && agendaFields.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAgendasOpen(true);
                      appendAgenda({ title: "" });
                    }}
                    className="mt-1 flex items-center gap-1 text-[12px] font-medium text-slate-400 hover:text-[var(--color-primary)] transition-colors"
                  >
                    <span className="text-base leading-none">+</span> Add Agenda
                    Item
                  </button>
                )}
              </section>

              {/* FEAT-5: Template modal */}
              <MeetingTemplateModal
                isOpen={showTemplateModal}
                onClose={() => setShowTemplateModal(false)}
                onApply={(agendas) => {
                  setValue(
                    "agendas",
                    agendas.map((a) => ({ title: a.title })),
                  );
                  setAgendasOpen(true);
                }}
              />

              {/* ── Documents (collapsible) ── */}
              <section>
                <div className="flex items-center justify-between mb-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <button
                    type="button"
                    onClick={() => setDocumentsOpen((v) => !v)}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
                  >
                    {documentsOpen ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Documents
                    {documentFields.length > 0 && (
                      <span className="ml-1 text-[9px] bg-slate-100 dark:bg-slate-700 text-slate-500 rounded px-1.5 py-0.5">
                        {documentFields.length}
                      </span>
                    )}
                  </button>
                </div>
                {documentsOpen && (
                  <div>
                    <div className="space-y-3">
                      {documentFields.map((field, index) => (
                        <div
                          key={field.id}
                          className="flex gap-3 items-start p-3 bg-[#FAF9F5] dark:bg-gray-900/50 rounded-md"
                        >
                          <div className="flex-1 space-y-2">
                            <input
                              className={inputCls}
                              {...zRegister(`documents.${index}.title`)}
                              placeholder="Document title"
                            />
                            <input
                              className={inputCls}
                              {...zRegister(`documents.${index}.description`)}
                              placeholder="Short description (optional)"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeDocument(index)}
                            className="text-[11px] text-slate-400 hover:text-red-500 transition-colors px-1 mt-1"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        appendDocument({ title: "", description: "" })
                      }
                      className="mt-2 flex items-center gap-1 text-[12px] font-medium text-slate-400 hover:text-[var(--color-primary)] transition-colors"
                    >
                      <span className="text-base leading-none">+</span> Add
                      Document
                    </button>
                  </div>
                )}
                {!documentsOpen && documentFields.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setDocumentsOpen(true);
                      appendDocument({ title: "", description: "" });
                    }}
                    className="mt-1 flex items-center gap-1 text-[12px] font-medium text-slate-400 hover:text-[var(--color-primary)] transition-colors"
                  >
                    <span className="text-base leading-none">+</span> Add
                    Document
                  </button>
                )}
              </section>
            </div>
            {/* end space-y-4 */}
          </div>
          {/* end sheet card */}
        </div>
        {/* end max-w-5xl */}
      </form>

      {/* Availability Conflict Modal */}
      <AvailabilityConflictModal
        isOpen={showConflictModal}
        onClose={handleConflictCancel}
        onConfirm={handleConflictConfirm}
        conflicts={conflictData}
      />

      {/* Notification Modal */}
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
    </div>
  );
};
