import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { User, Group } from "../types";
import {
  Edit,
  Mail,
  Shield,
  Users,
  Key,
  Trash2,
  BarChart3,
  LayoutDashboard,
} from "lucide-react";
import PageLoader from "../components/Common/PageLoader";
import { api } from "../services/api";
import { toast } from "react-hot-toast";
import { ControlPanel } from "../components/Common/ControlPanel";
import { UserAvatar } from "../components/Common/UserAvatar";
import { getAvatarUrl } from "../services/appwrite";
import { StatusPill } from "../components/Common/ListView";
import { useAuth } from "../hooks/useAuth";

const UserDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isSuperAdmin = Boolean((currentUser as any)?.isSuperAdmin);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const [userRes, groupsRes] = await Promise.all([
          api.get(`/api/users/${id}`),
          api.get("/api/groups"),
        ]);
        setUser(userRes.data);
        setGroups(Array.isArray(groupsRes.data) ? groupsRes.data : []);
      } catch (error) {
        toast.error("Failed to load user data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await api.delete(`/api/users/${id}`);
      toast.success("User deleted successfully");
      navigate("/users");
    } catch (error) {
      toast.error("Failed to delete user");
    } finally {
      setDeleting(false);
      setIsDeleteModalOpen(false);
    }
  };

  const userGroups = groups.filter((g) =>
    g.users?.some((u: any) => u.id === user?.id),
  );

  if (loading) return <PageLoader />;
  if (!user) return <div className="p-8">User not found</div>;

  const breadcrumbs = [
    { label: "Organization", href: "/users" },
    { label: "Users", href: "/users" },
    { label: user.name || "User Details" },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-[var(--form-bg)]">
      <ControlPanel
        title="Users"
        breadcrumbs={breadcrumbs}
        showViewToggle={false}
      />

      <div className="flex-1 p-2 overflow-y-auto">
        <div className="max-w-4xl mx-auto bg-[var(--sheet-bg)] border border-slate-200 dark:border-slate-700 rounded-[6px] shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Header Actions */}
          <div className="px-4 py-2 bg-[#FAF9F5]/50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(`/users/${id}/edit`)}
                className="flex items-center gap-2 px-3 py-1.5 text-white bg-[var(--color-primary)] border border-[var(--color-primary)] rounded-[4px] text-[13px] font-medium hover:opacity-90 transition-all"
              >
                <Edit className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={() => navigate(`/users/${id}/overview`)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[13px] font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
              >
                <LayoutDashboard className="w-4 h-4" />
                Overview
              </button>
              <button
                onClick={() => navigate(`/users/${id}/analytics`)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[13px] font-medium text-[var(--color-primary)] border border-[var(--color-primary)]/30 hover:bg-[var(--color-primary)]/5 transition-all"
              >
                <BarChart3 className="w-4 h-4" />
                Analytics
              </button>
            </div>

            <div className="flex items-center gap-2">
              {isSuperAdmin && (
                <button
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="p-2 text-slate-600 hover:text-red-600 dark:text-slate-400 bg-[var(--theme-surface)] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] transition-all"
                  title="Delete User"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* User Profile Section */}
          <div className="p-6">
            <div className="flex items-start gap-6 mb-8">
              <UserAvatar
                name={user.name}
                avatar={user.avatar ? getAvatarUrl(user.avatar) : undefined}
                size="lg"
                verified={user.verified}
                isSuperAdmin={user.isSuperAdmin}
              />
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {user.name}
                  </h2>
                  {user.isSuperAdmin && (
                    <span className="flex items-center gap-1 px-2 py-1 bg-purple-50 text-purple-600 rounded-[4px] text-[11px] font-bold border border-purple-100">
                      <Shield className="w-3 h-3" />
                      Super Admin
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 mb-3">
                  <Mail className="w-4 h-4" />
                  <span className="text-sm">{user.email}</span>
                </div>
                <StatusPill
                  label={user.verified ? "Verified" : "Unverified"}
                  type={user.verified ? "success" : "neutral"}
                />
              </div>
            </div>

            {/* Information Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Groups Section */}
              <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-700 rounded-md p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-slate-500" />
                  <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Groups ({userGroups.length})
                  </h3>
                </div>
                {userGroups.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {userGroups.map((group) => (
                      <span
                        key={group.id}
                        className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-[4px] text-[12px] font-bold border border-blue-100"
                      >
                        {group.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic">
                    No groups assigned
                  </p>
                )}
              </div>

              {/* Account Info */}
              <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-700 rounded-md p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-slate-500" />
                  <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Account Information
                  </h3>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      User ID
                    </span>
                    <span className="text-sm font-mono text-slate-500">
                      {user.id.slice(0, 8)}...
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      Status
                    </span>
                    <StatusPill
                      label={user.verified ? "Active" : "Pending"}
                      type={user.verified ? "success" : "neutral"}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">
                Quick Actions
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => navigate(`/users/${id}/edit`)}
                  className="flex items-center gap-2 px-4 py-2 bg-[var(--color-primary)] text-white rounded-[4px] text-[13px] font-bold hover:opacity-90 transition-all"
                >
                  <Edit className="w-4 h-4" />
                  Edit Profile
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-[#F0EEE6] dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[4px] text-[13px] font-bold hover:bg-[#E8E6DD] transition-all">
                  <Key className="w-4 h-4" />
                  Reset Password
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[var(--theme-surface)] dark:bg-slate-800 rounded-[6px] shadow-2xl p-6 w-full max-w-md animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              Delete User
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Are you sure you want to delete {user.name}? This action cannot be
              undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 bg-[#F0EEE6] dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-[4px] text-[13px] font-bold hover:bg-[#E8E6DD] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="px-4 py-2 bg-rose-600 text-white rounded-[4px] text-[13px] font-bold hover:bg-rose-700 transition-colors disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDetailsPage;
