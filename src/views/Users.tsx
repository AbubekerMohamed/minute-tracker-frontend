import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import axios from "axios";
import {
  UserPlus,
  Shield,
  Mail,
  X,
  Key,
  Edit,
  Trash2,
  Users as UsersIcon,
  CheckCircle2,
  Clock
} from "lucide-react";

import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, StatusPill, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView } from "../components/Common/ActivityView";
import { CalendarView } from "../components/Common/CalendarView";

import { User, Group } from "../types";
import { api } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import PageLoader from "../components/Common/PageLoader";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";

export const Users: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [view, setView] = useState<ViewMode>("list");
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [statusModalUser, setStatusModalUser] = useState<User | null>(null);
  const [searchChips, setSearchChips] = useState<string[]>([]);

  const isSuperAdmin = Boolean((currentUser as any)?.isSuperAdmin);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [uRes, gRes] = await Promise.all([
        api.get("/api/users"),
        api.get("/api/groups")
      ]);
      setUsers(Array.isArray(uRes.data) ? uRes.data : []);
      setGroups(Array.isArray(gRes.data) ? gRes.data : []);
    } catch {
      toast.error("Failed to load users and groups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredUsers = useMemo(() => {
    if (searchChips.length === 0) return users;
    return users.filter(u =>
      searchChips.every(chip =>
        u.name?.toLowerCase().includes(chip.toLowerCase()) ||
        u.email?.toLowerCase().includes(chip.toLowerCase())
      )
    );
  }, [users, searchChips]);

  // --- View Mappings ---

  const listColumns: Column<User>[] = [
    {
      header: "User",
      key: "name",
      render: (u) => (
        <div className="flex items-center gap-3">
          <UserAvatar
            name={u.name}
            avatar={u.avatar ? getAvatarUrl(u.avatar) : undefined}
            size="sm"
            verified={u.verified}
            isSuperAdmin={u.isSuperAdmin}
          />
          <div className="flex flex-col">
            <span className="font-bold text-slate-800 dark:text-white">{u.name}</span>
            <span className="text-[11px] text-slate-400 font-medium">{u.email}</span>
          </div>
        </div>
      )
    },
    {
      header: "Status",
      key: "verified",
      render: (u) => <StatusPill label={u.verified ? "Verified" : "Unverified"} type={u.verified ? "success" : "neutral"} />
    },
    {
      header: "Groups",
      key: "groups",
      render: (u) => (
        <div className="flex flex-wrap gap-1">
          {groups.filter(g => g.users?.some(gu => (gu as any).id === u.id)).map(g => (
            <span key={g.id} className="text-[10px] font-bold bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-[3px] border border-blue-100">
              {g.name}
            </span>
          ))}
        </div>
      )
    },
    {
      header: "Actions",
      key: "actions",
      render: (u) => (
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={(e) => { e.stopPropagation(); setStatusModalUser(u); }}
            className="p-1.5 hover:bg-[#FAF9F5] dark:hover:bg-slate-700 rounded text-slate-400 hover:text-[var(--color-primary)]"
          >
            <Key className="h-3.5 w-3.5" />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); navigate(`/users/${u.id}/edit`); }}
            className="p-1.5 hover:bg-[#FAF9F5] dark:hover:bg-slate-700 rounded text-slate-400 hover:text-[var(--color-primary)]"
          >
            <Edit className="h-3.5 w-3.5" />
          </button>
        </div>
      )
    }
  ];

  const kanbanColumns = useMemo(() => {
    return [
      { id: "verified", title: "Verified Team", items: filteredUsers.filter(u => u.verified) },
      { id: "unverified", title: "Pending Verification", items: filteredUsers.filter(u => !u.verified) }
    ];
  }, [filteredUsers]);

  // Multi-selection state for list view
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const handleSelect = (id: string) => {
    setSelectedUserIds(prev =>
      prev.includes(id) ? prev.filter(mid => mid !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map(u => u.id));
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedUserIds.length} users?`)) return;
    setLoading(true);
    try {
      await Promise.all(selectedUserIds.map(id => api.delete(`/api/users/${id}`)));
      setUsers(prev => prev.filter(u => !selectedUserIds.includes(u.id)));
      setSelectedUserIds([]);
      toast.success("Users deleted successfully");
    } catch {
      toast.error("Failed to delete some users");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkExport = () => {
    const selected = filteredUsers.filter(u => selectedUserIds.includes(u.id));
    const csv = [
      ["Name", "Email", "Status"],
      ...selected.map(u => [u.name, u.email, u.verified ? "Verified" : "Unverified"])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `users_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    toast.success("Export generated");
  };

  if (loading) return <PageLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Team Management"
        breadcrumbs={[{ label: "Organization" }, { label: "Users" }]}
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder="Search users..."
      />

      <div className="p-2 overflow-hidden flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex bg-[#F0EEE6] dark:bg-slate-700 p-0.5 rounded-[4px]">
              <button className="px-3 py-1 bg-[var(--theme-surface)] dark:bg-slate-600 rounded-[3px] text-[11px] font-bold uppercase tracking-tight text-[var(--color-primary)] shadow-sm">Users</button>
              <button
                onClick={() => navigate("/groups")}
                className="px-3 py-1 text-[11px] font-bold uppercase tracking-tight text-slate-500 hover:text-slate-800 transition-colors"
              >
                Groups
              </button>
            </div>
            <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-600 mx-1" />

            {selectedUserIds.length > 0 && view === "list" ? (
              <div className="flex items-center gap-2 animate-in fade-in zoom-in duration-200">
                <span className="text-[12px] font-bold text-slate-500 mr-2">{selectedUserIds.length} selected</span>
                <button
                  onClick={handleBulkExport}
                  className="px-3 py-1.5 bg-[#F0EEE6] dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[4px] text-[12px] font-bold hover:bg-[#E8E6DD] transition-colors"
                >
                  Export
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-[4px] text-[12px] font-bold hover:bg-rose-100 transition-colors"
                >
                  Delete
                </button>
              </div>
            ) : (
              <span className="text-[12px] font-bold text-slate-400">{filteredUsers.length} Users active</span>
            )}
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-black hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all"
          >
            <UserPlus className="h-4 w-4 stroke-[3px]" />
            INVITE USER
          </button>
        </div>

        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {view === "list" && (
            <ListView
              data={filteredUsers}
              columns={listColumns}
              onRowClick={(u) => navigate(`/users/${u.id}`)}
              selectedIds={selectedUserIds}
              onSelect={handleSelect}
              onSelectAll={handleSelectAll}
            />
          )}

          {view === "kanban" && (
            <KanbanView
              columns={kanbanColumns}
              renderCard={(u) => (
                <div onClick={() => navigate(`/users/${u.id}`)} className="cursor-pointer">
                  <div className="flex items-start gap-3 mb-3">
                    <UserAvatar
                      name={u.name}
                      avatar={u.avatar ? getAvatarUrl(u.avatar) : undefined}
                      size="md"
                      verified={u.verified}
                      isSuperAdmin={u.isSuperAdmin}
                    />
                    <div className="flex flex-col flex-1 min-w-0">
                      <h4 className="text-[14px] font-bold text-slate-800 dark:text-white truncate">{u.name}</h4>
                      <p className="text-[11px] text-slate-400 font-medium truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <StatusPill label={u.verified ? "Verified" : "Pending"} type={u.verified ? "success" : "neutral"} />
                    <div className="flex -space-x-2">
                      {groups.filter(g => g.users?.some(gu => (gu as any).id === u.id)).slice(0, 3).map(g => (
                        <div key={g.id} className="w-5 h-5 rounded-full bg-blue-100 border border-white flex items-center justify-center text-[8px] font-bold text-blue-600" title={g.name}>
                          {g.name.charAt(0)}
                        </div>
                      ))}
                    </div>
                  </div>
                  <KanbanCardFooter />
                </div>
              )}
            />
          )}

          {view === "activity" && (
            <ActivityView
              data={filteredUsers}
              getActivities={(u) => [
                { id: `${u.id}-l`, type: "todo", dueDate: "Today", status: u.verified ? "completed" : "planned" }
              ]}
              renderTitle={(u) => (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-[#FAF9F5] dark:bg-slate-700 flex items-center justify-center">
                    <UsersIcon className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[14px] font-bold text-slate-800 dark:text-white leading-none">{u.name}</span>
                    <span className="text-[11px] text-slate-400">{u.email}</span>
                  </div>
                </div>
              )}
            />
          )}

          {view === "calendar" && (
            <CalendarView
              events={filteredUsers.map(u => ({
                id: u.id,
                title: u.name,
                start: new Date() // Use joined date if available
              }))}
            />
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] shadow-2xl p-8 w-full max-w-md animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">INVITE TEAM MEMBER</h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-[#FAF9F5] rounded-full transition-colors">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>

            <form className="space-y-5">
              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">Full Name</label>
                <input
                  type="text"
                  className="w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700 p-2 focus:border-[var(--color-primary)] outline-none transition-all text-slate-900 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">Email Address</label>
                <input
                  type="email"
                  className="w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700 p-2 focus:border-[var(--color-primary)] outline-none transition-all text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-4">
                <button className="w-full bg-[var(--color-primary)] text-white py-3 rounded-[4px] font-black text-[14px] shadow-lg shadow-[var(--color-primary)]/20 active:scale-95 transition-all">
                  SEND INVITATION
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {statusModalUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] shadow-2xl p-6 w-full max-w-sm animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Change User Status</h3>
              <button onClick={() => setStatusModalUser(null)} className="p-1 hover:bg-[#FAF9F5] rounded-full transition-colors">
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Change status for <span className="font-bold text-slate-900 dark:text-white">{statusModalUser.name}</span>
            </p>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  try {
                    await api.put(`/api/users/${statusModalUser.id}`, { verified: true });
                    toast.success("User verified successfully");
                    fetchData();
                    setStatusModalUser(null);
                  } catch {
                    toast.error("Failed to update user status");
                  }
                }}
                className="flex-1 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-[4px] text-[13px] font-bold hover:bg-emerald-100 transition-colors"
              >
                Verify
              </button>
              <button
                onClick={async () => {
                  try {
                    await api.put(`/api/users/${statusModalUser.id}`, { verified: false });
                    toast.success("User unverified successfully");
                    fetchData();
                    setStatusModalUser(null);
                  } catch {
                    toast.error("Failed to update user status");
                  }
                }}
                className="flex-1 px-4 py-2 bg-amber-50 text-amber-600 rounded-[4px] text-[13px] font-bold hover:bg-amber-100 transition-colors"
              >
                Unverify
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
