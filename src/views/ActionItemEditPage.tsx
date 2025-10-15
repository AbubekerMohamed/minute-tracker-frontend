import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm, useFieldArray } from "react-hook-form";
import ActionItemsPanel from "../components/Meetings/ActionItemsPanel";
import { MeetingFormInput } from "../components/Meetings/MeetingFormBase";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import AppLoader from "../components/Common/Loader";
import { ActionItem, Group, User } from "../types";
import { filterAssignableUsers } from "../utils/userFilter";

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

  if (loading) return <AppLoader />;
  if (!item) return <div className="p-6">Not found</div>;

  return (
    <div className="max-w-3xl mx-auto p-4 bg-white dark:bg-gray-800">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
          Edit Action Item
        </h2>
        <button
          type="button"
          onClick={() => navigate(`/actions/${item.id}`)}
          className="px-3 py-1 rounded-lg border border-teal-300 text-teal-700 hover:bg-teal-50"
        >
          Back
        </button>
      </div>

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
  );
};

export default ActionItemEditPage;
