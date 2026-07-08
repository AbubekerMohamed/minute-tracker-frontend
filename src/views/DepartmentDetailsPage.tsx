import React, { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  Building2,
  Users,
  Pencil,
  Trash2,
  Check,
  X,
  UserPlus,
  Loader2,
  ShieldCheck,
  Eye,
  Pen,
  Crown,
} from "lucide-react";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { UserAvatar } from "../components/Common/UserAvatar";
import PageLoader from "../components/Common/PageLoader";
import { ConfirmModal } from "../components/Common/ConfirmModal";
import Select from "react-select";
import { User } from "../types";

type DeptMemberRole = "owner" | "admin" | "editor" | "viewer";

type Member = {
  user: { id: string; name: string; email: string; avatar?: string };
  role: DeptMemberRole;
};

type Department = {
  id: string;
  name: string;
  parentId?: string;
  depth: number;
  createdAt: string;
  _count?: { memberships: number; children: number };
};

const ROLE_META: Record<
  DeptMemberRole,
  { label: string; icon: React.ElementType; color: string }
> = {
  owner: {
    label: "Owner",
    icon: Crown,
    color: "text-amber-600 bg-amber-50 dark:bg-amber-900/20",
  },
  admin: {
    label: "Admin",
    icon: ShieldCheck,
    color: "text-rose-600 bg-rose-50 dark:bg-rose-900/20",
  },
  editor: {
    label: "Editor",
    icon: Pen,
    color: "text-blue-600 bg-blue-50 dark:bg-blue-900/20",
  },
  viewer: {
    label: "Viewer",
    icon: Eye,
    color: "text-slate-600 bg-slate-100 dark:bg-slate-700",
  },
};

const roleOptions = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

