/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { Bot, ChevronDown, Trash2, AlertCircle, Clock, ArrowUpRight } from "lucide-react";
import {
  FieldArrayWithId,
  UseFormSetValue,
  UseFormWatch,
  UseFormGetValues,
  UseFormRegister,
  Controller,
  Control,
} from "react-hook-form";
import Select from "react-select";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { Chip } from "../Common/Chip";
import { Slider } from "../Common/Slider";
import { FileUpload } from "../Common/FileUpload";
import { User, Group } from "../../types";
import { MeetingFormInput } from "./MeetingFormBase";
import { authFetch } from "../../services/api";
import {
  suggestActionItemsForMeeting,
  MeetingPayload,
} from "../../services/n8n";
import toast from "react-hot-toast";

type Props = {
  fields: FieldArrayWithId<any, "actionItems", "id">[];
  watch: UseFormWatch<any>;
  control: Control<any>;
  setValue: UseFormSetValue<any>;
  getValues: UseFormGetValues<any>;
  append: (v: any) => void;
  remove: (idx: number) => void;
  users: User[];
  groups: Group[];
  isAdmin: boolean;
  isEditor: boolean;
  user: User | null;
  mergedDefaults: MeetingFormInput;
  zRegister: UseFormRegister<any>;
  isEditMode?: boolean;
};

