import React, { useEffect, useState } from "react";
import { X, BookTemplate, Plus, Trash2, ChevronRight, Building2 } from "lucide-react";
import { authFetch } from "../../services/api";
import { toast } from "react-hot-toast";
import { useAuth } from "../../hooks/useAuth";
import { Select as AntSelect } from "antd";

export interface MeetingTemplate {
  id: string;
  name: string;
  description?: string;
  agendas: {
    title: string;
    comments?: string;
    discussion?: string;
    responses?: string;
    resolution?: string;
  }[];
  isPublic: boolean;
  createdBy: { id: string; name: string };
  createdAt: string;
}

interface MeetingTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called when user applies a template — receives the agenda array */
  onApply: (agendas: MeetingTemplate["agendas"]) => void;
}

export const MeetingTemplateModal: React.FC<MeetingTemplateModalProps> = ({
  isOpen,
  onClose,
  onApply,
}) => {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<MeetingTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"browse" | "save">("browse");
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newAgendas, setNewAgendas] = useState<string[]>([""]);
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | undefined>();

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    Promise.all([
      authFetch("/api/meeting-templates"),
      authFetch("/api/departments"),
    ])
      .then(async ([tmplRes, deptRes]) => {
        const templatesData = tmplRes.ok ? await tmplRes.json() : [];
        const departmentsData = deptRes.ok ? await deptRes.json() : [];
        setTemplates(Array.isArray(templatesData) ? templatesData : []);
        setDepartments(Array.isArray(departmentsData) ? departmentsData : []);
      })
      .catch(() => {
        setTemplates([]);
        setDepartments([]);
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this template?")) return;
    const res = await authFetch(`/api/meeting-templates/${id}`, {
      method: "DELETE",
    });
    if (res.ok || res.status === 204) {
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      toast.success("Template deleted");
    } else {
      toast.error("Failed to delete template");
    }
  };

  const handleSave = async () => {
    if (!newName.trim()) {
      toast.error("Template name is required");
      return;
    }
    const validAgendas = newAgendas
      .filter((a) => a.trim())
      .map((title) => ({ title }));
    if (validAgendas.length === 0) {
      toast.error("Add at least one agenda item");
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch("/api/meeting-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc,
          agendas: validAgendas,
          isPublic,
          departmentId: selectedDepartmentId,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setTemplates((prev) => [created, ...prev]);
        toast.success("Template saved");
        setTab("browse");
        setNewName("");
        setNewDesc("");
        setNewAgendas([""]);
        setIsPublic(false);
        setSelectedDepartmentId(undefined);
      } else {
        toast.error("Failed to save template");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[8px] shadow-2xl w-full max-w-xl mx-4 flex flex-col max-h-[85vh] border border-slate-200 dark:border-slate-700">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <BookTemplate className="h-5 w-5 text-[var(--color-primary)]" />
            <h2 className="text-[15px] font-bold text-slate-800 dark:text-white">
              Meeting Templates
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
          >
            <X className="h-4 w-4 text-slate-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-700 px-5">
          {(["browse", "save"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2.5 text-[12px] font-bold capitalize transition-colors border-b-2 -mb-px ${
                tab === t
                  ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              {t === "browse" ? "Browse Templates" : "Save New Template"}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {tab === "browse" ? (
            <div className="p-4 space-y-2">
              {loading ? (
                <p className="text-center text-[12px] text-slate-400 py-8">
                  Loading templates...
                </p>
              ) : templates.length === 0 ? (
                <div className="text-center py-10">
                  <BookTemplate className="h-10 w-10 text-slate-200 mx-auto mb-3" />
                  <p className="text-[13px] text-slate-400">
                    No templates yet.
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1">
                    Switch to "Save New Template" to create one.
                  </p>
                </div>
              ) : (
                templates.map((tmpl) => (
                  <div
                    key={tmpl.id}
                    className="flex items-start justify-between p-3 rounded-[6px] border border-slate-100 dark:border-slate-700 hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5 transition-all group"
                  >
                    <div className="flex-1 min-w-0 mr-3">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[13px] font-bold text-slate-700 dark:text-slate-200">
                          {tmpl.name}
                        </span>
                        {tmpl.isPublic && (
                          <span className="text-[9px] font-bold bg-teal-50 text-teal-600 border border-teal-200 px-1.5 py-0.5 rounded uppercase">
                            Public
                          </span>
                        )}
                      </div>
                      {tmpl.description && (
                        <p className="text-[11px] text-slate-400 mb-1">
                          {tmpl.description}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-300 dark:text-slate-500">
                        {tmpl.agendas.length} agenda item
                        {tmpl.agendas.length !== 1 ? "s" : ""} · by{" "}
                        {tmpl.createdBy.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {(tmpl.createdBy.id === user?.id ||
                        (user as any)?.isSuperAdmin) && (
                        <button
                          onClick={() => handleDelete(tmpl.id)}
                          className="p-1.5 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all rounded"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          onApply(tmpl.agendas);
                          onClose();
                          toast.success(`Applied "${tmpl.name}"`);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] text-[11px] font-bold hover:opacity-90 transition-opacity"
                      >
                        Use <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="p-5 space-y-4">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Template Name *
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Weekly Team Standup"
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-[4px] px-3 py-2 text-[13px] bg-white dark:bg-slate-900 outline-none focus:border-[var(--color-primary)] transition-colors"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  Description
                </label>
                <input
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional description..."
                  className="w-full border border-slate-200 dark:border-slate-600 rounded-[4px] px-3 py-2 text-[13px] bg-white dark:bg-slate-900 outline-none focus:border-[var(--color-primary)] transition-colors"
                />
              </div>
              {departments.length > 0 && (
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1.5">
                    <Building2 className="h-3 w-3" />
                    Department
                  </label>
                  <AntSelect
                    value={selectedDepartmentId}
                    onChange={setSelectedDepartmentId}
                    placeholder="Select department (optional)"
                    className="w-full"
                    allowClear
                    options={departments.map(d => ({ value: d.id, label: d.name }))}
                  />
                </div>
              )}
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Agenda Items *
                </label>
                <div className="space-y-2">
                  {newAgendas.map((ag, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        value={ag}
                        onChange={(e) => {
                          const copy = [...newAgendas];
                          copy[i] = e.target.value;
                          setNewAgendas(copy);
                        }}
                        placeholder={`Agenda item ${i + 1}`}
                        className="flex-1 border border-slate-200 dark:border-slate-600 rounded-[4px] px-3 py-1.5 text-[12px] bg-white dark:bg-slate-900 outline-none focus:border-[var(--color-primary)] transition-colors"
                      />
                      {newAgendas.length > 1 && (
                        <button
                          onClick={() =>
                            setNewAgendas((prev) =>
                              prev.filter((_, j) => j !== i),
                            )
                          }
                          className="p-1.5 text-slate-300 hover:text-rose-500 rounded transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => setNewAgendas((prev) => [...prev, ""])}
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--color-primary)] hover:opacity-80 transition-opacity"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add item
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded accent-[var(--color-primary)]"
                />
                <span className="text-[12px] text-slate-600 dark:text-slate-300 font-medium">
                  Make public (visible to all department members)
                </span>
              </label>
            </div>
          )}
        </div>

        {/* Footer */}
        {tab === "save" && (
          <div className="border-t border-slate-100 dark:border-slate-700 px-5 py-3 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-[12px] font-bold text-slate-500 hover:bg-slate-100 rounded-[4px] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 text-[12px] font-bold bg-[var(--color-primary)] text-white rounded-[4px] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {saving ? "Saving..." : "Save Template"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
