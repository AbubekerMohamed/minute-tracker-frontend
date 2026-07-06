import React, { useState, useEffect } from "react";
import { X, Calendar, User as UserIcon, Star, CheckCircle2 } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-hot-toast";
import { authFetch } from "../../services/api";
import { Meeting, User, ActionItem } from "../../types";
import { MinimalInput, FormField, FormGrid } from "../Common/FormFields";
import Select from "react-select";

const addTaskSchema = z.object({
  meetingId: z.string().min(1, "Associated meeting is required"),
  description: z.string().min(1, "Task description is required"),
  assigneeIds: z.array(z.string()).min(1, "At least one assignee is required"),
  priority: z.enum(["low", "medium", "high", "critical"]),
  deadline: z.string().min(1, "Deadline is required"),
  location: z.string().optional(),
  remarks: z.string().optional(),
}).refine((data) => {
  // We'll validate deadline against meeting date in the component logic where we have meeting data
  return true;
}, {
  message: "Deadline must be after the meeting date",
  path: ["deadline"],
});

type AddTaskFormInput = z.infer<typeof addTaskSchema>;

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  userMeetings: Meeting[];
  onSuccess: (newItem: ActionItem) => void;
}

export const AddTaskModal: React.FC<AddTaskModalProps> = ({
  isOpen,
  onClose,
  userMeetings,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [availableAssignees, setAvailableAssignees] = useState<User[]>([]);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [allGroups, setAllGroups] = useState<import("../../types").Group[]>([]);

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await authFetch("/api/groups");
        if (res.ok) {
          const data = await res.json();
          setAllGroups(data);
        }
      } catch (error) {
        console.error("Failed to fetch groups", error);
      }
    };
    fetchGroups();
  }, []);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<AddTaskFormInput>({
    resolver: zodResolver(addTaskSchema),
    defaultValues: {
      priority: "medium",
      assigneeIds: [],
    },
  });

  const watchedMeetingId = watch("meetingId");

  useEffect(() => {
    if (watchedMeetingId) {
      const meeting = userMeetings.find((m) => m.id === watchedMeetingId);
      if (meeting) {
        setSelectedMeeting(meeting);
        
        // Extract unique users from attendees, alsoInAttendance, and groups
        const usersMap = new Map<string, User>();
        
        meeting.attendees.forEach(u => usersMap.set(u.id, u));
        meeting.alsoInAttendance?.forEach(u => usersMap.set(u.id, u));
        
        // Add users from groups
        if (meeting.groupIds || meeting.groups) {
          const mGroupIds = meeting.groupIds || meeting.groups?.map(g => g.id) || [];
          allGroups.forEach(g => {
            if (mGroupIds.includes(g.id) && g.users) {
              g.users.forEach(u => usersMap.set(u.id, u));
            }
          });
        }
        
        setAvailableAssignees(Array.from(usersMap.values()));
        setValue("assigneeIds", []); // Reset assignees when meeting changes
      }
    } else {
      setSelectedMeeting(null);
      setAvailableAssignees([]);
    }
  }, [watchedMeetingId, userMeetings, setValue]);

  const onSubmit = async (data: AddTaskFormInput) => {
    if (selectedMeeting && data.deadline) {
      const meetingStart = new Date(selectedMeeting.startTime || selectedMeeting.createdAt);
      const deadline = new Date(data.deadline);
      
      if (deadline < meetingStart) {
        toast.error("Deadline must be after the meeting start date");
        return;
      }
    }

    setLoading(true);
    try {
      const res = await authFetch("/api/action-items", {
        method: "POST",
        body: JSON.stringify({
          ...data,
          status: "not-started",
          progress: 0,
        }),
      });

      if (res.ok) {
        const newItem = await res.json();
        toast.success("Task created successfully");
        onSuccess(newItem);
        reset();
        onClose();
      } else {
        const err = await res.json();
        toast.error(err.message || "Failed to create task");
      }
    } catch (error) {
      toast.error("An error occurred while creating the task");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[var(--theme-surface)] dark:bg-slate-900 rounded-[12px] shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="text-[16px] font-semibold text-slate-800 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-[var(--color-primary)]" />
            Add New Task
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <FormField label="Associated Meeting" error={errors.meetingId?.message}>
            <Controller
              name="meetingId"
              control={control}
              render={({ field }) => (
                <Select
                  options={userMeetings.map((m) => ({
                    value: m.id,
                    label: `${m.title} (${new Date(m.startTime || m.createdAt).toLocaleDateString()})`,
                  }))}
                  value={userMeetings.find(m => m.id === field.value) ? {
                    value: field.value,
                    label: `${userMeetings.find(m => m.id === field.value)?.title} (${new Date(userMeetings.find(m => m.id === field.value)?.startTime || userMeetings.find(m => m.id === field.value)?.createdAt || "").toLocaleDateString()})`
                  } : null}
                  onChange={(val) => field.onChange(val?.value)}
                  className="react-select-container flex-1"
                  classNamePrefix="react-select"
                  placeholder="Select a meeting..."
                  isClearable
                />
              )}
            />
          </FormField>

          <FormField label="Task Description" error={errors.description?.message}>
            <MinimalInput
              {...register("description")}
              placeholder="What needs to be done?"
              autoFocus
            />
          </FormField>

          <FormGrid>
            <FormField label="Assignees" error={errors.assigneeIds?.message}>
              <Controller
                name="assigneeIds"
                control={control}
                render={({ field }) => (
                  <Select
                    isMulti
                    options={availableAssignees.map((u) => ({
                      value: u.id,
                      label: u.name,
                    }))}
                    value={availableAssignees
                      .filter((u) => field.value?.includes(u.id))
                      .map((u) => ({ value: u.id, label: u.name }))}
                    onChange={(vals) => field.onChange(vals.map((v) => v.value))}
                    className="react-select-container flex-1"
                    classNamePrefix="react-select"
                    placeholder={watchedMeetingId ? "Select assignees..." : "Select meeting first"}
                    isDisabled={!watchedMeetingId}
                  />
                )}
              />
            </FormField>

            <FormField label="Priority" error={errors.priority?.message}>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <div className="flex items-center gap-1">
                    {["low", "medium", "high", "critical"].map((p, i) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => field.onChange(p)}
                        className={`h-7 w-7 flex items-center justify-center transition-colors rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 ${
                          ["low", "medium", "high", "critical"].indexOf(field.value) >= i
                            ? "text-yellow-400"
                            : "text-slate-200 dark:text-slate-700"
                        }`}
                      >
                        <Star size={18} fill={["low", "medium", "high", "critical"].indexOf(field.value) >= i ? "currentColor" : "none"} />
                      </button>
                    ))}
                    <span className="ml-2 text-[11px] font-semibold text-slate-500 uppercase tracking-tight">{field.value}</span>
                  </div>
                )}
              />
            </FormField>
          </FormGrid>

          <FormGrid>
            <FormField label="Deadline" error={errors.deadline?.message}>
              <MinimalInput
                type="datetime-local"
                {...register("deadline")}
                min={selectedMeeting ? new Date(selectedMeeting.startTime || selectedMeeting.createdAt).toISOString().slice(0, 16) : undefined}
              />
            </FormField>

            <FormField label="Location" error={errors.location?.message}>
              <MinimalInput
                {...register("location")}
                placeholder="Where?"
              />
            </FormField>
          </FormGrid>

          <FormField label="Remarks" error={errors.remarks?.message}>
            <textarea
              {...register("remarks")}
              placeholder="Any additional notes..."
              className="w-full bg-transparent border-0 border-b border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:ring-0 focus:border-[var(--color-primary)] transition-colors duration-200 text-slate-800 dark:text-slate-100 text-[13px] py-1 px-0 min-h-[60px] resize-none"
            />
          </FormField>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 font-medium text-[13px] hover:bg-slate-50 dark:hover:bg-slate-800 rounded-[4px] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[var(--color-primary)] text-white font-medium text-[13px] rounded-[4px] hover:opacity-90 shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? "Creating..." : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