const ActionItemsPanel: React.FC<Props> = ({
  fields,
  watch,
  control,
  setValue,
  getValues,
  append,
  remove,
  users,
  groups,
  isAdmin,
  isEditor,
  user,
  mergedDefaults,
  zRegister,
  isEditMode = false,
}) => {
  // console.log("This is the isAdmin:", isAdmin);
  // console.log("This is the isEditor:", isEditor);
  // Rich text editor configuration for action taken and remarks
  // Use the same controls as Agendas, but show the toolbar only when the
  // current user can edit these fields (i.e., assigned to the item)
  const quillToolbar = [
    ["bold", "italic", "underline", "strike"],
    [{ header: 1 }, { header: 2 }],
    ["blockquote", "code-block"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link"],
  ];
  const quillFormats = [
    "header",
    "bold",
    "italic",
    "underline",
    "strike",
    "blockquote",
    "code-block",
    "list",
    "bullet",
    "link",
  ];
  const priorityColors: Record<string, string> = {
    low: "gray",
    medium: "teal",
    high: "orange",
    critical: "red",
  };
  const statusColors: Record<string, string> = {
    "not-started": "gray",
    "in-progress": "blue",
    completed: "green",
    overdue: "red",
  };

  const startTimeRaw = watch("startTime");
  const dateValue: Date | undefined = (
    startTimeRaw
      ? startTimeRaw instanceof Date
        ? startTimeRaw
        : typeof startTimeRaw === "string"
        ? new Date(startTimeRaw)
        : undefined
      : undefined
  ) as Date | undefined;

  // helper to watch dynamic field paths without triggering react-hook-form overload typing issues
  const watchField = React.useCallback(
    (name: string) => (watch as unknown as (n: string) => unknown)(name),
    [watch]
  );

  // local UI state for suggestion request
  const [isSuggesting, setIsSuggesting] = React.useState(false);
  const [showCancelSuggest, setShowCancelSuggest] = React.useState(false);
  const suggestAbortRef = React.useRef<AbortController | null>(null);
  // per-item expanded state map keyed by server id or index
  const [expandedMap, setExpandedMap] = React.useState<Record<string, boolean>>(
    {}
  );

  // Sync computed status (derived from progress & deadline) into form state for each action item
  React.useEffect(() => {
    (fields || []).forEach((_, idx) => {
      const progress =
        (watchField(`actionItems.${idx}.progress`) as number) || 0;
      const deadlineVal = watchField(`actionItems.${idx}.deadline`) as
        | Date
        | string
        | null as Date | string | null;
      const today = new Date();
      const p = Math.round((Number(progress) || 0) * 100);
      let computed: string;
      if (p === 0) computed = "not-started";
      else if (p >= 100) computed = "completed";
      else {
        if (deadlineVal) {
          const d =
            deadlineVal instanceof Date ? deadlineVal : new Date(deadlineVal);
          if (!isNaN(d.getTime()) && d < new Date(today.toDateString()))
            computed = "overdue";
          else computed = "in-progress";
        } else computed = "in-progress";
      }
      const current =
        (watchField(`actionItems.${idx}.status`) as string) || "not-started";
      if (current !== computed) {
        setValue(`actionItems.${idx}.status`, computed);
      }
    });
  }, [fields, watchField, setValue]);

  return (
    <div className="bg-[var(--theme-surface)] dark:bg-gray-800 dark:text-gray-300">
      <div className="grid gap-6 grid-cols-1">
        {(() => {
          // preserve original indices so RHF watch/setValue paths work
          const entries = fields.map((ai, idx) => ({ ai, idx }));
          // if current user is an editor, only show action items assigned to them
          const visibleEntries =
            isEditor && user
              ? entries.filter(
                  ({ ai }) =>
                    Array.isArray((ai as any).assigneeIds) &&
                    (ai as any).assigneeIds.includes(user.id)
                )
              : entries;

          return visibleEntries.map(({ ai, idx }) => {
            // typed watches via helper to avoid RHF overload type issues
            const deadlineRaw = watchField(`actionItems.${idx}.deadline`);
            const progressValue =
              (watchField(`actionItems.${idx}.progress`) as number) || 0;
            // compute status from progress and deadline
            const deadlineVal = watchField(`actionItems.${idx}.deadline`) as
              | Date
              | string
              | null as Date | string | null;
            const today = new Date();
            const computedStatus = (() => {
              const p = Math.round((Number(progressValue) || 0) * 100);
              if (p === 0) return "not-started";
              if (p >= 100) return "completed";
              // between 1 and 99
              // overdue if deadline is past today's date
              if (deadlineVal) {
                const d =
                  deadlineVal instanceof Date
                    ? deadlineVal
                    : new Date(deadlineVal);
                if (!isNaN(d.getTime()) && d < new Date(today.toDateString()))
                  return "overdue";
              }
              return "in-progress";
            })();
            const statusValue = computedStatus;
            const priorityValue =
              (watchField(`actionItems.${idx}.priority`) as string) || "medium";

            const allowedAttendeeIdsSet = new Set<string>(
              (watch("attendees") || []) as string[]
            );
            // include guest attendees with full parity for assignment
            (watch("alsoInAttendance") || ([] as string[])).forEach(
              (id: string) => allowedAttendeeIdsSet.add(id)
            );
            const selectedGroupIds = (watch("groupIds") || []) as string[];
            selectedGroupIds.forEach((gid) => {
              const g = groups.find((gr) => gr.id === gid);
              if (g && g.users)
                g.users.forEach((u) => allowedAttendeeIdsSet.add(u.id));
            });

            const assigneeIds = (watch(`actionItems.${idx}.assigneeIds`) ||
              []) as string[];
            // whether the current user is assigned to this action item
            const userAssigned = !!(
              user &&
              assigneeIds &&
              Array.isArray(assigneeIds) &&
              assigneeIds.includes(user.id)
            );
            // can edit this specific item: admins can edit all; editors only if assigned
            const canEditItem = isAdmin || (isEditor && userAssigned);
            // only the assigned user (regardless of role) can edit progress, actionTaken and remarks
            const canEditOwn = !!userAssigned;
            const attendeeOptions = users
              .filter((u) => allowedAttendeeIdsSet.has(u.id))
              .map((u) => ({ value: u.id, label: u.name }));
            const value = users
              .filter((u) => assigneeIds.includes(u.id))
              .map((u) => ({ value: u.id, label: u.name }));

            const cardKey =
              (ai as unknown as { id?: string }).id || String(idx);
            const expanded = expandedMap[cardKey] ?? true;

            return (
              <div
                key={cardKey}
                className="bg-[#FAF9F5]/50 dark:bg-gray-900/30 rounded-3xl border border-gray-100 dark:border-gray-700 overflow-hidden transition-all hover:shadow-md"
              >
                <div className="flex items-center justify-between p-5 bg-[var(--theme-surface)] dark:bg-gray-800 border-b border-gray-50 dark:border-gray-700/50">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 flex items-center justify-center text-xs font-black shadow-sm ring-1 ring-orange-100 dark:ring-orange-800/30">
                      {idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      {expanded ? (
                        <input
                          type="text"
                          {...zRegister(`actionItems.${idx}.description` as any)}
                          placeholder="What needs to be done?"
                          className="w-full bg-transparent border-none focus:ring-0 text-base font-black text-gray-900 dark:text-white placeholder-gray-400 p-0"
                          readOnly={!canEditItem}
                        />
                      ) : (
                        <div>
                          <h4 className="text-base font-black text-gray-900 dark:text-white truncate">
                            {watch(`actionItems.${idx}.description`) || "Untitled Action Item"}
                          </h4>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest truncate mt-0.5">
                            {(assigneeIds.length &&
                              users
                                .filter((u) => assigneeIds.includes(u.id))
                                .map((u) => u.name)
                                .join(", ")) || "Unassigned"}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center gap-2 mr-2">
                      <Chip color={priorityColors[priorityValue]}>
                        <span className="flex items-center gap-1">
                          <AlertCircle size={10} />
                          {priorityValue}
                        </span>
                      </Chip>
                      <Chip color={statusColors[statusValue]}>
                        {statusValue}
                      </Chip>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedMap((s) => ({ ...s, [cardKey]: !expanded }))}
                      className="p-2.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all shadow-sm border border-gray-50 dark:border-gray-700"
                    >
                      <ChevronDown
                        size={20}
                        className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>
                </div>

                <div className={`transition-all duration-300 ${expanded ? "p-8 space-y-8" : "h-0 invisible overflow-hidden"}`}>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div>
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3 px-1">
                          Primary Assignees
                        </label>
                        <div className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-2xl ring-1 ring-gray-100 dark:ring-gray-700/50 shadow-sm">
                          <Select
                            isMulti
                            options={attendeeOptions}
                            value={value}
                            onChange={(selected) => {
                              if (!isAdmin) return;
                              const casted = selected as unknown as Array<{ value: string }>;
                              (setValue as any)(`actionItems.${idx}.assigneeIds`, casted.map((s) => s.value));
                            }}
                            classNamePrefix="mt-select"
                            isDisabled={!isAdmin}
                            placeholder="Add people..."
                            styles={{
                              control: (base) => ({
                                ...base,
                                borderRadius: '1rem',
                                padding: '4px',
                                border: 'none',
                                boxShadow: 'none',
                                backgroundColor: 'transparent'
                              })
                            }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 px-1">
                            Deadline Date
                          </label>
                          <div className="relative">
                            <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            <input
                              type="date"
                              value={
                                deadlineRaw instanceof Date
                                  ? (deadlineRaw as Date).toISOString().slice(0, 10)
                                  : typeof deadlineRaw === "string" ? (deadlineRaw as string) : ""
                              }
                              onChange={(e) => {
                                if (!isAdmin) return;
                                (setValue as any)(`actionItems.${idx}.deadline`, e.target.value ? new Date(e.target.value) : null);
                              }}
                              disabled={!isAdmin}
                              className="w-full bg-[var(--theme-surface)] dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl pl-11 pr-4 py-3 text-sm font-bold ring-1 ring-gray-100 dark:ring-gray-700/50 shadow-sm border-none focus:ring-2 focus:ring-teal-500/20 [color-scheme:light] dark:[color-scheme:dark]"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2 px-1">
                            Task Priority
                          </label>
                          <select
                            {...(zRegister as any)(`actionItems.${idx}.priority`)}
                            className="w-full bg-[var(--theme-surface)] dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl px-4 py-3 text-sm font-bold ring-1 ring-gray-100 dark:ring-gray-700/50 shadow-sm border-none focus:ring-2 focus:ring-teal-500/20"
                            disabled={!isAdmin}
                          >
                            <option value="low">Low Priority</option>
                            <option value="medium">Medium Priority</option>
                            <option value="high">High Priority</option>
                            <option value="critical">Critical Path</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3 px-1">
                        Execution Progress & Completion Status
                      </label>
                      <div className="flex-1 bg-[var(--theme-surface)] dark:bg-gray-800 rounded-3xl p-6 ring-1 ring-gray-100 dark:ring-gray-700/50 shadow-sm space-y-6">
                        <Slider
                          min={0} max={1} step={0.01}
                          value={progressValue}
                          showPercent
                          statusValue={statusValue}
                          color={statusValue === "completed" ? "green" : statusValue === "overdue" ? "red" : statusValue === "in-progress" ? "blue" : "gray"}
                          onChange={(v) => {
                            if (!canEditOwn) return;
                            (setValue as any)(`actionItems.${idx}.progress`, v);
                          }}
                          disabled={!canEditOwn}
                          className="h-10"
                        />
                        <div className="flex items-center justify-between pt-2 border-t border-gray-50 dark:border-gray-700/50">
                          <div className="flex items-center gap-2">
                             <div className={`w-2 h-2 rounded-full ${
                               statusValue === 'completed' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' : 
                               statusValue === 'overdue' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 
                               statusValue === 'in-progress' ? 'bg-blue-500 animate-pulse' : 'bg-gray-400'
                             }`} />
                             <span className="text-xs font-black uppercase tracking-widest text-gray-600 dark:text-gray-400">{statusValue}</span>
                          </div>
                          <span className="text-xl font-black text-gray-900 dark:text-white tabular-nums">
                            {Math.round(progressValue * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-gray-50 dark:border-gray-700/50">
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3 px-1">
                        Actions Taken
                      </label>
                      <Controller
                        control={control}
                        name={`actionItems.${idx}.actionTaken` as any}
                        defaultValue={""}
                        render={({ field }) => (
                          <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-[var(--theme-surface)] dark:bg-gray-800 overflow-hidden shadow-sm ring-1 ring-gray-50 dark:ring-gray-900">
                            <ReactQuill
                              value={field.value || ""}
                              onChange={(v: string) => canEditOwn && field.onChange(v)}
                              modules={{ toolbar: canEditOwn ? quillToolbar : false }}
                              formats={quillFormats}
                              readOnly={!canEditOwn}
                              placeholder="Describe what has been accomplished..."
                              className="text-gray-900 dark:text-gray-100 min-h-[150px] [&_.ql-toolbar]:border-none [&_.ql-container]:border-none [&_.ql-editor]:min-h-[150px]"
                            />
                          </div>
                        )}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3 px-1">
                        Stakeholder Remarks
                      </label>
                      <Controller
                        control={control}
                        name={`actionItems.${idx}.remarks` as any}
                        defaultValue={""}
                        render={({ field }) => (
                          <div className="rounded-2xl border border-gray-100 dark:border-gray-700 bg-[var(--theme-surface)] dark:bg-gray-800 overflow-hidden shadow-sm ring-1 ring-gray-50 dark:ring-gray-900">
                            <ReactQuill
                              value={field.value || ""}
                              onChange={(v: string) => canEditOwn && field.onChange(v)}
                              modules={{ toolbar: canEditOwn ? quillToolbar : false }}
                              formats={quillFormats}
                              readOnly={!canEditOwn}
                              placeholder="Any additional feedback or dependencies..."
                              className="text-gray-900 dark:text-gray-100 min-h-[150px] [&_.ql-toolbar]:border-none [&_.ql-container]:border-none [&_.ql-editor]:min-h-[150px]"
                            />
                          </div>
                        )}
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-gray-50 dark:border-gray-700/50">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-4 px-1">
                      Evidence & Attachments
                    </label>
                    <Controller
                      control={control}
                      name={`actionItems.${idx}.attachments` as any}
                      render={({ field }) => (
                        <FileUpload
                          files={field.value || []}
                          onFilesChange={(fileIds) => canEditOwn && field.onChange(fileIds)}
                          disabled={!canEditOwn}
                          maxFiles={5}
                          maxSizeInMB={10}
                          acceptedTypes={["image/*", "application/pdf", "application/msword", "text/plain", "text/csv"]}
                        />
                      )}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-6 mt-4 border-t border-gray-50 dark:border-gray-700/50">
                    {canEditOwn && (
                      <button
                        type="button"
                        onClick={async () => {
                          const id = (watchField(`actionItems.${idx}.id`) as string) || undefined;
                          if (!id) { toast.error("Please save the meeting first to persist this item"); return; }
                          const payload: any = {
                            progress: Number(watchField(`actionItems.${idx}.progress`)),
                            actionTaken: watchField(`actionItems.${idx}.actionTaken`),
                            remarks: watchField(`actionItems.${idx}.remarks`),
                            attachments: watchField(`actionItems.${idx}.attachments`),
                            status: statusValue
                          };
                          const res = await authFetch(`/api/action-items/${id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(payload),
                          });
                          if (res.ok) {
                            const updated = await res.json();
                            (setValue as any)(`actionItems.${idx}.progress`, updated.progress);
                            (setValue as any)(`actionItems.${idx}.status`, updated.status);
                            toast.success("Task updated successfully");
                          } else {
                            toast.error("Failed to sync task changes");
                          }
                        }}
                        className="w-full sm:w-auto px-8 py-3 bg-gray-900 dark:bg-[var(--theme-surface)] text-white dark:text-gray-900 text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center gap-2"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                        Save Task Progress
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => remove(idx)}
                        className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:text-red-600 transition-colors py-2 px-4 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/10 flex items-center gap-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Task
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );

          });
        })()}
      </div>

      <div className="mt-4">
        {isAdmin && !isSuggesting && !isEditMode && (
          <button
            type="button"
            onClick={() =>
              append({
                description: "",
                assigneeIds: [],
                deadline: dateValue ?? mergedDefaults.startTime ?? new Date(),
                priority: "medium",
                progress: 0,
                remarks: "",
                actionTaken: "",
                attachments: [],
                status: "not-started",
              })
            }
            className="mt-2 bg-gray-100 text-gray-700 rounded px-3 py-1"
          >
            + Add Action Item
          </button>
        )}
        {isAdmin && !isEditMode && (
          <div className="inline-flex items-center">
            <button
              type="button"
              onClick={async () => {
                if (isSuggesting) return;
                setIsSuggesting(true);
                setShowCancelSuggest(false);
                const controller = new AbortController();
                suggestAbortRef.current = controller;
                const cancelRevealTimer = setTimeout(() => {
                  setShowCancelSuggest(true);
                }, 4000);
                try {
                  const values = getValues();
                  const filteredAgendas =
                    (values.agendas || []).map((agenda: any) => ({
                      id: agenda?.id,
                      title: agenda?.title,
                      resolution: agenda?.resolution,
                    })) || [];

                  const payload: MeetingPayload = {
                    title: values.title,
                    startTime:
                      values.startTime instanceof Date
                        ? values.startTime.toISOString()
                        : values.startTime ?? null,
                    endTime:
                      values.endTime instanceof Date
                        ? values.endTime.toISOString()
                        : values.endTime ?? null,
                    venue: values.venue,
                    reference: values.reference,
                    summary: values.summary,
                    attendees: (values.attendees || []).map((id: string) => {
                      const u = users.find((uu) => uu.id === id);
                      return u ? { id: u.id, name: u.name } : { id, name: id };
                    }),
                    agendas: filteredAgendas,
                    documents: values.documents,
                    groupIds: values.groupIds,
                    groups: undefined,
                  };
                  // Streaming: append each suggestion as it comes in
                  let suggestionCount = 0;
                  console.log(
                    "the payload is this",
                    JSON.stringify(payload, null, 2)
                  );
                  await suggestActionItemsForMeeting(payload, {
                    signal: controller.signal,
                    timeoutMs: 30000000,
                    onItem: (s) => {
                      append({
                        description: s.description,
                        assigneeIds: (s.assignees || []).map((a) => a.id),
                        deadline: s.deadline
                          ? new Date(s.deadline)
                          : new Date(),
                        priority: s.priority,
                        progress: 0,
                        remarks: "",
                        actionTaken: "",
                        attachments: [],
                        status: "not-started",
                        suggested: true,
                      });
                      suggestionCount += 1;
                    },
                  });
                  if (!suggestionCount) {
                    toast.error("No suggestions returned");
                    return;
                  }
                  const message = `Suggestions generated successfully. Added ${suggestionCount} items.`;
                  toast.success(message);
                } catch (err) {
                  if ((err as any)?.name === "CanceledError") {
                    toast("Suggestion request cancelled");
                  } else {
                    toast.error("Failed to fetch suggestions");
                  }
                } finally {
                  setIsSuggesting(false);
                  setShowCancelSuggest(false);
                  clearTimeout(cancelRevealTimer);
                  if (suggestAbortRef.current?.signal?.aborted) {
                    // no-op
                  }
                  suggestAbortRef.current = null;
                }
              }}
              className="mt-2 ml-2 bg-gradient-to-r from-teal-600 to-blue-800 text-white rounded px-4 py-2 flex items-center transition-all min-w-[220px] justify-center"
              disabled={isSuggesting}
              aria-busy={isSuggesting}
            >
              {isSuggesting ? (
                <div className="flex items-center">
                  {/* Animated Bot Icon */}
                  <div className="relative mr-3">
                    <Bot size={18} className="text-white" />
                    <div className="absolute inset-0 rounded-full border-2 border-teal-300 animate-ping opacity-50"></div>
                  </div>

                  {/* Single dynamic text - NO absolute positioning */}
                  <span className="transition-opacity duration-500">
                    {showCancelSuggest
                      ? "Please be patient..."
                      : "Generating suggestions..."}
                  </span>
                </div>
              ) : (
                <div className="flex items-center">
                  <Bot size={18} className="mr-2" />
                  <span>Suggest Action Items (AI)</span>
                </div>
              )}
            </button>

            {isSuggesting && showCancelSuggest && (
              <button
                type="button"
                onClick={() => {
                  suggestAbortRef.current?.abort();
                }}
                className="mt-2 ml-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded px-3 py-2 flex items-center"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="mr-1"
                >
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
                Cancel
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActionItemsPanel;
