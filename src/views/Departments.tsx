import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Folder,
  Users,
  ChevronLeft,
  Building2,
  Clock
} from "lucide-react";

import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView } from "../components/Common/ActivityView";
import { CalendarView } from "../components/Common/CalendarView";

import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { DepartmentForm, DepartmentFormInput } from "../components/Departments/DepartmentForm";
import { User } from "../types";

type Department = {
  id: string;
  name: string;
  parentId?: string;
  parentName?: string;
  _count?: { members: number; children: number };
  createdAt?: string;
};

export default function Departments() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

   const [view, setView] = useState<ViewMode>("list");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [currentDeptName, setCurrentDeptName] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchChips, setSearchChips] = useState<string[]>([]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await authFetch("/api/users");
        if (res.ok) {
          const data = await res.json();
          setUsers(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to fetch users", err);
      }
    };
    fetchUsers();
  }, []);

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const url = currentId
        ? `/api/departments/${currentId}/children`
        : `/api/departments/accessible`;

      const res = await authFetch(url);
      const data = res.ok ? await res.json() : [];

      // Enhance data with counts if needed (mocked here or fetched per item)
      setDepartments(Array.isArray(data) ? data : []);

      if (currentId) {
        const dRes = await authFetch(`/api/departments/${currentId}`);
        const dJson = dRes.ok ? await dRes.json() : null;
        setCurrentDeptName(dJson?.name || null);
      } else {
        setCurrentDeptName(null);
      }
    } catch {
      toast.error("Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, [currentId]);

  const filteredDepts = useMemo(() => {
    if (searchChips.length === 0) return departments;
    return departments.filter(d =>
      searchChips.every(chip => d.name.toLowerCase().includes(chip.toLowerCase()))
    );
  }, [departments, searchChips]);

  // --- View Mappings ---

  const listColumns: Column<Department>[] = [
    {
      header: "Name",
      key: "name",
      render: (d) => (
        <div className="flex items-center gap-3">
          <Folder className="h-4 w-4 text-teal-500" />
          <span className="font-bold text-slate-800 dark:text-white">{d.name}</span>
        </div>
      )
    },
    {
      header: "Parent",
      key: "parentName",
      render: (d) => d.parentName || <span className="text-slate-300 italic">Top-level</span>
    },
    {
      header: "Members",
      key: "memberCount",
      render: (d) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Users className="h-3.5 w-3.5" />
          <span>{d._count?.members || 0}</span>
        </div>
      )
    },
    {
      header: "Sub-Depts",
      key: "childCount",
      render: (d) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Building2 className="h-3.5 w-3.5" />
          <span>{d._count?.children || 0}</span>
        </div>
      )
    }
  ];

  const kanbanColumns = useMemo(() => {
    return [
      { id: "active", title: "Active Departments", items: filteredDepts }
    ];
  }, [filteredDepts]);

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title={currentDeptName || "Departments"}
        breadcrumbs={currentId ? [{ label: "Departments", href: "#" }, { label: currentDeptName || "" }] : [{ label: "Organization" }, { label: "Departments" }]}
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder="Search departments..."
      />

      <div className="p-2 overflow-hidden flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {currentId && (
              <button
                onClick={() => setCurrentId(null)}
                className="flex items-center gap-2 px-3 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[13px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 shadow-sm"
              >
                <ChevronLeft className="h-4 w-4" />
                BACK
              </button>
            )}
            <div className="flex bg-[#F0EEE6] dark:bg-slate-700 p-0.5 rounded-[4px]">
              <button className="px-3 py-1 bg-[var(--theme-surface)] dark:bg-slate-600 rounded-[3px] text-[11px] font-bold uppercase tracking-tight text-[var(--color-primary)] shadow-sm">Hierarchical</button>
              <button className="px-3 py-1 text-[11px] font-bold uppercase tracking-tight text-slate-500">Flat List</button>
            </div>
          </div>

          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-black hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[3px]" />
            {currentId ? "ADD CHILD" : "NEW DEPARTMENT"}
          </button>
        </div>

        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {view === "list" && (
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
                <div onClick={() => setCurrentId(d.id)} className="cursor-pointer">
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2 rounded-[4px] bg-teal-50 dark:bg-teal-900/30">
                      <Folder className="h-5 w-5 text-teal-600" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 bg-[#FAF9F5] dark:bg-slate-700 px-1.5 py-0.5 rounded-full uppercase">
                      {d._count?.children || 0} SUB
                    </span>
                  </div>
                  <h4 className="text-[15px] font-bold text-slate-800 dark:text-white leading-tight mb-1">{d.name}</h4>
                  <div className="flex items-center gap-2 text-[12px] text-slate-400 font-medium">
                    <Users className="h-3.5 w-3.5" />
                    <span>{d._count?.members || 0} Members</span>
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
                { id: `${d.id}-c`, type: "todo", dueDate: d.createdAt || "", status: "planned" }
              ]}
              renderTitle={(d) => (
                <div className="flex items-center gap-3">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <span className="text-[14px] text-slate-800 dark:text-white">{d.name}</span>
                </div>
              )}
            />
          )}

          {view === "calendar" && (
            <CalendarView
              events={filteredDepts.map(d => ({
                id: d.id,
                title: d.name,
                start: d.createdAt ? new Date(d.createdAt) : new Date()
              }))}
              onEventClick={(e) => setCurrentId(e.id)}
            />
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full animate-in zoom-in-95 duration-200">
            <DepartmentForm
              users={users}
              title={currentId ? "Create Child Department" : "Create Department"}
              submitButtonText={currentId ? "Create Child" : "Create"}
              onCancel={() => setShowForm(false)}
              onSave={async (values: DepartmentFormInput) => {
                try {
                  const url = currentId
                    ? `/api/departments/${currentId}/children`
                    : `/api/departments`;

                  const initialMembers = (values.members || []).map((userId) => ({
                    userId,
                    role: values.role || "viewer",
                  }));

                  const res = await authFetch(url, {
                    method: "POST",
                    body: JSON.stringify({
                      name: values.name.trim(),
                      initialMembers,
                    }),
                  });

                  if (!res.ok) throw new Error();

                  toast.success("Department created!");
                  fetchDepartments();
                  setShowForm(false);
                } catch {
                  toast.error("Failed to create department");
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
