import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { toast } from "react-hot-toast";
import { User, Group } from "../types";
import { api } from "../services/api";
import PageLoader from "../components/Common/PageLoader";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";

type UserFormData = {
  name: string;
  email: string;
  groupIds: string[];
  verified: boolean;
};

const UserEditPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [saving, setSaving] = useState(false);

  const form = useForm<UserFormData>({
    defaultValues: {
      name: "",
      email: "",
      groupIds: [],
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const [userRes, groupsRes] = await Promise.all([
          api.get(`/api/users/${id}`),
          api.get("/api/groups"),
        ]);
        const userData = userRes.data;
        const groupsData = Array.isArray(groupsRes.data) ? groupsRes.data : [];
        
        setUser(userData);
        setGroups(groupsData);
        
        // Get user's group IDs
        const userGroupIds = groupsData
          .filter(g => g.users?.some((u: any) => u.id === userData.id))
          .map(g => g.id);
        
        form.reset({
          name: userData.name || "",
          email: userData.email || "",
          groupIds: userGroupIds,
          verified: userData.verified || false,
        });
      } catch (error) {
        toast.error("Failed to load user data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, form]);

  const onSubmit = async (data: UserFormData) => {
    if (!id) return;
    setSaving(true);
    try {
      await api.put(`/api/users/${id}`, {
        name: data.name,
        email: data.email,
        groupIds: data.groupIds,
        verified: data.verified,
      });
      toast.success("User updated successfully");
      navigate("/users");
    } catch (error) {
      toast.error("Failed to update user");
    } finally {
      setSaving(false);
    }
  };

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
        <div className="max-w-4xl mx-auto bg-[var(--sheet-bg)] dark:bg-slate-800 rounded-[6px] border border-slate-200 dark:border-slate-700 shadow-sm">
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
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* User Profile Section */}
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
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-[3px] ${
                      user.verified 
                        ? "bg-emerald-50 text-emerald-600 border border-emerald-100" 
                        : "bg-amber-50 text-amber-600 border border-amber-100"
                    }`}>
                      {user.verified ? "Verified" : "Unverified"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                    Full Name
                  </label>
                  <input
                    {...form.register("name", { required: "Name is required" })}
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
                        message: "Invalid email address"
                      }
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

              {/* Groups Selection */}
              <div className="space-y-3">
                <label className="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
                  Groups
                </label>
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
              </div>

              {/* Action Buttons */}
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
      </div>
    </div>
  );
};

export default UserEditPage;