export default function DepartmentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [dept, setDept] = useState<Department | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [myRole, setMyRole] = useState<string>("none");

  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);

  // Inline rename state
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Add member state
  const [addUserId, setAddUserId] = useState<string | null>(null);
  const [addRole, setAddRole] = useState<DeptMemberRole>("viewer");
  const [addSaving, setAddSaving] = useState(false);

  // Per-member role saving
  const [savingRole, setSavingRole] = useState<Record<string, boolean>>({});
  const [removingMember, setRemovingMember] = useState<Record<string, boolean>>(
    {},
  );

  const isSuperAdmin = Boolean(
    (user as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );
  const canManage = isSuperAdmin || myRole === "owner" || myRole === "admin";

  // ── Data fetching ─────────────────────────────────────────────────────────
  const fetchDept = useCallback(async () => {
    if (!id) return;
    try {
      const [dRes, mRes, roleRes] = await Promise.all([
        authFetch(`/api/departments/${id}`),
        authFetch(`/api/departments/${id}/members`),
        authFetch(`/api/departments/${id}/my-role`),
      ]);
      const dJson: Department = dRes.ok ? await dRes.json() : null;
      const mJson: Member[] = mRes.ok ? await mRes.json() : [];
      const rJson = roleRes.ok ? await roleRes.json() : { role: "none" };

      setDept(dJson);
      setNameInput(dJson?.name ?? "");
      setMembers(Array.isArray(mJson) ? mJson : []);
      setMyRole(rJson.role ?? "none");
    } catch {
      toast.error("Failed to load department");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDept();
  }, [fetchDept]);

  useEffect(() => {
    authFetch("/api/users")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: User[]) => setAllUsers(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setUsersLoading(false));
  }, []);

  // ── Rename ────────────────────────────────────────────────────────────────
  const handleRename = async () => {
    if (!id || !nameInput.trim()) return;
    setRenameSaving(true);
    try {
      const res = await authFetch(`/api/departments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameInput.trim() }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.message || "Failed to rename");
      }
      setDept((d) => (d ? { ...d, name: nameInput.trim() } : d));
      setRenaming(false);
      toast.success("Department renamed");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to rename");
    } finally {
      setRenameSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/departments/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.message || "Failed to delete");
      }
      toast.success("Department deleted");
      navigate("/departments");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setDeleting(false);
      setShowDeleteModal(false);
    }
  };

  // ── Change member role ────────────────────────────────────────────────────
  const handleRoleChange = async (memberId: string, newRole: string) => {
    if (!id) return;
    setSavingRole((s) => ({ ...s, [memberId]: true }));
    try {
      const res = await authFetch(
        `/api/departments/${id}/members/${memberId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role: newRole }),
        },
      );
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.message || "Failed to update role");
      }
      setMembers((ms) =>
        ms.map((m) =>
          m.user.id === memberId
            ? { ...m, role: newRole as DeptMemberRole }
            : m,
        ),
      );
      toast.success("Role updated");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setSavingRole((s) => ({ ...s, [memberId]: false }));
    }
  };

  // ── Remove member ─────────────────────────────────────────────────────────
  const handleRemoveMember = async (memberId: string) => {
    if (!id) return;
    setRemovingMember((s) => ({ ...s, [memberId]: true }));
    try {
      const res = await authFetch(
        `/api/departments/${id}/members/${memberId}`,
        {
          method: "DELETE",
        },
      );
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.message || "Failed to remove member");
      }
      setMembers((ms) => ms.filter((m) => m.user.id !== memberId));
      toast.success("Member removed");
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove member",
      );
    } finally {
      setRemovingMember((s) => ({ ...s, [memberId]: false }));
    }
  };

  // ── Add member ────────────────────────────────────────────────────────────
  const handleAddMember = async () => {
    if (!id || !addUserId) return;
    setAddSaving(true);
    try {
      const res = await authFetch(`/api/departments/${id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: addUserId, role: addRole }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.message || "Failed to add member");
      }
      await fetchDept(); // refresh full list
      setAddUserId(null);
      setAddRole("viewer");
      toast.success("Member added");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to add member");
    } finally {
      setAddSaving(false);
    }
  };

  // ── Derived data ──────────────────────────────────────────────────────────
  const memberIds = new Set(members.map((m) => m.user.id));
  const addableUsers = allUsers
    .filter((u) => !memberIds.has(u.id))
    .map((u) => ({ value: u.id, label: `${u.name} (${u.email})` }));

  if (loading) return <PageLoader />;
  if (!dept)
    return <div className="p-8 text-slate-500">Department not found.</div>;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      {/* Header bar */}
      <div className="sticky top-0 z-20 bg-[var(--form-bg)] border-b border-slate-200 dark:border-slate-700 px-4 py-2 flex items-center gap-3">
        <button
          onClick={() => navigate("/departments")}
          className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Building2 className="h-4 w-4 text-teal-500 shrink-0" />

        {/* Inline rename */}
        {renaming ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRename();
                if (e.key === "Escape") setRenaming(false);
              }}
              className="flex-1 max-w-xs text-sm font-bold bg-transparent border-b-2 border-[var(--color-primary)] outline-none px-1 py-0.5 text-slate-800 dark:text-white"
            />
            <button
              onClick={handleRename}
              disabled={renameSaving}
              className="p-1 rounded text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-50"
            >
              {renameSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
            </button>
            <button
              onClick={() => {
                setRenaming(false);
                setNameInput(dept.name);
              }}
              className="p-1 rounded text-slate-400 hover:bg-slate-100 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <h1 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-tight">
              {dept.name}
            </h1>
            {canManage && (
              <button
                onClick={() => setRenaming(true)}
                className="p-1 rounded text-slate-400 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 transition-colors"
                title="Rename department"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Meta chips */}
        <div className="hidden sm:flex items-center gap-2 text-[11px] text-slate-400 font-medium">
          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full">
            {dept._count?.memberships ?? members.length} members
          </span>
          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full">
            {dept._count?.children ?? 0} sub-depts
          </span>
          <span className="px-2 py-0.5 bg-teal-50 dark:bg-teal-900/30 text-teal-600 rounded-full capitalize">
            Your role: {myRole}
          </span>
        </div>

        {/* Analytics + Delete */}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => navigate(`/departments/${dept.id}/analytics`)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-bold text-[var(--color-primary)] border border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)]/5 transition-colors"
            title="View Analytics"
          >
            <span>📊</span> Analytics
          </button>
          {(isSuperAdmin || myRole === "owner") && (
            <button
              onClick={() => setShowDeleteModal(true)}
              className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
              title="Delete department"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 p-4 max-w-4xl mx-auto w-full space-y-6">
        {/* ── Members section ─────────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              Members ({members.length})
            </h2>
          </div>

          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            {members.length === 0 ? (
              <p className="text-sm text-slate-400 italic p-4">
                No members yet.
              </p>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5]/60 dark:bg-slate-900/40 border-b border-slate-100 dark:border-slate-700">
                    <th className="px-4 py-2.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Member
                    </th>
                    <th className="px-4 py-2.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Role
                    </th>
                    {canManage && (
                      <th className="px-4 py-2.5 text-[10px] font-bold text-slate-500 uppercase tracking-wider w-12"></th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {members.map((m) => {
                    const roleMeta = ROLE_META[m.role] ?? ROLE_META.viewer;
                    const RoleIcon = roleMeta.icon;
                    const isOwner = m.role === "owner";
                    const isLoadingRole = savingRole[m.user.id];
                    const isRemoving = removingMember[m.user.id];

                    return (
                      <tr
                        key={m.user.id}
                        className="hover:bg-[#FAF9F5]/60 dark:hover:bg-slate-700/30 transition-colors"
                      >
                        {/* Member info */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <UserAvatar name={m.user.name} size="sm" />
                            <div>
                              <p className="text-sm font-semibold text-slate-800 dark:text-white">
                                {m.user.name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {m.user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Role badge / dropdown */}
                        <td className="px-4 py-3">
                          {canManage && !isOwner ? (
                            <div className="flex items-center gap-2">
                              <select
                                value={m.role}
                                disabled={isLoadingRole}
                                onChange={(e) =>
                                  handleRoleChange(m.user.id, e.target.value)
                                }
                                className="text-[12px] font-semibold border border-slate-200 dark:border-slate-600 bg-transparent rounded px-2 py-1 outline-none focus:border-[var(--color-primary)] transition-colors disabled:opacity-50"
                              >
                                {roleOptions.map((o) => (
                                  <option key={o.value} value={o.value}>
                                    {o.label}
                                  </option>
                                ))}
                              </select>
                              {isLoadingRole && (
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />
                              )}
                            </div>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${roleMeta.color}`}
                            >
                              <RoleIcon className="h-3 w-3" />
                              {roleMeta.label}
                            </span>
                          )}
                        </td>

                        {/* Remove button */}
                        {canManage && (
                          <td className="px-4 py-3 text-right">
                            {!isOwner && (
                              <button
                                onClick={() => handleRemoveMember(m.user.id)}
                                disabled={isRemoving}
                                className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors disabled:opacity-50"
                                title="Remove member"
                              >
                                {isRemoving ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* ── Add member section ───────────────────────────────────────────── */}
        {canManage && (
          <section>
            <h2 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-3">
              <UserPlus className="h-3.5 w-3.5" />
              Add Member
            </h2>

            <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                {/* User picker */}
                <div className="flex-1 min-w-0">
                  {usersLoading ? (
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading users…
                    </div>
                  ) : (
                    <Select
                      placeholder="Search users to add…"
                      options={addableUsers}
                      value={
                        addableUsers.find((o) => o.value === addUserId) ?? null
                      }
                      onChange={(opt) => setAddUserId(opt?.value ?? null)}
                      noOptionsMessage={() =>
                        addableUsers.length === 0
                          ? "All users are already members"
                          : "No matches"
                      }
                      styles={{
                        control: (b) => ({
                          ...b,
                          border: "1px solid var(--border-input, #e2e8f0)",
                          borderRadius: "6px",
                          boxShadow: "none",
                          backgroundColor: "transparent",
                          "&:hover": { borderColor: "var(--color-primary)" },
                          minWidth: "220px",
                        }),
                        menu: (b) => ({ ...b, zIndex: 9999 }),
                      }}
                    />
                  )}
                </div>

                {/* Role picker */}
                <select
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value as DeptMemberRole)}
                  className="text-[13px] font-medium border border-slate-200 dark:border-slate-600 bg-transparent rounded-md px-3 py-[7px] outline-none focus:border-[var(--color-primary)] transition-colors"
                >
                  {roleOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>

                {/* Add button */}
                <button
                  onClick={handleAddMember}
                  disabled={!addUserId || addSaving}
                  className="flex items-center gap-2 px-4 py-2 bg-[var(--color-primary)] text-white rounded-md text-[13px] font-semibold hover:opacity-90 disabled:opacity-40 transition-all"
                >
                  {addSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  Add
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title="Delete Department"
        message={`Are you sure you want to delete "${dept.name}"? This will also delete all child departments. Departments with meetings cannot be deleted.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
