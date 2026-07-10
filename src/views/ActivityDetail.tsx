import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  ArrowLeft,
  Calendar,
  CheckSquare,
  User,
  FileText,
  Building2,
  Clock,
  Download,
  MessageSquare,
  Trash2,
  AlertTriangle,
  Info,
} from "lucide-react";
import { format } from "date-fns";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import PageLoader from "../components/Common/PageLoader";
import {
  formatActivityMessage,
  getActionBadge,
  getActivityIconHint,
} from "../utils/formatActivity";

const ICON_MAP = {
  calendar: Calendar,
  "check-square": CheckSquare,
  user: User,
  "file-text": FileText,
  building: Building2,
  clock: Clock,
  download: Download,
  message: MessageSquare,
};

export default function ActivityDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [log, setLog] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  useEffect(() => {
    if (!id) return;
    const fetch_ = async () => {
      setLoading(true);
      try {
        const res = await authFetch(`/api/audit-logs/${id}`);
        if (res.ok) {
          setLog(await res.json());
        } else if (res.status === 404) {
          toast.error("Activity not found");
          navigate("/activities");
        } else {
          toast.error("Failed to load activity");
        }
      } catch {
        toast.error("Failed to load activity");
      } finally {
        setLoading(false);
      }
    };
    fetch_();
  }, [id]);

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/audit-logs/${id}`, {
        method: "DELETE",
      });
      if (res.ok || res.status === 204) {
        toast.success("Activity entry deleted");
        navigate("/activities");
      } else {
        const body = await res.json().catch(() => ({}));
        toast.error(body.message || "Failed to delete activity");
      }
    } catch {
      toast.error("Failed to delete activity");
    } finally {
      setDeleting(false);
      setShowConfirm(false);
    }
  };

  const canDelete = isSuperAdmin || log?.userId === (user as any)?.id;

  if (loading) return <PageLoader />;
  if (!log) return null;

  const iconHint = getActivityIconHint(log.action, log.entityType);
  const ActivityIcon = ICON_MAP[iconHint] ?? Clock;
  const badge = getActionBadge(log.action);
  const message = formatActivityMessage(
    log.action,
    log.entityType,
    log.entityName,
    log.details,
  );

  // Try to parse details for display
  let parsedDetails: Record<string, any> = {};
  try {
    parsedDetails = JSON.parse(log.details || "{}");
  } catch {
    // ignore
  }

  const timestamp = log.createdAt || log.timestamp;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      {/* Breadcrumb bar */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-[var(--theme-surface)] flex items-center gap-3">
        <button
          onClick={() => navigate("/activities")}
          className="flex items-center gap-1.5 text-[12px] font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
          aria-label="Back to activities"
        >
          <ArrowLeft className="h-4 w-4" />
          All Activities
        </button>
        <span className="text-slate-300 dark:text-slate-600">/</span>
        <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200">
          Activity Detail
        </span>
      </div>

      <div className="p-6 max-w-2xl mx-auto w-full space-y-5">
        {/* Card */}
        <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[8px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
          {/* Card header */}
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex items-start gap-3">
            <div className="p-2 rounded-[6px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 mt-0.5">
              <ActivityIcon className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                {log.userName || "System"}
              </p>
              <p className="text-[13px] text-slate-600 dark:text-slate-300 mt-0.5">
                {message}
              </p>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${badge.className} whitespace-nowrap`}
            >
              {badge.label}
            </span>
          </div>

          {/* Metadata grid */}
          <div className="px-5 py-4 grid grid-cols-2 gap-4 text-[13px]">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Entity Type
              </p>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                {log.entityType}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Entity
              </p>
              <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                {log.entityName || log.entityId}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Performed By
              </p>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                {log.userName || "System"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Timestamp
              </p>
              <p className="font-medium text-slate-700 dark:text-slate-200">
                {timestamp
                  ? format(new Date(timestamp), "MMM d, yyyy — HH:mm:ss")
                  : "—"}
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Action Code
              </p>
              <code className="text-[12px] font-mono bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-300">
                {log.action}
              </code>
            </div>
          </div>

          {/* Extra details */}
          {Object.keys(parsedDetails).length > 0 && (
            <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-1.5 mb-3">
                <Info className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Additional Details
                </p>
              </div>
              <div className="space-y-1.5">
                {Object.entries(parsedDetails).map(([key, val]) => (
                  <div key={key} className="flex items-start gap-2 text-[13px]">
                    <span className="text-slate-400 font-medium min-w-[130px] capitalize">
                      {key.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}:
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium break-all">
                      {typeof val === "object"
                        ? JSON.stringify(val)
                        : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Delete action */}
        {canDelete && (
          <div className="flex justify-end">
            <button
              onClick={() => setShowConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 text-[13px] font-bold text-rose-600 border border-rose-200 dark:border-rose-800 rounded-[6px] hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Delete this entry
            </button>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <div className="bg-white dark:bg-slate-800 rounded-[10px] border border-slate-200 dark:border-slate-700 shadow-xl p-6 max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-rose-50 dark:bg-rose-900/30 rounded-full">
                <AlertTriangle className="h-5 w-5 text-rose-500" />
              </div>
              <h2
                id="delete-dialog-title"
                className="text-[15px] font-bold text-slate-800 dark:text-white"
              >
                Delete activity entry?
              </h2>
            </div>
            <p className="text-[13px] text-slate-600 dark:text-slate-300 mb-6 leading-relaxed">
              This will permanently remove the activity record. This action
              cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={deleting}
                className="px-4 py-2 text-[13px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 rounded-[6px] hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 text-[13px] font-bold text-white bg-rose-500 hover:bg-rose-600 disabled:opacity-60 rounded-[6px] transition-colors flex items-center gap-2"
              >
                {deleting ? (
                  <>
                    <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Deleting…
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Yes, delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
