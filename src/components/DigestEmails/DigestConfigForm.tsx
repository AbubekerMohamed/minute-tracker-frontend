import React, { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { DigestConfig, DigestFrequency } from "../../types/digestConfig";
import { useAuth } from "../../hooks/useAuth";
import { authFetch } from "../../services/api";
import DigestPreviewPanel from "./DigestPreviewPanel";

interface DigestConfigFormProps {
  initialValues?: Partial<DigestConfig>;
  onSaved: (config: DigestConfig) => void;
  onCancel: () => void;
}

const DigestConfigForm: React.FC<DigestConfigFormProps> = ({
  initialValues,
  onSaved,
  onCancel,
}) => {
  const { user } = useAuth();

  // ── Form state ──────────────────────────────────────────────────────────────
  const [formData, setFormData] = useState({
    name: initialValues?.name ?? "",
    departmentId: initialValues?.departmentId ?? "",
    isActive: initialValues?.isActive ?? true,
    frequency: (initialValues?.frequency ?? "weekly") as DigestFrequency,
    sendTime: initialValues?.sendTime ?? "08:00",
    startDate: initialValues?.startDate
      ? initialValues.startDate.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
    recipients: initialValues?.recipients ?? [],
    subject: initialValues?.subject ?? "",
    introText: initialValues?.introText ?? "",
    includeKpiSummary: initialValues?.includeKpiSummary ?? true,
  });

  // ── Additional state ─────────────────────────────────────────────────────────
  const [departments, setDepartments] = useState<
    { id: string; name: string }[]
  >([]);
  const [deptLoading, setDeptLoading] = useState<boolean>(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [recipientInput, setRecipientInput] = useState<string>("");
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);

  // ── Department loading ────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setDeptLoading(true);

        if ((user as any)?.isSuperAdmin) {
          // Super admins can see all departments
          const res = await authFetch("/api/departments");
          const data = res.ok ? await res.json() : [];
          if (!cancelled) {
            setDepartments(
              Array.isArray(data)
                ? data
                    .filter((d: any) => d?.id && d?.name)
                    .map((d: any) => ({ id: d.id, name: d.name }))
                : [],
            );
          }
        } else {
          // Department owners: fetch accessible departments, then filter to owned
          const accessibleRes = await authFetch("/api/departments/accessible");
          const accessible = accessibleRes.ok ? await accessibleRes.json() : [];
          const deptList: { id: string; name: string }[] = Array.isArray(
            accessible,
          )
            ? accessible
                .filter((d: any) => d?.id && d?.name)
                .map((d: any) => ({
                  id: d.id as string,
                  name: d.name as string,
                }))
            : [];

          // Check role for each department and keep only owned ones
          const roleResults = await Promise.all(
            deptList.map(async (dept) => {
              const r = await authFetch(`/api/departments/${dept.id}/my-role`);
              const body = r.ok ? await r.json().catch(() => null) : null;
              return { dept, role: body?.role as string | undefined };
            }),
          );

          if (!cancelled) {
            setDepartments(
              roleResults.filter((x) => x.role === "owner").map((x) => x.dept),
            );
          }
        }
      } catch {
        if (!cancelled) {
          setDepartments([]);
        }
      } finally {
        if (!cancelled) {
          setDeptLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // ── Validation ────────────────────────────────────────────────────────────────
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

  function validate(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Name is required";
    else if (formData.name.length > 100)
      errs.name = "Name must be 100 characters or fewer";
    if (!formData.departmentId) errs.departmentId = "Department is required";
    if (!formData.subject.trim()) errs.subject = "Subject is required";
    else if (formData.subject.length > 200)
      errs.subject = "Subject must be 200 characters or fewer";
    if (formData.recipients.length === 0)
      errs.recipients = "At least one recipient is required";
    else if (formData.recipients.length > 50)
      errs.recipients = "Maximum 50 recipients allowed";
    else if (formData.recipients.some((r) => !EMAIL_REGEX.test(r)))
      errs.recipients = "One or more email addresses are invalid";
    if (!TIME_REGEX.test(formData.sendTime))
      errs.sendTime = "Send time must be in HH:MM format";
    if (!formData.startDate) errs.startDate = "Start date is required";
    if (formData.introText && formData.introText.length > 2000)
      errs.introText = "Intro text must be 2000 characters or fewer";
    return errs;
  }

  // ── Recipient tag helpers ─────────────────────────────────────────────────────
  function addRecipient(email: string) {
    const trimmed = email.trim().replace(/,$/, "");
    if (!trimmed) return;
    if (!EMAIL_REGEX.test(trimmed)) {
      setErrors((prev) => ({
        ...prev,
        recipientInput: "Invalid email address",
      }));
      return;
    }
    if (formData.recipients.includes(trimmed)) {
      setErrors((prev) => ({ ...prev, recipientInput: "Already added" }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      recipients: [...prev.recipients, trimmed],
    }));
    setRecipientInput("");
    setErrors((prev) => {
      const e = { ...prev };
      delete e.recipientInput;
      return e;
    });
  }

  function removeRecipient(email: string) {
    setFormData((prev) => ({
      ...prev,
      recipients: prev.recipients.filter((r) => r !== email),
    }));
  }

  // ── Save handler ──────────────────────────────────────────────────────────────
  async function handleSave() {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const url = initialValues?.id
        ? `/api/digest-emails/${initialValues.id}`
        : "/api/digest-emails";
      const method = initialValues?.id ? "PUT" : "POST";
      const res = await authFetch(url, {
        method,
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors({ _form: data.message || "Save failed" });
        return;
      }
      onSaved(data as DigestConfig);
    } catch {
      setErrors({ _form: "Network error" });
    } finally {
      setSaving(false);
    }
  }

  // ── Preview handler ───────────────────────────────────────────────────────────
  async function handlePreview() {
    setPreviewing(true);
    try {
      const res = await authFetch("/api/digest-emails/preview", {
        method: "POST",
        body: JSON.stringify({
          departmentId: formData.departmentId,
          subject: formData.subject,
          introText: formData.introText || null,
          includeKpiSummary: formData.includeKpiSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Preview failed");
        return;
      }
      setPreviewHtml(data.html);
    } catch {
      toast.error("Preview request failed");
    } finally {
      setPreviewing(false);
    }
  }

  // ── Send now handler ──────────────────────────────────────────────────────────
  async function handleSendNow() {
    if (!initialValues?.id) return;
    setSending(true);
    try {
      const res = await authFetch(
        `/api/digest-emails/${initialValues.id}/send-now`,
        { method: "POST" },
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Send failed");
        return;
      }
      toast.success("Test email sent successfully");
    } catch {
      toast.error("Send request failed");
    } finally {
      setSending(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  if (previewHtml) {
    return (
      <DigestPreviewPanel
        html={previewHtml}
        onClose={() => setPreviewHtml(null)}
      />
    );
  }

  const inputCls =
    "w-full bg-[#FAF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-[4px] text-[13px] outline-none focus:border-[var(--color-primary)]";
  const labelCls =
    "block text-[11px] font-bold text-slate-500 uppercase tracking-tight mb-1";
  const errorCls = "text-[11px] text-rose-500 mt-1";

  return (
    <div className="bg-[var(--form-bg)] min-h-screen p-6">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-[18px] font-black text-slate-800 dark:text-white">
            {initialValues?.id ? "Edit Digest Config" : "New Digest Config"}
          </h2>
          <button
            onClick={onCancel}
            className="text-[13px] text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>
        </div>

        {errors._form && (
          <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-[4px] px-4 py-3 text-[13px] text-rose-600 dark:text-rose-400">
            {errors._form}
          </div>
        )}

        {/* Name */}
        <div>
          <label className={labelCls}>Name *</label>
          <input
            className={inputCls}
            value={formData.name}
            maxLength={100}
            onChange={(e) =>
              setFormData((p) => ({ ...p, name: e.target.value }))
            }
          />
          {errors.name && <p className={errorCls}>{errors.name}</p>}
        </div>

        {/* Department */}
        <div>
          <label className={labelCls}>Department *</label>
          <select
            className={inputCls}
            value={formData.departmentId}
            onChange={(e) =>
              setFormData((p) => ({ ...p, departmentId: e.target.value }))
            }
          >
            <option value="">
              {deptLoading ? "Loading…" : "Select department"}
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {errors.departmentId && (
            <p className={errorCls}>{errors.departmentId}</p>
          )}
        </div>

        {/* Subject */}
        <div>
          <label className={labelCls}>Subject *</label>
          <input
            className={inputCls}
            value={formData.subject}
            maxLength={200}
            onChange={(e) =>
              setFormData((p) => ({ ...p, subject: e.target.value }))
            }
          />
          {errors.subject && <p className={errorCls}>{errors.subject}</p>}
        </div>

        {/* Frequency + Send Time */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Frequency *</label>
            <select
              className={inputCls}
              value={formData.frequency}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  frequency: e.target.value as DigestFrequency,
                }))
              }
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="bi-weekly">Bi-weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Send Time (UTC) *</label>
            <input
              type="time"
              className={inputCls}
              value={formData.sendTime}
              onChange={(e) =>
                setFormData((p) => ({ ...p, sendTime: e.target.value }))
              }
            />
            {errors.sendTime && <p className={errorCls}>{errors.sendTime}</p>}
          </div>
        </div>

        {/* Start Date */}
        <div>
          <label className={labelCls}>Start Date *</label>
          <input
            type="date"
            className={inputCls}
            value={formData.startDate}
            onChange={(e) =>
              setFormData((p) => ({ ...p, startDate: e.target.value }))
            }
          />
          {errors.startDate && <p className={errorCls}>{errors.startDate}</p>}
        </div>

        {/* Recipients */}
        <div>
          <label className={labelCls}>Recipients * (1–50 emails)</label>
          <div className="border border-slate-200 dark:border-slate-700 rounded-[4px] bg-[#FAF9F5] dark:bg-slate-900 p-2 min-h-[44px] flex flex-wrap gap-1.5">
            {formData.recipients.map((r) => (
              <span
                key={r}
                className="flex items-center gap-1 bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-[12px] font-medium px-2 py-0.5 rounded-full"
              >
                {r}
                <button
                  type="button"
                  onClick={() => removeRecipient(r)}
                  className="hover:opacity-70"
                >
                  ×
                </button>
              </span>
            ))}
            <input
              className="flex-1 min-w-[180px] bg-transparent outline-none text-[13px]"
              placeholder="type email and press Enter"
              value={recipientInput}
              onChange={(e) => setRecipientInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addRecipient(recipientInput);
                }
              }}
              onBlur={() => {
                if (recipientInput.trim()) addRecipient(recipientInput);
              }}
            />
          </div>
          {(errors.recipients || errors.recipientInput) && (
            <p className={errorCls}>
              {errors.recipients || errors.recipientInput}
            </p>
          )}
        </div>

        {/* Intro Text */}
        <div>
          <label className={labelCls}>Intro Text (optional)</label>
          <textarea
            className={inputCls}
            rows={3}
            maxLength={2000}
            value={formData.introText ?? ""}
            onChange={(e) =>
              setFormData((p) => ({ ...p, introText: e.target.value }))
            }
          />
          <p className="text-[11px] text-slate-400 mt-1 text-right">
            {(formData.introText ?? "").length}/2000
          </p>
          {errors.introText && <p className={errorCls}>{errors.introText}</p>}
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--color-primary)]"
              checked={formData.includeKpiSummary}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  includeKpiSummary: e.target.checked,
                }))
              }
            />
            <span className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
              Include KPI Summary
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--color-primary)]"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData((p) => ({ ...p, isActive: e.target.checked }))
              }
            />
            <span className="text-[13px] font-medium text-slate-700 dark:text-slate-300">
              Active
            </span>
          </label>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePreview}
              disabled={previewing || !formData.departmentId}
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-[4px] text-[13px] font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
            >
              {previewing ? "Loading…" : "Preview Email"}
            </button>
            <button
              type="button"
              onClick={handleSendNow}
              disabled={sending || !initialValues?.id}
              title={
                !initialValues?.id
                  ? "Save the config first to enable test send"
                  : undefined
              }
              className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-[4px] text-[13px] font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
            >
              {sending ? "Sending…" : "Send Test Email"}
            </button>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {saving ? "Saving…" : initialValues?.id ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DigestConfigForm;
