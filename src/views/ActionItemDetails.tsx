import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ActionItem } from "../types";
import { User, Calendar, Edit3, Tag, Gauge, ListTodo } from "lucide-react";
import AppLoader from "../components/Common/Loader";
import { ActionItemForm } from "../components/Forms/ActionItemForm";
import { StatusPill } from "../components/Common/ListView";
import { authFetch } from "../services/api";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";

export const ActionItemDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [actionItem, setActionItem] = useState<ActionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!id) return;
    authFetch(`/api/action-items/${id}`)
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => setActionItem(data))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    // if URL has ?edit=1 or ?edit=true start in edit mode
    const e = searchParams.get("edit");
    setEditing(e === "1" || e === "true");
  }, [searchParams]);

  if (loading) return <AppLoader />;
  if (!actionItem) return <div className="p-8">Not found</div>;

  const progressRaw = Number(actionItem.progress ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  const breadcrumbs = [
    { label: "Operations" },
    { label: "Tasks", href: "/actions" },
    { label: actionItem.reference || "Task Details" }
  ];

  const leftActions = (
    <button
      onClick={() => setEditing(true)}
      className="px-4 py-1 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 shadow-sm transition-all"
    >
      Edit
    </button>
  );

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel 
        title="Tasks"
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
        leftActions={leftActions}
      />

      <div className="flex-1 p-6 overflow-y-auto">
        <div className="max-w-5xl mx-auto bg-[var(--sheet-bg)] border border-slate-200 dark:border-slate-700 rounded-[6px] shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          {editing ? (
            <div className="p-8 sm:p-12">
              <ActionItemForm
                actionItem={actionItem}
                onSave={async (payload) => {
                  try {
                    const res = await authFetch(
                      `/api/action-items/${actionItem.id}`,
                      {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                      }
                    );
                    if (res.ok) {
                      const updated = await res.json();
                      setActionItem(updated);
                      toast.success("Task updated");
                    } else {
                      toast.error("Failed to update task");
                    }
                  } catch {
                    toast.error("Failed to update task");
                  } finally {
                    setEditing(false);
                    navigate(`/actions/${actionItem.id}`);
                  }
                }}
                onCancel={() => {
                  setEditing(false);
                  navigate(`/actions/${actionItem.id}`);
                }}
              />
            </div>
          ) : (
            <div className="p-8 sm:p-12">
              <div className="flex justify-between items-start mb-8">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-black text-[var(--color-primary)] uppercase tracking-tighter">
                      {actionItem.reference || "Task"}
                    </span>
                    <StatusPill label={actionItem.status} type={actionItem.status === "completed" ? "success" : actionItem.status === "overdue" ? "danger" : "primary"} />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800 dark:text-white leading-tight">
                    {actionItem.description}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-12">
                <div className="space-y-6">
                  <div>
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">Assignees</h4>
                    <div className="flex flex-wrap gap-3">
                      {actionItem.assignees.map((a, i) => (
                        <div key={i} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-1.5 pr-3 rounded-full border border-slate-100 dark:border-slate-700">
                          <UserAvatar name={a.name} avatar={a.avatar ? getAvatarUrl(a.avatar) : undefined} size="sm" />
                          <span className="text-[13px] font-bold text-slate-700 dark:text-slate-300">{a.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">Priority & Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      <span className="px-3 py-1 rounded-[4px] text-[11px] font-black bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        {actionItem.priority}
                      </span>
                      {actionItem.tags?.map(t => (
                        <span key={t.id} className="px-3 py-1 rounded-[4px] text-[11px] font-black text-white uppercase tracking-wider" style={{backgroundColor: t.color}}>
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">Timing</h4>
                    <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800 p-4 rounded-[6px] border border-slate-100 dark:border-slate-700">
                      <div className="flex-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Deadline</p>
                        <p className="text-[14px] font-bold text-slate-800 dark:text-white">
                          {format(new Date(actionItem.deadline), "PPP")}
                        </p>
                      </div>
                      <div className="w-px h-8 bg-slate-200 dark:bg-slate-700" />
                      <div className="flex-1 pl-4 text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Status</p>
                        <p className={`text-[14px] font-bold ${actionItem.status === 'overdue' ? 'text-red-500' : 'text-[var(--color-primary)]'} capitalize`}>
                          {actionItem.status.replace('-', ' ')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-3">Progress</h4>
                    <div className="space-y-2">
                       <div className="flex justify-between items-end">
                         <span className="text-[12px] font-bold text-slate-500">{progressPercent}% Completed</span>
                       </div>
                       <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-200 dark:border-slate-700">
                         <div
                           className={`h-full transition-all duration-1000 ease-out ${
                             actionItem.status === "completed" ? "bg-emerald-500" : "bg-[var(--color-primary)]"
                           }`}
                           style={{ width: `${progressPercent}%` }}
                         ></div>
                       </div>
                    </div>
                  </div>
                </div>
              </div>

              {(actionItem.remarks || actionItem.actionTaken) && (
                <div className="space-y-8 pt-10 border-t border-slate-50 dark:border-slate-800">
                  {actionItem.remarks && (
                    <div>
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">Description / Remarks</h4>
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none text-slate-700 dark:text-slate-300"
                        dangerouslySetInnerHTML={{ __html: actionItem.remarks }}
                      />
                    </div>
                  )}

                  {actionItem.actionTaken && (
                    <div>
                      <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-4">Action Taken</h4>
                      <div
                        className="prose prose-sm dark:prose-invert max-w-none text-slate-700 dark:text-slate-300"
                        dangerouslySetInnerHTML={{ __html: actionItem.actionTaken }}
                      />
                    </div>
                  )}
                </div>
              )}
              
              <div className="mt-12 pt-8 border-t border-slate-50 dark:border-slate-800 flex flex-wrap gap-8 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                 <div>Created by: <span className="text-slate-600 dark:text-slate-300">{actionItem.createdBy?.name}</span></div>
                 <div>Created: <span className="text-slate-600 dark:text-slate-300">{format(new Date(actionItem.createdAt), "PPP")}</span></div>
                 <div>Updated: <span className="text-slate-600 dark:text-slate-300">{format(new Date(actionItem.updatedAt), "PPP")}</span></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
