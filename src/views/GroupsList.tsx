import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { 
  Users, 
  UserPlus, 
  Shield, 
  Settings, 
  ChevronRight,
  Plus,
  ArrowRight
} from "lucide-react";

import { ControlPanel, ViewMode } from "../components/Common/ControlPanel";
import { ListView, StatusPill, Column } from "../components/Common/ListView";
import { KanbanView, KanbanCardFooter } from "../components/Common/KanbanView";
import { ActivityView } from "../components/Common/ActivityView";
import { CalendarView } from "../components/Common/CalendarView";

import { api } from "../services/api";
import { Group, User } from "../types";
import AppLoader from "../components/Common/Loader";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";

export default function GroupsList() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [view, setView] = useState<ViewMode>("list");
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchChips, setSearchChips] = useState<string[]>([]);

  const fetchGroups = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/groups");
      setGroups(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const filteredGroups = useMemo(() => {
    if (searchChips.length === 0) return groups;
    return groups.filter(g => 
      searchChips.every(chip => 
        g.name.toLowerCase().includes(chip.toLowerCase()) || 
        (g.description || "").toLowerCase().includes(chip.toLowerCase())
      )
    );
  }, [groups, searchChips]);

  // --- View Mappings ---

  const listColumns: Column<Group>[] = [
    { 
      header: "Group Name", 
      key: "name",
      render: (g) => (
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-[4px]">
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-slate-800 dark:text-white">{g.name}</span>
            <span className="text-[11px] text-slate-400 font-medium truncate max-w-[200px]">{g.description}</span>
          </div>
        </div>
      )
    },
    { 
      header: "Type", 
      key: "type",
      render: (g) => <StatusPill label={g.type || "General"} type={g.type === "admin" ? "warning" : "neutral"} />
    },
    { 
      header: "Members", 
      key: "members",
      render: (g) => (
        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            {g.users?.slice(0, 4).map((u: User) => (
              <UserAvatar 
                key={u.id} 
                name={u.name} 
                avatar={u.avatar ? getAvatarUrl(u.avatar) : undefined} 
                size="xs" 
                className="ring-2 ring-white dark:ring-slate-800"
              />
            ))}
            {(g.users?.length || 0) > 4 && (
              <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 border border-white dark:border-slate-800 flex items-center justify-center text-[9px] font-bold text-slate-500">
                +{(g.users?.length || 0) - 4}
              </div>
            )}
          </div>
          <span className="text-[12px] font-medium text-slate-400">{(g.users?.length || 0)} members</span>
        </div>
      )
    },
    {
      header: "Access Level",
      key: "access",
      render: (g) => (
        <div className="flex items-center gap-1.5 text-slate-500">
          <Shield className="h-3.5 w-3.5" />
          <span className="text-[12px] font-medium">{g.type === "admin" ? "Restricted" : "Open"}</span>
        </div>
      )
    }
  ];

  const kanbanColumns = useMemo(() => {
    return [
      { id: "active", title: "Active Groups", items: filteredGroups }
    ];
  }, [filteredGroups]);

  if (loading) return <AppLoader />;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel 
        title="Access Groups"
        breadcrumbs={[{ label: "Organization" }, { label: "Groups" }]}
        activeView={view}
        onViewChange={setView}
        onSearch={setSearchChips}
        placeholder="Search groups..."
      />

      <div className="p-6 overflow-hidden flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
             <div className="flex bg-slate-100 dark:bg-slate-700 p-0.5 rounded-[4px]">
               <button 
                 onClick={() => navigate("/users")}
                 className="px-3 py-1 text-[11px] font-bold uppercase tracking-tight text-slate-500 hover:text-slate-800 transition-colors"
               >
                 Users
                </button>
               <button className="px-3 py-1 bg-white dark:bg-slate-600 rounded-[3px] text-[11px] font-bold uppercase tracking-tight text-[var(--color-primary)] shadow-sm">Groups</button>
             </div>
             <div className="h-4 w-[1px] bg-slate-300 dark:bg-slate-600 mx-1" />
             <span className="text-[12px] font-bold text-slate-400 uppercase tracking-tighter">{filteredGroups.length} GROUPS FOUND</span>
          </div>
          
          <button 
            onClick={() => navigate("/groups/create")}
            className="flex items-center gap-2 px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-black hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[3px]" />
            NEW GROUP
          </button>
        </div>

        <div className="flex-1 min-h-0 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {view === "list" && (
            <ListView 
              data={filteredGroups} 
              columns={listColumns} 
              onRowClick={(g) => navigate(`/groups/${g.id}/edit`)} 
            />
          )}

          {view === "kanban" && (
            <KanbanView 
              columns={kanbanColumns} 
              renderCard={(g) => (
                <div onClick={() => navigate(`/groups/${g.id}/edit`)} className="cursor-pointer">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2.5 rounded-[6px] bg-blue-50 dark:bg-blue-900/30">
                      <Users className="h-5 w-5 text-blue-600" />
                    </div>
                    <button className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors text-slate-400">
                      <Settings className="h-4 w-4" />
                    </button>
                  </div>
                  <h4 className="text-[15px] font-bold text-slate-800 dark:text-white leading-tight mb-1">{g.name}</h4>
                  <p className="text-[12px] text-slate-400 font-medium line-clamp-2 mb-4 h-8">{g.description || "No description provided."}</p>
                  
                  <div className="flex items-center justify-between pt-3 border-t border-slate-50 dark:border-slate-700/50">
                    <div className="flex -space-x-1.5">
                      {g.users?.slice(0, 3).map((u: User) => (
                        <UserAvatar 
                          key={u.id} 
                          name={u.name} 
                          avatar={u.avatar ? getAvatarUrl(u.avatar) : undefined} 
                          size="xs" 
                          className="ring-2 ring-white dark:ring-slate-800"
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-black text-slate-300 group-hover:text-[var(--color-primary)] transition-colors">
                      VIEW DETAILS
                      <ArrowRight className="h-3 w-3" />
                    </div>
                  </div>
                  <KanbanCardFooter />
                </div>
              )}
            />
          )}

          {view === "activity" && (
            <ActivityView 
              data={filteredGroups}
              getActivities={(g) => [
                { id: `${g.id}-a`, type: "call", dueDate: "Tomorrow", status: "planned" }
              ]}
              renderTitle={(g) => (
                <div className="flex items-center gap-3">
                   <div className="h-8 w-8 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                    <Shield className="h-4 w-4 text-blue-500" />
                  </div>
                  <span className="text-[14px] text-slate-800 dark:text-white font-medium">{g.name}</span>
                </div>
              )}
            />
          )}

          {view === "calendar" && (
            <CalendarView 
              events={filteredGroups.map(g => ({
                id: g.id,
                title: g.name,
                start: new Date()
              }))} 
              onEventClick={(e) => navigate(`/groups/${e.id}/edit`)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
