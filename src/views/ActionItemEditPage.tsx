import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import ActionItemsPanel from "../components/Meetings/ActionItemsPanel";
import { MeetingFormInput } from "../components/Meetings/MeetingFormBase";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { ActionItem, Group, User } from "../types";
import { filterAssignableUsers } from "../utils/userFilter";
import { ControlPanel } from "../components/Common/ControlPanel";

type FormShape = {
  actionItems: Array<{
    id?: string;
    description: string;
    assigneeIds: string[];
    deadline: Date | string | null;
    priority: "low" | "medium" | "high" | "critical";
    progress: number;
    remarks?: string;
    actionTaken?: string;
    status?: string;
    attachments?: string[];
  }>;
  attendees?: string[];
  groupIds?: string[];
  date?: Date | string | null;
};

const ActionItemEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [item, setItem] = useState<ActionItem | null>(null);

  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  // Without department context we only know about super-admin status here.
  const isAdmin = isSuperAdmin;
  const isEditor = false;

  const form = useForm<FormShape>({
    defaultValues: { actionItems: [] },
  });
  const { control, setValue, watch, getValues, register: zRegister } = form;
  const { fields, append, remove, replace } = useFieldArray<
    FormShape,
    "actionItems"
  >({
    control,
    name: "actionItems",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [itRes, usersRes, groupsRes] = await Promise.all([
          authFetch(`/api/action-items/${id}`),
          authFetch(`/api/users`),
          authFetch(`/api/groups`),
        ]);
        const it = itRes.ok ? ((await itRes.json()) as ActionItem) : null;
        const us = usersRes.ok ? ((await usersRes.json()) as User[]) : [];
        const gs = groupsRes.ok ? ((await groupsRes.json()) as Group[]) : [];
        if (!active) return;
        setItem(it);
        setUsers(filterAssignableUsers(Array.isArray(us) ? us : []));
        setGroups(Array.isArray(gs) ? gs : []);
        if (it) {
          replace([
            {
              id: it.id,
              description: it.description || "",
              assigneeIds: (it.assignees || []).map((a) => a.id),
              deadline: it.deadline ? new Date(it.deadline) : null,
              priority:
                (it.priority as "low" | "medium" | "high" | "critical") ||
                "medium",
              progress: typeof it.progress === "number" ? it.progress : 0,
              remarks: it.remarks || "",
              actionTaken: it.actionTaken || "",
              status: it.status || "not-started",
              attachments: Array.isArray(it.attachments) ? it.attachments : [],
            },
          ]);
          setValue("date", it.deadline ? new Date(it.deadline) : null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, replace, setValue]);

  const mergedDefaults = useMemo(
    () => ({
      date: item?.deadline ? new Date(item.deadline) : new Date(),
    }),
    [item]
  );

  if (loading) return <PageLoader />;
  if (!item) return <div className="p-6">Not found</div>;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel 
        title={item.description}
        breadcrumbs={[
          { label: "Tasks", href: "/tasks" },
          { label: "Edit Task" }
        ]}
      />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-4xl mx-auto bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-[#FAF9F5]/50 dark:bg-slate-900/50">
            <h2 className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider">
              Modify Task Properties
            </h2>
            <button
              type="button"
              onClick={() => navigate(`/tasks/${item.id}`)}
              className="px-3 py-1 bg-[var(--theme-surface)] dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-[4px] text-[12px] font-medium text-slate-500 hover:bg-slate-50 transition-colors"
            >
              Back to Details
            </button>
          </div>
          <div className="p-4 sm:p-6">

          <ActionItemsPanel
            fields={fields}
            watch={watch}
            control={control}
            setValue={setValue}
            getValues={getValues}
            append={append}
            remove={remove}
            users={users}
            groups={groups}
            isAdmin={!!isAdmin}
            isEditor={!!isEditor}
            user={user || null}
            mergedDefaults={mergedDefaults as unknown as MeetingFormInput}
            zRegister={
              zRegister as unknown as import("react-hook-form").UseFormRegister<FormShape>
            }
            isEditMode={true}
          />
        </div>
      </div>
    </div>
    </div>
  );
};

export default ActionItemEditPage;
