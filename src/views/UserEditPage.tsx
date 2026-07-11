import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { User, Group } from "../types";
import { api } from "../services/api";
import { authFetch } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";
import { useAuth } from "../hooks/useAuth";

// ─── Types ────────────────────────────────────────────────────────────────────

type UserFormData = {
  name: string;
  email: string;
  groupIds: string[];
  departmentIds: string[];
  verified: boolean;
};

type Department = {
  id: string;
  name: string;
  parentId?: string | null;
  depth?: number;
};

// ─── Component ────────────────────────────────────────────────────────────────

const UserEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const isSuperAdmin = Boolean(
    (authUser as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin,
  );

  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [saving, setSaving] = useState(false);

  // Password reset state (super-admin only)
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resettingPassword, setResettingPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<UserFormData>({
    defaultValues: {
      name: "",
      email: "",
      groupIds: [],
      departmentIds: [],
      verified: false,
    },
  });

  // ─── Data loading ──────────────────────────────────────────────────────────

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const [userRes, groupsRes, deptsRes] = await Promise.all([
          api.get(`/api/users/${id}`),
          api.get("/api/groups"),
          api.get("/api/departments"),
        ]);

        const userData = userRes.data;
        const groupsData: Group[] = Array.isArray(groupsRes.data)
          ? groupsRes.data
          : [];
        const deptsData: Department[] = Array.isArray(deptsRes.data)
          ? deptsRes.data
          : [];

        setUser(userData);
        setGroups(groupsData);
        setDepartments(deptsData);

        // Current group memberships
        const userGroupIds = groupsData
          .filter((g) => g.users?.some((u: any) => u.id === userData.id))
          .map((g) => g.id);

        // Current department memberships — included in getUser response
        const userDeptIds: string[] =
          userData.memberships?.map((m: any) => m.departmentId) ?? [];

        form.reset({
          name: userData.name || "",
          email: userData.email || "",
          groupIds: userGroupIds,
          departmentIds: userDeptIds,
          verified: userData.verified || false,
        });
      } catch {
        toast.error("Failed to load user data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, form]);

  // ─── Submit (main form) ────────────────────────────────────────────────────

  const onSubmit = async (data: UserFormData) => {
    if (!id) return;
    setSaving(true);
    try {
      await api.put(`/api/users/${id}`, {
        name: data.name,
        email: data.email,
        groupIds: data.groupIds,
        departmentIds: data.departmentIds,
        verified: data.verified,
      });
      toast.success("User updated successfully");
      navigate("/users");
    } catch {
      toast.error("Failed to update user");
    } finally {
      setSaving(false);
    }
  };

  // ─── Password reset (super-admin) ──────────────────────────────────────────

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword.trim()) {
      toast.error("Please enter a new password");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setResettingPassword(true);
    try {
      const res = await authFetch(`/api/users/${id}/set-password`, {
        method: "POST",
        body: JSON.stringify({ newPassword }),
      });
      if (res.ok) {
        toast.success("Password reset successfully");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error((err as any).message || "Failed to reset password");
      }
    } catch {
      toast.error("Failed to reset password");
    } finally {
      setResettingPassword(false);
    }
  };

  // ─── Helpers ───────────────────────────────────────────────────────────────

  // Build a readable department label with indentation hint
  const deptLabel = (dept: Department) => {
    const indent = "  ".repeat(dept.depth ?? 0);
    return `${indent}${dept.name}`;
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  if (loading) return <PageLoader />;
  if (!user) return <div className="p-6">User not found</div>;

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel
        title={user.name}
        breadcrumbs={[
          { label: "Organization", href: "/users" },
          { label: "Users", href: "/users" },
          { label: "Edit User" },
        ]}
      />

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-5">
          {/* ── Main edit card ─────────────────────────────────────────────── */}
          <div className="bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm">
            {/* Card header */}
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-[#FAF9F5]/50 dark:bg-slate-900/50">
              <h2 className="text-[13px] font-semibold text-slate-400 uppercase tracking-wider">
                Modify User Properties
              </h2>
              <button
                type="button"
                onClick={() => navigate("/users")}
                className="px-3 py-1 bg-[var(--theme-surface)] dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-[4px] text-[12px] font-medium text-slate-500 hover:bg-slate-50 transition-colors"
              >
                Back to Users
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                {/* User profile header */}
                <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-700">
                  <UserAvatar
                    name={user.name}
                    avatar={user.avatar ? getAvatarUrl(user.avatar) : undefined}
                    size="lg"
                  />
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {user.name}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>
                    <div className="mt-1">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-[3px] ${
                          user.verified
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                            : "bg-amber-50 text-amber-600 border border-amber-100"
                        }`}
                      >
                        {user.verified ? "Verified" : "Unverified"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Basic fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                      Full Name
                    </label>
                    <input
                      {...form.register("name", {
                        required: "Name is required",
                      })}
                      type="text"
                      className="w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700 p-2 focus:border-[var(--color-primary)] outline-none transition-all text-slate-900 dark:text-white"
                      placeholder="Enter full name"
                    />
                    {form.formState.errors.name && (
                      <span className="text-[11px] text-rose-500">
                        {form.formState.errors.name.message}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                      Email Address
                    </label>
                    <input
                      {...form.register("email", {
                        required: "Email is required",
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: "Invalid email address",
                        },
                      })}
                      type="email"
                      className="w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700 p-2 focus:border-[var(--color-primary)] outline-none transition-all text-slate-900 dark:text-white"
                      placeholder="Enter email address"
                    />
                    {form.formState.errors.email && (
                      <span className="text-[11px] text-rose-500">
                        {form.formState.errors.email.message}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                      Status
                    </label>
                    <select
                      {...form.register("verified")}
                      className="w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700 p-2 focus:border-[var(--color-primary)] outline-none transition-all text-slate-900 dark:text-white"
                    >
                      <option value="true">Verified</option>
                      <option value="false">Unverified</option>
                    </select>
                  </div>
                </div>

                {/* Groups */}
                <div className="space-y-3">
                  <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                    Groups
                  </label>
                  {groups.length === 0 ? (
                    <p className="text-[12px] text-slate-400 italic">
                      No groups available
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {groups.map((group) => (
                        <label
                          key={group.id}
                          className="flex items-center gap-2 px-3 py-1.5 bg-[#FAF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[4px] cursor-pointer hover:border-[var(--color-primary)] transition-colors"
                        >
                          <input
                            {...form.register("groupIds")}
                            type="checkbox"
                            value={group.id}
                            className="w-4 h-4 accent-[var(--color-primary)]"
                          />
                          <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
                            {group.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Departments */}
                <div className="space-y-3">
                  <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                    Departments
                  </label>
                  <p className="text-[11px] text-slate-400 -mt-1">
                    Checking a department adds the user as a{" "}
                    <span className="font-semibold">viewer</span> (existing
                    roles are preserved).
                  </p>
                  {departments.length === 0 ? (
                    <p className="text-[12px] text-slate-400 italic">
                      No departments available
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {departments.map((dept) => (
                        <label
                          key={dept.id}
                          className="flex items-center gap-2 px-3 py-1.5 bg-[#FAF9F5] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[4px] cursor-pointer hover:border-[var(--color-primary)] transition-colors"
                        >
                          <input
                            {...form.register("departmentIds")}
                            type="checkbox"
                            value={dept.id}
                            className="w-4 h-4 accent-[var(--color-primary)]"
                          />
                          <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200">
                            {deptLabel(dept)}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => navigate("/users")}
                    className="px-4 py-2 bg-[#F0EEE6] dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[4px] text-[13px] font-bold hover:bg-[#E8E6DD] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 shadow-md shadow-[var(--color-primary)]/20 transition-all disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* ── Password Reset card (super-admin only) ──────────────────────── */}
          {isSuperAdmin && (
            <div className="bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[6px] border border-rose-200 dark:border-rose-900/60 shadow-sm">
              {/* Card header */}
              <div className="px-4 py-3 border-b border-rose-100 dark:border-rose-900/40 bg-rose-50/60 dark:bg-rose-950/20 rounded-t-[6px]">
                <h2 className="text-[13px] font-semibold text-rose-500 uppercase tracking-wider flex items-center gap-2">
                  <span>🔑</span>
                  Reset User Password
                  <span className="ml-1 text-[10px] px-2 py-0.5 rounded-[3px] bg-rose-100 dark:bg-rose-900/40 text-rose-500 font-bold border border-rose-200 dark:border-rose-800">
                    SUPER ADMIN
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Directly sets a new password for this user without requiring
                  an email reset link.
                </p>
              </div>

              <div className="p-4 sm:p-6">
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* New Password */}
                    <div className="space-y-2">
                      <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 border-slate-200 dark:border-slate-700 p-2 pr-10 focus:border-rose-400 outline-none transition-all text-slate-900 dark:text-white"
                          placeholder="Enter new password"
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((v) => !v)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] select-none"
                          tabIndex={-1}
                        >
                          {showNewPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-2">
                      <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className={`w-full bg-[#FAF9F5] dark:bg-slate-900 border-b-2 p-2 pr-10 focus:outline-none transition-all text-slate-900 dark:text-white ${
                            confirmPassword && confirmPassword !== newPassword
                              ? "border-rose-400"
                              : "border-slate-200 dark:border-slate-700 focus:border-rose-400"
                          }`}
                          placeholder="Confirm new password"
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-[11px] select-none"
                          tabIndex={-1}
                        >
                          {showConfirmPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                      {confirmPassword && confirmPassword !== newPassword && (
                        <span className="text-[11px] text-rose-500">
                          Passwords do not match
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-700">
                    <button
                      type="submit"
                      disabled={
                        resettingPassword ||
                        !newPassword ||
                        newPassword !== confirmPassword
                      }
                      className="px-4 py-2 bg-rose-500 text-white rounded-[4px] text-[13px] font-bold hover:bg-rose-600 shadow-md shadow-rose-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {resettingPassword ? "Resetting..." : "Reset Password"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UserEditPage;
