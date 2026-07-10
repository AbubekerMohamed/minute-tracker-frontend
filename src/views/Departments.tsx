import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  Plus,
  Folder,
  Users,
  ChevronLeft,
  Building2,
  Pencil,
  Settings,
} from "lucide-react";

import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView } from "../components/Common/ActivityView";
import { CalendarView } from "../components/Common/CalendarView";
import {
  DepartmentTree,
  DepartmentNode,
} from "../components/Organization/DepartmentTree";

import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import {
  DepartmentForm,
  DepartmentFormInput,
} from "../components/Departments/DepartmentForm";
import { User } from "../types";

type Department = {
  id: string;
  name: string;
  parentId?: string;
  parentName?: string;
  depth?: number;
  /** Prisma _count — relation name is `memberships`, not `members` */
  _count?: { memberships: number; children: number };
  createdAt?: string;
};

type FormMode = "create" | "edit";

export default function Departments() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [view, setView] = useState<ViewMode>("list");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [currentDeptName, setCurrentDeptName] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [loading, setLoading] = useState(true);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [editTarget, setEditTarget] = useState<Department | null>(null);
  const [formSaving, setFormSaving] = useState(false);

  const [searchChips, setSearchChips] = useState<string[]>([]);

  const isSuperAdmin = Boolean(
    (user as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );

  // ── Fetch users once on mount ─────────────────────────────────────────────
  useEffect(() => {
    authFetch("/api/users")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: User[]) => setUsers(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setUsersLoading(false));
  }, []);

  // ── Fetch departments whenever currentId changes ──────────────────────────
  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    try {
      // When drilled into a specific department, fetch its direct children for
      // kanban/calendar/activity views.  For the top-level tree view we always
      // fetch all accessible departments (which now include parentId) so we can
      // render the full hierarchy without extra round-trips.
      const url = currentId
        ? `/api/departments/${currentId}/children`
        : `/api/departments/accessible`;
      const res = await authFetch(url);
      const data = res.ok ? await res.json() : [];
      setDepartments(Array.isArray(data) ? data : []);

      if (currentId) {
        const dRes = await authFetch(`/api/departments/${currentId}`);
        const dJson = dRes.ok ? await dRes.json() : null;
        setCurrentDeptName(dJson?.name ?? null);
      } else {
        setCurrentDeptName(null);
      }
    } catch {
      toast.error("Failed to load departments");
    } finally {
      setLoading(false);
    }
  }, [currentId]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const openCreateForm = () => {
    setFormMode("create");
    setEditTarget(null);
    setShowForm(true);
  };

  const openEditForm = (dept: Department, e: React.MouseEvent) => {
    e.stopPropagation(); // prevent row-click from drilling down
    setFormMode("edit");
    setEditTarget(dept);
    setShowForm(true);
  };

  // ── Save handler (create or edit) ─────────────────────────────────────────
  const handleSave = async (values: DepartmentFormInput) => {
    setFormSaving(true);
    try {
      if (formMode === "edit" && editTarget) {
        // 1. Rename if name changed
        if (values.name.trim() !== editTarget.name) {
          const res = await authFetch(`/api/departments/${editTarget.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: values.name.trim() }),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.message || "Failed to rename department");
          }
        }

        // 2. Apply member edits (role changes and removals) in parallel
        const editPromises = (values.memberEdits ?? []).map(async (edit) => {
          if (edit.remove) {
            const r = await authFetch(
              `/api/departments/${editTarget.id}/members/${edit.userId}`,
              {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
              },
            );
            if (!r.ok) {
              const e = await r.json().catch(() => ({}));
              throw new Error(e.message || `Failed to remove member`);
            }
          } else {
            const r = await authFetch(
              `/api/departments/${editTarget.id}/members/${edit.userId}`,
              {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role: edit.role }),
              },
            );
            if (!r.ok) {
              const e = await r.json().catch(() => ({}));
              throw new Error(e.message || `Failed to update member role`);
            }
          }
        });

        // 3. Add new members
        const addPromises = (values.newMembers ?? []).map(async (nm) => {
          const r = await authFetch(
            `/api/departments/${editTarget.id}/members`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ userId: nm.userId, role: nm.role }),
            },
          );
          if (!r.ok) {
            const e = await r.json().catch(() => ({}));
            throw new Error(e.message || `Failed to add member`);
          }
        });

        await Promise.all([...editPromises, ...addPromises]);
        toast.success("Department updated!");
      } else {
        // POST – create new (top-level or child)
        const url = currentId
          ? `/api/departments/${currentId}/children`
          : `/api/departments`;

        const initialMembers = (values.members ?? []).map((userId) => ({
          userId,
          role: values.role ?? "viewer",
        }));

        const res = await authFetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: values.name.trim(),
            initialMembers,
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.message || "Failed to create department");
        }
        toast.success("Department created!");
      }

      fetchDepartments();
      setShowForm(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";
      toast.error(message);
    } finally {
      setFormSaving(false);
    }
  };

  // ── Filtered list ─────────────────────────────────────────────────────────
  const filteredDepts = useMemo(() => {
    if (searchChips.length === 0) return departments;
    return departments.filter((d) =>
      searchChips.every((chip) =>
        d.name.toLowerCase().includes(chip.toLowerCase()),
      ),
    );
  }, [departments, searchChips]);

  // ── List view columns ─────────────────────────────────────────────────────
  const listColumns: Column<Department>[] = [
    {
      header: "Name",
      key: "name",
      render: (d) => (
        <div className="flex items-center gap-3">
          <Folder className="h-4 w-4 text-teal-500 shrink-0" />
          <span className="font-bold text-slate-800 dark:text-white">
            {d.name}
          </span>
        </div>
      ),
    },
    {
      header: "Parent",
      key: "parentName",
      render: (d) =>
        d.parentName ?? (
          <span className="text-slate-300 italic">Top-level</span>
        ),
    },
    {
      header: "Members",
      key: "memberCount",
      render: (d) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Users className="h-3.5 w-3.5" />
          <span>{d._count?.memberships ?? 0}</span>
        </div>
      ),
    },
    {
      header: "Sub-Depts",
      key: "childCount",
      render: (d) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Building2 className="h-3.5 w-3.5" />
          <span>{d._count?.children ?? 0}</span>
        </div>
      ),
    },
    // Actions column — edit + manage
    {
      header: "",
      key: "actions",
      render: (d) => (
        <div
          className="flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={(e) => openEditForm(d, e)}
            className="p-1.5 rounded text-slate-400 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 transition-colors"
            title="Edit department"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/departments/${d.id}/details`);
            }}
            className="p-1.5 rounded text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors"
            title="Manage members"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const kanbanColumns = useMemo(
    () => [{ id: "active", title: "Active Departments", items: filteredDepts }],
    [filteredDepts],
  );

  if (loading && departments.length === 0) return <PageLoader />;

  const formTitle =
    formMode === "edit"
      ? `Edit "${editTarget?.name}"`
      : currentId
        ? "Create Child Department"
        : "New Department";

  const formSubmitLabel =
    formMode === "edit"
      ? "Save Changes"
      : currentId
        ? "Create Child"
        : "Create";

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title={currentDeptName ?? "Departments"}
        breadcrumbs={
          currentId
            ? [
                { label: "Departments", href: "#" },
                { label: currentDeptName ?? "" },
              ]
            : [{ label: "Organization" }, { label: "Departments" }]
        }
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder="Search departments..."
      />

      <div className="p-2 overflow-hidden flex-1 flex flex-col">
        {/* Action bar */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {currentId && (
              <button
                onClick={() => {
                  setCurrentId(null);
                  setCurrentDeptName(null);
                }}
                className="flex items-center gap-2 px-3 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 shadow-sm"
              >
                <ChevronLeft className="h-4 w-4" />
                BACK
              </button>
            )}
          </div>

          <button
            onClick={openCreateForm}
            className="flex items-center gap-2 px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-black hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[3px]" />
            {currentId ? "ADD CHILD" : "NEW DEPARTMENT"}
          </button>
        </div>

        {/* Views */}
        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {view === "list" && !currentId && (
            /* ── Top-level: hierarchical tree view ─────────────────────── */
            <div className="h-full overflow-y-auto">
              {filteredDepts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-48 text-slate-400 gap-2">
                  <Building2 className="w-10 h-10 opacity-40" />
                  <p className="text-sm">No departments yet</p>
                </div>
              ) : (
                <DepartmentTree
                  departments={filteredDepts as DepartmentNode[]}
                  onDepartmentClick={(d) => setCurrentId(d.id)}
                  onEditClick={(d, e) => openEditForm(d as Department, e)}
                  onManageClick={(d, e) => {
                    e.stopPropagation();
                    navigate(`/departments/${d.id}/details`);
                  }}
                  defaultExpanded={true}
                  className="py-2"
                />
              )}
            </div>
          )}

          {view === "list" && currentId && (
            /* ── Drilled into a department: flat child list ─────────────── */
            <ListView
              data={filteredDepts}
              columns={listColumns}
              onRowClick={(d) => setCurrentId(d.id)}
            />
          )}

          {view === "kanban" && (
            <KanbanView
              columns={kanbanColumns}
              renderCard={(d) => (
                <div className="cursor-pointer">
                  <div className="flex items-center justify-between mb-3">
                    <div
                      onClick={() => setCurrentId(d.id)}
                      className="p-2 rounded-[4px] bg-teal-50 dark:bg-teal-900/30"
                    >
                      <Folder className="h-5 w-5 text-teal-600" />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => openEditForm(d, e)}
                        className="p-1 rounded text-slate-400 hover:text-[var(--color-primary)] transition-colors"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/departments/${d.id}/details`);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-teal-600 transition-colors"
                        title="Manage members"
                      >
                        <Settings className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-[10px] font-bold text-slate-400 bg-[#FAF9F5] dark:bg-slate-700 px-1.5 py-0.5 rounded-full uppercase">
                        {d._count?.children ?? 0} SUB
                      </span>
                    </div>
                  </div>
                  <h4
                    onClick={() => setCurrentId(d.id)}
                    className="text-[15px] font-bold text-slate-800 dark:text-white leading-tight mb-1"
                  >
                    {d.name}
                  </h4>
                  <div className="flex items-center gap-2 text-[12px] text-slate-400 font-medium">
                    <Users className="h-3.5 w-3.5" />
                    <span>{d._count?.memberships ?? 0} Members</span>
                  </div>
                  <KanbanCardFooter />
                </div>
              )}
            />
          )}

          {view === "activity" && (
            <ActivityView
              data={filteredDepts}
              getActivities={(d) => [
                {
                  id: `${d.id}-c`,
                  type: "todo",
                  dueDate: d.createdAt ?? "",
                  status: "planned",
                },
              ]}
              renderTitle={(d) => (
                <div className="flex items-center gap-3">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <span className="text-[14px] text-slate-800 dark:text-white">
                    {d.name}
                  </span>
                </div>
              )}
            />
          )}

          {view === "calendar" && (
            <CalendarView
              events={filteredDepts.map((d) => ({
                id: d.id,
                title: d.name,
                start: d.createdAt ? new Date(d.createdAt) : new Date(),
              }))}
              onEventClick={(e) => setCurrentId(e.id)}
            />
          )}
        </div>
      </div>

      {/* Create / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full animate-in zoom-in-95 duration-200">
            <DepartmentForm
              users={users}
              usersLoading={usersLoading}
              title={formTitle}
              submitButtonText={formSubmitLabel}
              loading={formSaving}
              isEditMode={formMode === "edit"}
              departmentId={
                formMode === "edit" && editTarget ? editTarget.id : undefined
              }
              defaultValues={
                formMode === "edit" && editTarget
                  ? { name: editTarget.name, members: [], role: "viewer" }
                  : undefined
              }
              onCancel={() => setShowForm(false)}
              onSave={handleSave}
            />
          </div>
        </div>
      )}
    </div>
  );
}
