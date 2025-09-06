import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { UserPlus, Mail, Shield, X } from "lucide-react";
import { User, ActionItem, Group } from "../types";
import axios from "axios";
import AppLoader from "../components/Common/Loader";
import toast from "react-hot-toast";

export const Users: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "editor",
  });
  const [creating, setCreating] = useState(false);
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  useEffect(() => {
    Promise.all([
      axios.get(backendBaseUrl + "/api/users").then((res) => res.data),
      axios.get(backendBaseUrl + "/api/action-items").then((res) => res.data),
      axios.get(backendBaseUrl + "/api/groups").then((res) => res.data),
    ])
      .then(([us, ai, gr]) => {
        setUsers(us);
        setActionItems(ai);
        setGroups(gr);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
        setLoading(false);
      });
  }, [backendBaseUrl]);

  const getUserStats = (userId: string) => {
    const assignedTasks = actionItems.filter(
      (item: ActionItem) =>
        Array.isArray(item.assignees) &&
        item.assignees.some((a) => a.id === userId)
    );
    const completedTasks = assignedTasks.filter(
      (item: ActionItem) => item.status === "completed"
    );
    const overdueTasks = assignedTasks.filter((item: ActionItem) => {
      const isOverdueByStatus = item.status === "overdue";
      const isOverdueByDeadline =
        new Date(item.deadline) < new Date() && item.status !== "completed";
      return isOverdueByStatus || isOverdueByDeadline;
    });

    return {
      assigned: assignedTasks.length,
      completed: completedTasks.length,
      overdue: overdueTasks.length,
      completionRate:
        assignedTasks.length > 0
          ? Math.round((completedTasks.length / assignedTasks.length) * 100)
          : 0,
    };
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-purple-100 text-purple-800";
      case "editor":
        return "bg-blue-100 text-blue-800";
      case "viewer":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPerformanceBadge = (completionRate: number) => {
    if (completionRate >= 80) return "bg-green-100 text-green-800";
    if (completionRate >= 60) return "bg-yellow-100 text-yellow-800";
    return "bg-red-100 text-red-800";
  };

  const getPerformanceText = (completionRate: number) => {
    if (completionRate >= 80) return "Excellent";
    if (completionRate >= 60) return "Good";
    return "Needs Improvement";
  };

  const handleRoleChange = async (
    userId: string,
    newRole: "admin" | "editor" | "viewer"
  ) => {
    try {
      await api.patch(`/api/users/${userId}/role`, { role: newRole });
      setUsers(
        users.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      );
    } catch (error) {
      console.error("Error updating role:", error);
    }
  };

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
      const res = await api.post("/api/users", {
        ...form,
        verified: form.role === "admin",
      });
      setUsers((prev) => [res.data, ...prev]);
      setShowModal(false);
      setForm({ name: "", email: "", password: "", role: "editor" });
    } catch {
      toast.error("Error creating user");
    } finally {
      setCreating(false);
    }
  };

  // Group CRUD moved to dedicated /groups routes (GroupsList and GroupEdit views)

  if (loading) return <AppLoader />;

  return (
    <div className="space-y-6">
      {/* Group CRUD moved to /groups pages — inline modals removed */}
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Team Members</h2>
          <p className="text-gray-600">
            Manage users, groups, and their permissions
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
          <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-md relative">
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
              <div>
                <label className="block text-sm font-medium mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="admin">Admin</option>
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors"
                disabled={creating}
              >
                {creating ? "Creating..." : "Add User"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Total Users</h3>
          <p className="text-2xl font-bold text-gray-900 mt-2">
            {users.length}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Admins</h3>
          <p className="text-2xl font-bold text-purple-600 mt-2">
            {users.filter((u) => u.role === "admin").length}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Editors</h3>
          <p className="text-2xl font-bold text-blue-600 mt-2">
            {users.filter((u) => u.role === "editor").length}
          </p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-sm font-medium text-gray-600">Viewers</h3>
          <p className="text-2xl font-bold text-gray-600 mt-2">
            {users.filter((u) => u.role === "viewer").length}
          </p>
        </div>
      </div>

      {/* Users Table */}
      {/* Groups Overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-900">Groups</h3>
          <button
            className="bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700"
            onClick={() => (window.location.href = "/groups")}
          >
            + Create Group
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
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
            <tbody className="bg-white divide-y divide-gray-200">
              {groups.map((group) => (
                <tr
                  key={group.id}
                  className="cursor-pointer hover:bg-gray-50"
                  onClick={() =>
                    (window.location.href = `/groups/${group.id}/edit`)
                  }
                >
                  <td className="px-6 py-4 whitespace-nowrap font-semibold">
                    {group.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {group.type || "-"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {group.description || "-"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {group.users && group.users.length > 0 ? (
                      // eslint-disable-next-line @typescript-eslint/no-explicit-any
                      group.users.map((u: any) => u.name).join(", ")
                    ) : (
                      <span className="text-gray-400">No users</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            User Management
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tasks Assigned
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Completed
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Performance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => {
                const stats = getUserStats(user.id);
                return (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-full"
                          src={user.avatar}
                          alt={user.name}
                        />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.name}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center">
                            <Mail className="h-3 w-3 mr-1" />
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getRoleColor(
                          user.role
                        )}`}
                      >
                        <Shield className="h-3 w-3 mr-1" />
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {stats.assigned}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-sm text-gray-900 mr-2">
                          {stats.completed}
                        </span>
                        {stats.overdue > 0 && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            {stats.overdue} overdue
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-16 bg-gray-200 rounded-full h-2 mr-3">
                          <div
                            className="bg-green-600 h-2 rounded-full"
                            style={{ width: `${stats.completionRate}%` }}
                          ></div>
                        </div>
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${getPerformanceBadge(
                            stats.completionRate
                          )}`}
                        >
                          {getPerformanceText(stats.completionRate)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <select
                          value={user.role}
                          onChange={(e) =>
                            handleRoleChange(
                              user.id,
                              e.target.value as "admin" | "editor" | "viewer"
                            )
                          }
                          className="text-xs border rounded px-2 py-1"
                        >
                          <option value="admin">Admin</option>
                          <option value="editor">Editor</option>
                          <option value="viewer">Viewer</option>
                        </select>
                        <button
                          onClick={() =>
                            handleVerifyToggle(user.id, !user.verified)
                          }
                          className={`text-xs px-2 py-1 rounded ${
                            user.verified
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {user.verified ? "Verified" : "Unverified"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Permissions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Role Permissions
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Shield className="h-5 w-5 text-purple-600" />
              <h4 className="font-medium text-gray-900">Admin</h4>
            </div>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Full system access</li>
              <li>• Manage all meetings</li>
              <li>• Create and assign action items</li>
              <li>• User management</li>
              <li>• Generate reports</li>
            </ul>
          </div>
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Shield className="h-5 w-5 text-blue-600" />
              <h4 className="font-medium text-gray-900">Editor</h4>
            </div>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Create and edit meetings</li>
              <li>• Manage action items</li>
              <li>• Update task progress</li>
              <li>• View reports</li>
              <li>• Limited user access</li>
            </ul>
          </div>
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Shield className="h-5 w-5 text-gray-600" />
              <h4 className="font-medium text-gray-900">Viewer</h4>
            </div>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• View meetings</li>
              <li>• View action items</li>
              <li>• Update own tasks</li>
              <li>• Read-only access</li>
              <li>• No administrative rights</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
