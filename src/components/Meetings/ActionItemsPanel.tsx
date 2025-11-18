/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { Bot, ChevronDown } from "lucide-react";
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
    <div className="bg-white dark:bg-gray-800 dark:text-gray-300">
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

          return visibleEntries.map(({ ai, idx }, vIdx) => {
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
                className="bg-white border border-teal-300 rounded-lg p-4 shadow-sm dark:bg-gray-800 dark:text-gray-300"
              >
                {!expanded && (
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-base">
                        {vIdx + 1}
                        {". "}
                        {watch(`actionItems.${idx}.description`) || "Untitled"}
                      </h4>
                      <div className="text-sm text-gray-600 mt-1 dark:text-gray-300">
                        {(assigneeIds.length &&
                          users
                            .filter((u) => assigneeIds.includes(u.id))
                            .map((u) => u.name)
                            .join(", ")) ||
                          "Unassigned"}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMap((s) => ({ ...s, [cardKey]: !expanded }))
                      }
                      className="p-2 hover:bg-teal-400 bg-teal-200 rounded-full dark:bg-teal-900 dark:text-white"
                      aria-expanded={expanded}
                    >
                      <ChevronDown
                        size={18}
                        className={`transition-transform ${
                          expanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                )}

                {expanded && (
                  <div className=" space-y-2 py-2">
                    <div className=" space-y-2 p-2 bg-teal-50 dark:bg-gray-800 rounded-lg">
                      <div>
                        <label className="text-xs text-gray-600 dark:text-gray-300 block">
                          Description
                        </label>
                        <div className="flex items-center gap-2 ">
                          {
                            <span className=" text-gray-900 dark:text-gray-300">
                              #{vIdx + 1}
                            </span>
                          }
                          <input
                            type="text"
                            {...zRegister(
                              `actionItems.${idx}.description` as any
                            )}
                            placeholder="Description"
                            className="border dark:bg-gray-800 dark:text-gray-50 border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full"
                            readOnly={!canEditItem}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMap((s) => ({
                                ...s,
                                [cardKey]: !expanded,
                              }))
                            }
                            className="p-2 hover:bg-teal-400 bg-teal-200 dark:bg-teal-600 rounded-full"
                            aria-expanded={expanded}
                          >
                            <ChevronDown
                              size={18}
                              className={`transition-transform ${
                                expanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs text-gray-600 dark:text-gray-300 block">
                          Assignees
                        </label>
                        <Select
                          isMulti
                          options={attendeeOptions}
                          value={value}
                          onChange={(selected) => {
                            if (!isAdmin) return;
                            const casted = selected as unknown as Array<{
                              value: string;
                            }>;
                            (
                              setValue as unknown as (
                                p: string,
                                v: string[]
                              ) => void
                            )(
                              `actionItems.${idx}.assigneeIds`,
                              casted.map((s) => s.value)
                            );
                          }}
                          classNamePrefix="react-select"
                          isDisabled={!isAdmin}
                        />
                      </div>

                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs text-gray-600 dark:text-gray-300 block">
                            Deadline
                          </label>
                          <input
                            type="date"
                            value={
                              deadlineRaw instanceof Date
                                ? (deadlineRaw as Date)
                                    .toISOString()
                                    .slice(0, 10)
                                : typeof deadlineRaw === "string"
                                ? (deadlineRaw as string)
                                : ""
                            }
                            onChange={(e) => {
                              if (!isAdmin) return;
                              (
                                setValue as unknown as (
                                  p: string,
                                  v: unknown
                                ) => void
                              )(
                                `actionItems.${idx}.deadline`,
                                e.target.value ? new Date(e.target.value) : null
                              );
                            }}
                            disabled={!isAdmin}
                            className="border border-gray-300 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-50  rounded px-2 py-1 w-full"
                          />
                        </div>
                        <div className="flex-1 flex items-center justify-between">
                          <div>
                            <label className="text-xs text-gray-600 dark:text-gray-300 block">
                              Priority
                            </label>
                            <select
                              {...(zRegister as unknown as any)(
                                `actionItems.${idx}.priority`
                              )}
                              className="border border-gray-300 bg-gray-50 dark:bg-gray-800 rounded px-2 py-1 w-fit"
                              disabled={!isAdmin}
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                              <option value="critical">Critical</option>
                            </select>
                          </div>
                          <div className="mt-1">
                            <Chip color={priorityColors[priorityValue]}>
                              {priorityValue}
                            </Chip>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 ">
                      <label className=" text-gray-600 dark:text-gray-300 block">
                        Action Taken
                      </label>
                      <Controller
                        control={control}
                        name={`actionItems.${idx}.actionTaken` as any}
                        defaultValue={""}
                        render={({ field }) =>
                          canEditOwn ? (
                            <ReactQuill
                              value={field.value || ""}
                              onChange={(v: string) =>
                                canEditOwn && field.onChange(v)
                              }
                              modules={{ toolbar: quillToolbar }}
                              formats={quillFormats}
                              readOnly={false}
                              className="dark:text-gray-50 pb-2 max-h-[50vh] overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                            />
                          ) : (
                            <div
                              className="prose max-w-none text-sm text-gray-800  dark:text-gray-50 mt-1"
                              dangerouslySetInnerHTML={{
                                __html:
                                  field.value ||
                                  "<div class='text-gray-400'>No action taken</div>",
                              }}
                            />
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className=" text-gray-600 dark:text-gray-300 block">
                        Remarks
                      </label>
                      <Controller
                        control={control}
                        name={`actionItems.${idx}.remarks` as any}
                        defaultValue={""}
                        render={({ field }) =>
                          canEditOwn ? (
                            <ReactQuill
                              value={field.value || ""}
                              onChange={(v: string) =>
                                canEditOwn && field.onChange(v)
                              }
                              modules={{ toolbar: quillToolbar }}
                              formats={quillFormats}
                              readOnly={false}
                              className="dark:text-gray-50 pb-2 max-h-[50vh] overflow-hidden [&_.ql-container]:h-[50vh] [&_.ql-editor]:h-full [&_.ql-editor]:overflow-y-scroll [&_.ql-editor]:pb-6 [&_.ql-editor]:pr-2"
                            />
                          ) : (
                            <div
                              className="prose max-w-none text-sm text-gray-800 dark:text-gray-50 mt-1"
                              // remarks stored as HTML by ReactQuill – render safely
                              dangerouslySetInnerHTML={{
                                __html:
                                  field.value ||
                                  "<div class='text-gray-400'>No remarks</div>",
                              }}
                            />
                          )
                        }
                      />
                    </div>

                    {/* File Attachments Section */}
                    <div>
                      <label className="text-gray-600 dark:text-gray-300 block mb-2">
                        Attachments
                      </label>
                      <Controller
                        control={control}
                        name={`actionItems.${idx}.attachments` as any}
                        render={({ field }) => (
                          <>
                            <div className="mt-2">
                              <FileUpload
                                files={field.value || []}
                                onFilesChange={(fileIds) => {
                                  if (canEditOwn) {
                                    field.onChange(fileIds);
                                  }
                                }}
                                disabled={!canEditOwn}
                                maxFiles={5}
                                maxSizeInMB={10}
                                acceptedTypes={[
                                  "image/*",
                                  "application/pdf",
                                  "application/msword",
                                  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                                  "application/vnd.ms-excel",
                                  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                  "text/plain",
                                  "text/csv",
                                ]}
                              />
                            </div>
                          </>
                        )}
                      />
                    </div>

                    <div className="flex space-x-2">
                      <label className=" text-gray-600 dark:text-gray-300 block">
                        Progress
                      </label>
                      <Slider
                        min={0}
                        max={1}
                        step={0.01}
                        value={progressValue}
                        showPercent
                        statusValue={statusValue}
                        color={
                          statusValue === "completed"
                            ? "green"
                            : statusValue === "overdue"
                            ? "red"
                            : statusValue === "in-progress"
                            ? "blue"
                            : "gray"
                        }
                        onChange={(v) => {
                          if (!canEditOwn) return;
                          (
                            setValue as unknown as (
                              p: string,
                              v: number
                            ) => void
                          )(`actionItems.${idx}.progress`, v);
                        }}
                        disabled={!canEditOwn}
                        className="px-4 h-6 flex-1"
                      />
                      <div className="flex flex-row space-x-2 items-center">
                        <div>
                          <label className=" text-gray-600 dark:text-gray-300">
                            Status
                          </label>
                        </div>
                        <div>
                          <Chip color={statusColors[statusValue]}>
                            {statusValue}
                          </Chip>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      {canEditOwn && (
                        <div className="flex items-center">
                          <button
                            type="button"
                            onClick={async () => {
                              const id =
                                (watchField(`actionItems.${idx}.id`) as
                                  | string
                                  | undefined) || undefined;
                              if (!id) {
                                toast.error("Cannot save unsaved action item");
                                return;
                              }
                              const payload: Record<string, unknown> = {};
                              const rawProgress = watchField(
                                `actionItems.${idx}.progress`
                              ) as number | undefined;
                              if (rawProgress !== undefined)
                                payload.progress = Number(rawProgress);
                              const rawActionTaken = watchField(
                                `actionItems.${idx}.actionTaken`
                              ) as string | undefined;
                              if (rawActionTaken !== undefined)
                                payload.actionTaken = rawActionTaken;
                              const rawRemarks = watchField(
                                `actionItems.${idx}.remarks`
                              ) as string | undefined;
                              if (rawRemarks !== undefined)
                                payload.remarks = rawRemarks;
                              const rawAttachments = watchField(
                                `actionItems.${idx}.attachments`
                              ) as string[] | undefined;
                              if (rawAttachments !== undefined)
                                payload.attachments = rawAttachments;
                              // status is computed from progress/deadline; include computed status in payload
                              const rawStatus = statusValue as
                                | string
                                | undefined;
                              if (Object.keys(payload).length === 0) {
                                toast.error("No changes to save");
                                return;
                              }
                              if (rawStatus !== undefined)
                                payload.status = rawStatus;
                              const res = await authFetch(
                                `/api/action-items/${id}`,
                                {
                                  method: "PUT",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify(payload),
                                }
                              );
                              if (res.status === 401) {
                                localStorage.removeItem("token");
                                toast.error(
                                  "Session expired or unauthorized. Please log in."
                                );
                                return;
                              }
                              const text = await res.text();
                              let body: unknown = null;
                              try {
                                body = text ? JSON.parse(text) : null;
                              } catch {
                                body = text;
                              }
                              if (!res.ok) {
                                let msg =
                                  text || res.statusText || "Save failed";
                                if (body && typeof body === "object") {
                                  const b = body as Record<string, unknown>;
                                  if (typeof b.message === "string")
                                    msg = b.message;
                                }
                                if (
                                  res.status === 404 ||
                                  /not found/i.test(String(msg))
                                ) {
                                  toast.error(
                                    "Action item not found on server. It may not be persisted yet (save the meeting first) or it was deleted. Please refresh the meeting or recreate the item before saving."
                                  );
                                } else {
                                  toast.error(
                                    `Failed to save action item: ${msg}`
                                  );
                                }
                                return;
                              }
                              if (body && typeof body === "object") {
                                const updated = body as Record<string, unknown>;
                                if (typeof updated.progress === "number")
                                  (
                                    setValue as unknown as (
                                      p: string,
                                      v: unknown
                                    ) => void
                                  )(
                                    `actionItems.${idx}.progress`,
                                    updated.progress
                                  );
                                if (typeof updated.actionTaken === "string")
                                  (
                                    setValue as unknown as (
                                      p: string,
                                      v: unknown
                                    ) => void
                                  )(
                                    `actionItems.${idx}.actionTaken`,
                                    updated.actionTaken
                                  );
                                if (typeof updated.remarks === "string")
                                  (
                                    setValue as unknown as (
                                      p: string,
                                      v: unknown
                                    ) => void
                                  )(
                                    `actionItems.${idx}.remarks`,
                                    updated.remarks
                                  );
                                if (Array.isArray(updated.attachments))
                                  (
                                    setValue as unknown as (
                                      p: string,
                                      v: unknown
                                    ) => void
                                  )(
                                    `actionItems.${idx}.attachments`,
                                    updated.attachments
                                  );
                                if (typeof updated.status === "string")
                                  (
                                    setValue as unknown as (
                                      p: string,
                                      v: unknown
                                    ) => void
                                  )(
                                    `actionItems.${idx}.status`,
                                    updated.status as any
                                  );
                              }
                              toast.success("Action item saved");
                            }}
                            className="ml-4 px-3 py-1 bg-green-700 text-white rounded text-sm"
                          >
                            Update Action Item
                          </button>
                        </div>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => remove(idx)}
                          className="text-red-500 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                )}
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
