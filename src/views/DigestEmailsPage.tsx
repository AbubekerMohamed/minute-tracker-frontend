import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Plus, Pencil, Trash2, Mail } from "lucide-react";
import { DigestConfig } from "../types/digestConfig";
import DigestConfigForm from "../components/DigestEmails/DigestConfigForm";
import { ControlPanel } from "../components/Common/ControlPanel";
import { authFetch } from "../services/api";
import { useAuth } from "../hooks/useAuth";

type PageMode = "list" | "create" | "edit";

function formatFrequency(freq: string): string {
  switch (freq) {
    case "daily":
      return "Daily";
    case "weekly":
      return "Weekly";
    case "bi-weekly":
      return "Bi-weekly";
    case "monthly":
      return "Monthly";
    case "yearly":
      return "Yearly";
    default:
      return freq.charAt(0).toUpperCase() + freq.slice(1);
  }
}

function formatLastSent(lastSentAt: string | null | undefined): string {
  if (!lastSentAt) return "Never";
  try {
    return new Date(lastSentAt).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "Never";
  }
}

const DigestEmailsPage: React.FC = () => {
  const { user } = useAuth();
  const [configs, setConfigs] = useState<DigestConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [canCreate, setCanCreate] = useState(false);
  const [mode, setMode] = useState<PageMode>("list");
  const [selected, setSelected] = useState<DigestConfig | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DigestConfig | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch configs
  const fetchConfigs = async () => {
    try {
      const res = await authFetch("/api/digest-emails");
      if (res.ok) {
        const data = await res.json();
        setConfigs(Array.isArray(data) ? data : []);
      } else {
        setConfigs([]);
      }
    } catch {
      setConfigs([]);
    }
  };

  // Initial load: fetch configs + determine canCreate
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        await fetchConfigs();

        const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);
        if (isSuperAdmin) {
          if (!cancelled) setCanCreate(true);
        } else {
          // Check for owned departments (same pattern as Reports.tsx)
          try {
            const accessibleRes = await authFetch(
              "/api/departments/accessible",
            );
            const accessible = accessibleRes.ok
              ? await accessibleRes.json()
              : [];
            const ids: string[] = Array.isArray(accessible)
              ? accessible.map((d: any) => d.id).filter(Boolean)
              : [];

            const roles = await Promise.all(
              ids.map(async (id) => {
                const r = await authFetch(`/api/departments/${id}/my-role`);
                const body = r.ok ? await r.json().catch(() => null) : null;
                return { id, role: body?.role as string | undefined };
              }),
            );

            const hasOwned = roles.some((x) => x.role === "owner");
            if (!cancelled) setCanCreate(hasOwned);
          } catch {
            if (!cancelled) setCanCreate(false);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSaved = async () => {
    await fetchConfigs();
    setMode("list");
    toast.success("Digest config saved successfully");
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/digest-emails/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok || res.status === 204) {
        setConfigs((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        setDeleteTarget(null);
        toast.success(`"${deleteTarget.name}" deleted`);
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || "Delete failed");
      }
    } catch {
      toast.error("Network error while deleting");
    } finally {
      setDeleting(false);
    }
  };

  // Create / Edit modes: render the form
  if (mode === "create") {
    return (
      <DigestConfigForm
        onSaved={handleSaved}
        onCancel={() => setMode("list")}
      />
    );
  }

  if (mode === "edit" && selected) {
    return (
      <DigestConfigForm
        initialValues={selected}
        onSaved={handleSaved}
        onCancel={() => setMode("list")}
      />
    );
  }

  // List view
  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)] m-0 p-0 overflow-hidden">
      <ControlPanel
        title="Digest Emails"
        breadcrumbs={[{ label: "Settings" }, { label: "Digest Emails" }]}
        showViewToggle={false}
        rightActions={
          canCreate ? (
            <button
              onClick={() => setMode("create")}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 transition-opacity"
            >
              <Plus className="h-4 w-4" />
              New Digest
            </button>
          ) : undefined
        }
      />

      <div className="p-6 overflow-auto flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-slate-400 text-[14px]">
            Loading…
          </div>
        ) : !canCreate && configs.length === 0 ? (
          // User has no create permission and no configs
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Mail className="h-12 w-12 text-slate-300 mb-4" />
            <p className="text-[14px] text-slate-500">
              You don't have permission to manage digest email configurations.
            </p>
          </div>
        ) : configs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Mail className="h-12 w-12 text-slate-300 mb-4" />
            <p className="text-[14px] text-slate-500">No digest configs yet.</p>
            {canCreate && (
              <button
                onClick={() => setMode("create")}
                className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 transition-opacity"
              >
                <Plus className="h-4 w-4" />
                Create your first digest
              </button>
            )}
          </div>
        ) : (
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                    Name
                  </th>
                  <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                    Department
                  </th>
                  <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                    Frequency
                  </th>
                  <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                    Status
                  </th>
                  <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                    Last Sent
                  </th>
                  <th className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="text-[13px]">
                {configs.map((config) => (
                  <tr
                    key={config.id}
                    className="hover:bg-[#FAF9F5] dark:hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 font-semibold text-slate-800 dark:text-white">
                      {config.name}
                    </td>
                    <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {(config as any).department?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                      {formatFrequency(config.frequency)}
                    </td>
                    <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      {config.isActive ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                      {formatLastSent(config.lastSentAt)}
                    </td>
                    <td className="px-5 py-3 border-b border-slate-100 dark:border-slate-700">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => {
                            setSelected(config);
                            setMode("edit");
                          }}
                          title="Edit"
                          className="p-1.5 text-slate-500 hover:text-[var(--color-primary)] hover:bg-slate-100 dark:hover:bg-slate-700 rounded-[4px] transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(config)}
                          title="Delete"
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-[4px] transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-2xl p-6 w-full max-w-md mx-4">
            <h3 className="text-[16px] font-black text-slate-800 dark:text-white mb-2">
              Delete Digest Config
            </h3>
            <p className="text-[14px] text-slate-600 dark:text-slate-300 mb-6">
              Are you sure you want to delete{" "}
              <span className="font-bold text-slate-800 dark:text-white">
                '{deleteTarget.name}'
              </span>
              ? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-4 py-2 text-[13px] font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-700 rounded-[4px] transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 text-[13px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-[4px] transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DigestEmailsPage;
