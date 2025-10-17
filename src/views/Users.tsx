import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import {
  UserPlus,
  Mail,
  Shield,
  X,
  RefreshCw,
  Key,
  Edit,
  Trash2,
} from "lucide-react";
import { User, Group } from "../types";
import axios from "axios";
import AppLoader from "../components/Common/Loader";
import toast from "react-hot-toast";
import { useAuth } from "../hooks/useAuth";

export const Users: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showResetLinkModal, setShowResetLinkModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [resetLinkGenerated, setResetLinkGenerated] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    sendResetLink: true,
  });
  const [creating, setCreating] = useState(false);
  const [generatingResetLink, setGeneratingResetLink] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const backendBaseUrl = "";

  const [editForm, setEditForm] = useState<{ name: string }>({ name: "" });
  const [search, setSearch] = useState("");

  // Check if current user is super admin
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );

  useEffect(() => {
    Promise.all([
      axios.get(backendBaseUrl + "/api/users").then((res) => res.data),
      axios.get(backendBaseUrl + "/api/groups").then((res) => res.data),
    ])
      .then(([us, gr]) => {
        setUsers(us);
        setGroups(gr);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
        setLoading(false);
      });
  }, [backendBaseUrl]);

  const handleVerifyToggle = async (userId: string, verified: boolean) => {
    try {
      await api.patch(`/api/users/${userId}/verify`, { verified });
      setUsers(users.map((u) => (u.id === userId ? { ...u, verified } : u)));
    } catch (error) {
      console.error("Error updating verification:", error);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      let res;
      if (form.sendResetLink) {
        // Use the new endpoint for creating user with reset link
        const token = localStorage.getItem("token");
        res = await api.post(
          "/api/users/create-with-reset",
          {
            name: form.name,
            email: form.email,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        toast.success("User created and password reset link sent");
      } else {
        // Use the regular endpoint
        res = await api.post("/api/users", {
          ...form,
        });
      }
      setUsers((prev) => [res.data, ...prev]);
      setShowModal(false);
      setForm({ name: "", email: "", password: "", sendResetLink: true });
    } catch (error: unknown) {
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Error creating user";
      toast.error(errorMessage);
    } finally {
      setCreating(false);
    }
  };

  const handleGenerateResetLink = async () => {
    if (!selectedUser) return;

    setGeneratingResetLink(true);
    try {
      const token = localStorage.getItem("token");
      await api.post(
        `/api/users/${selectedUser.id}/generate-reset-link`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setResetLinkGenerated(true);
      toast.success("Password reset link sent to user's email");
    } catch (error: unknown) {
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response
          ?.data?.message || "Error generating reset link";
      toast.error(errorMessage);
    } finally {
      setGeneratingResetLink(false);
    }
  };

  const openEditUser = (u: User) => {
    setSelectedUser(u);
    setEditForm({ name: u.name || "" });
    setShowEditModal(true);
  };

  const submitEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSavingEdit(true);
    try {
      const res = await api.put(`/api/users/${selectedUser.id}`, {
        name: editForm.name,
      });
      const updated = res.data as User;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === updated.id ? { ...u, name: updated.name } : u
        )
      );
      toast.success("User name updated");
      setShowEditModal(false);
      setSelectedUser(null);
    } catch {
      toast.error("Failed to update user");
    } finally {
      setSavingEdit(false);
    }
  };

  const openDeleteUser = (u: User) => {
    setSelectedUser(u);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = async () => {
    if (!selectedUser) return;
    setDeleting(true);
    try {
      await api.delete(`/api/users/${selectedUser.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== selectedUser.id));
      toast.success("User deleted");
      setShowDeleteModal(false);
      setSelectedUser(null);
    } catch {
      toast.error("Failed to delete user");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <AppLoader />;

  const normalizedQuery = search.trim().toLowerCase();
  const filteredUsers = normalizedQuery
    ? users.filter(
        (u) =>
          (u.name || "").toLowerCase().includes(normalizedQuery) ||
          (u.email || "").toLowerCase().includes(normalizedQuery)
      )
    : users;

  return (
    <div className="space-y-6 bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-300">
            Team Members
          </h2>
          <p className="text-gray-600 dark:text-gray-300">
            Manage users and their memberships
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="flex items-center space-x-2 bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 transition-colors"
            onClick={() => setShowModal(true)}
          >
            <UserPlus className="h-4 w-4" />
            <span>Add User</span>
          </button>
          <button
            className="flex items-center space-x-2 bg-blue-800 text-white px-4 py-2 rounded-lg hover:bg-blue-900 transition-colors"
            onClick={() => (window.location.href = "/groups")}
          >
            <span>New Group</span>
          </button>
        </div>
      </div>

      {/* Modal for creating user */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 w-full max-w-md relative">
            <button
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
              onClick={() => setShowModal(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Add User</h2>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>

              {isSuperAdmin && (
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="sendResetLink"
                    checked={form.sendResetLink}
                    onChange={(e) =>
                      setForm({ ...form, sendResetLink: e.target.checked })
                    }
                    className="h-4 w-4 text-teal-600 border-gray-300 rounded"
                  />
                  <label
                    htmlFor="sendResetLink"
                    className="ml-2 block text-sm text-gray-700"
                  >
                    Create with random password and send reset link
                  </label>
                </div>
              )}

              {!form.sendResetLink && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required={!form.sendResetLink}
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-teal-600 text-white py-2 rounded-lg hover:bg-teal-700 transition-colors"
                disabled={creating}
              >
                {creating ? "Creating..." : "Add User"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            Total Users
          </h3>
          <p className="text-2xl font-bold text-gray-900 dark:text-gray-300 mt-2">
            {users.length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            Verified
          </h3>
          <p className="text-2xl font-bold text-green-600 mt-2">
            {users.filter((u) => u.verified).length}
          </p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-300">
            Groups
          </h3>
          <p className="text-2xl font-bold text-blue-600 mt-2">
            {groups.length}
          </p>
        </div>
      </div>

      {/* Groups Overview */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-300">
            Groups
          </h3>
          <button
            className="bg-blue-700 text-white px-3 py-1 rounded hover:bg-blue-700"
            onClick={() => (window.location.href = "/groups")}
          >
            + Create Group
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Users
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200">
              {groups.map((group) => (
                <tr
                  key={group.id}
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                  onClick={() =>
                    (window.location.href = `/groups/${group.id}/edit`)
                  }
                >
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-300 whitespace-nowrap font-semibold">
                    {group.name}
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-300 whitespace-nowrap">
                    {group.type || "-"}
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-300 whitespace-nowrap">
                    {group.description || "-"}
                  </td>
                  <td className="px-6 py-4 text-gray-900 dark:text-gray-300 whitespace-nowrap">
                    {group.users && group.users.length > 0 ? (
                      (group.users as Array<Pick<User, "id" | "name">>)
                        .map((u) => u.name)
                        .join(", ")
                    ) : (
                      <span className="text-gray-400 dark:text-gray-300">
                        No users
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User list */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-300">
            User Management
          </h3>
          <div className="w-full max-w-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-black dark:text-gray-200 rounded-lg px-3 py-2"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          {/* Edit User Modal */}
          {showEditModal && selectedUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 w-full max-w-md relative">
                <button
                  className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowEditModal(false)}
                >
                  <X className="h-5 w-5" />
                </button>
                <h2 className="text-xl font-bold mb-4">Edit User Name</h2>
                <form onSubmit={submitEditUser} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editForm.name}
                      onChange={(e) => setEditForm({ name: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={selectedUser.email}
                      readOnly
                      className="w-full border border-gray-200 bg-gray-50 dark:bg-gray-900 rounded-lg px-3 py-2 text-gray-600"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Email cannot be changed.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEditModal(false)}
                      className="flex-1 bg-gray-100 text-gray-700 dark:text-gray-300 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit}
                      className="flex-1 bg-teal-600 text-white py-2 rounded-lg hover:bg-teal-700 transition-colors"
                    >
                      {savingEdit ? "Saving..." : "Save"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteModal && selectedUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 w-full max-w-md relative">
                <button
                  className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowDeleteModal(false)}
                >
                  <X className="h-5 w-5" />
                </button>
                <h2 className="text-xl font-bold mb-4">Delete User</h2>
                <p className="mb-4 text-gray-600 dark:text-gray-300">
                  Are you sure you want to delete user{" "}
                  <span className="font-semibold">{selectedUser.name}</span>?
                  This action cannot be undone.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 bg-gray-100 text-gray-700 dark:text-gray-300 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDeleteUser}
                    disabled={deleting}
                    className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 transition-colors"
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Reset Link Modal */}
          {showResetLinkModal && selectedUser && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 w-full max-w-md relative">
                <button
                  className="absolute top-2 right-2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowResetLinkModal(false)}
                >
                  <X className="h-5 w-5" />
                </button>
                <h2 className="text-xl font-bold mb-4">Password Reset Link</h2>
                <p className="mb-4 text-gray-600 dark:text-gray-300">
                  Send a password reset link to {selectedUser.email}?
                </p>

                {resetLinkGenerated ? (
                  <div className="bg-green-50 border border-green-200 dark:border-green-800 rounded-md p-4 mb-4">
                    <p className="text-green-700 dark:text-green-300">
                      Password reset link has been sent!
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={handleGenerateResetLink}
                    disabled={generatingResetLink}
                    className="w-full bg-teal-600 text-white py-2 rounded-lg hover:bg-teal-700 transition-colors flex items-center justify-center"
                  >
                    {generatingResetLink ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>Send Reset Link</>
                    )}
                  </button>
                )}

                <button
                  onClick={() => setShowResetLinkModal(false)}
                  className="w-full mt-3 bg-gray-100 text-gray-700 dark:text-gray-300 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          )}
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200">
              {filteredUsers.map((user) => {
                return (
                  <tr
                    key={user.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-full"
                          src={
                            user.avatar ||
                            "https://ui-avatars.com/api/?name=" + user.name
                          }
                          alt={user.name}
                        />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-300">
                            {user.name}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center dark:text-gray-300">
                            <Mail className="h-3 w-3 mr-1" />
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          user.verified
                            ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        <Shield className="h-3 w-3 mr-1" />
                        {user.verified ? "Verified" : "Unverified"}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        {!user.verified && (
                          <button
                            onClick={() => handleVerifyToggle(user.id, true)}
                            className={`text-xs px-2 py-1 rounded bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300`}
                          >
                            Verify
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 dark:bg-blue-800 dark:text-blue-100 flex items-center"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedUser(user);
                              setResetLinkGenerated(false);
                              setShowResetLinkModal(true);
                            }}
                          >
                            <Key className="h-3 w-3 mr-1" />
                            Reset Link
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 flex items-center"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditUser(user);
                            }}
                          >
                            <Edit className="h-3 w-3 mr-1" />
                            Edit Name
                          </button>
                        )}
                        {isSuperAdmin && (
                          <button
                            className="px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800 hover:bg-red-200 dark:bg-red-900 dark:text-red-100 flex items-center"
                            onClick={(e) => {
                              e.stopPropagation();
                              openDeleteUser(user);
                            }}
                          >
                            <Trash2 className="h-3 w-3 mr-1" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
