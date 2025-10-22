import { useEffect, useMemo, useState } from "react";
import Select, { MultiValue } from "react-select";
import { Guard } from "../components/Common/Guard";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import {
  DepartmentForm,
  DepartmentFormInput,
} from "../components/Departments/DepartmentForm";
import { toast } from "react-hot-toast";

export default function Departments() {
  const { user } = useAuth();
  type Department = { id: string; name: string };
  type MinimalUser = { id: string; name: string; email?: string } & Partial<{
    role: string;
    isSuperAdmin: boolean;
  }>;
  type Member = {
    user: MinimalUser;
    role: "owner" | "admin" | "editor" | "viewer";
  };

  const [children, setChildren] = useState<Department[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<MinimalUser[]>([]);
  const [addRole, setAddRole] = useState<
    "owner" | "admin" | "editor" | "viewer"
  >("viewer");
  const [showForm, setShowForm] = useState(false);
  const [memberActionLoading, setMemberActionLoading] = useState<string | null>(
    null
  );
  const [currentDeptName, setCurrentDeptName] = useState<string | null>(null);

  useEffect(() => {
    const run = async () => {
      if (!currentId) {
        // Only list departments the user can access
        const r = await authFetch(`/api/departments/accessible`);
        const data = r.ok ? await r.json() : [];
        setChildren(data);
        setMembers([]);
        setCurrentDeptName(null);
        return;
      }
      const [cRes, mRes, dRes] = await Promise.all([
        authFetch(`/api/departments/${currentId}/children`),
        authFetch(`/api/departments/${currentId}/members`),
        authFetch(`/api/departments/${currentId}`),
      ]);
      setChildren(cRes.ok ? await cRes.json() : []);
      setMembers(mRes.ok ? await mRes.json() : []);
      const dJson: unknown = dRes.ok ? await dRes.json() : null;
      const maybeName =
        dJson && typeof dJson === "object" && dJson !== null
          ? (dJson as { name?: unknown }).name
          : undefined;
      setCurrentDeptName(typeof maybeName === "string" ? maybeName : null);
    };
    run();
  }, [currentId]);

  useEffect(() => {
    authFetch("/api/users").then((r) =>
      r.ok
        ? r.json().then((u) => setAllUsers(u))
        : Promise.resolve(setAllUsers([]))
    );
  }, []);

  const me = members.find((m) => m.user.id === user?.id);
  const role = (me?.role as string) ?? "none";
  const isSuperAdmin = Boolean(
    (user as unknown as { isSuperAdmin?: boolean })?.isSuperAdmin
  );
  // Only owners (not admins) can manage department members
  const canManageCurrent = isSuperAdmin || role === "owner";
  // Creating top-level departments should be limited to super-admins
  const canCreateTopLevel = isSuperAdmin;
  // Department admins and owners can create child departments
  const canCreateChildDept =
    isSuperAdmin || role === "admin" || role === "owner";

  // Owner should be listed separately and not editable
  const otherMembers = members.filter((m) => m.role !== "owner");
  const hasNonOwnerAdmin = otherMembers.some((m) => m.role === "admin");

  const selectableUsers = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.user.id));
    return (allUsers || []).filter((u) => !memberIds.has(u.id));
  }, [allUsers, members]);

  // Safely extract message from various response error bodies
  function getErrorMessage(body: unknown) {
    if (body && typeof body === "object" && "message" in body) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (body as any).message as string | undefined;
    }
    return undefined;
  }

  // Small card component for departments with summary info
  const DepartmentCard: React.FC<{
    dept: Department;
    onOpen: () => void;
  }> = ({ dept, onOpen }) => {
    const [memberCount, setMemberCount] = useState<number | null>(null);
    const [childCount, setChildCount] = useState<number | null>(null);
    const [parentName, setParentName] = useState<string | null>(null);

    useEffect(() => {
      let mounted = true;
      (async () => {
        try {
          const [mRes, cRes, dRes] = await Promise.all([
            authFetch(`/api/departments/${dept.id}/members`),
            authFetch(`/api/departments/${dept.id}/children`),
            authFetch(`/api/departments/${dept.id}`),
          ]);
          if (!mounted) return;

          // members: could be an array or an object wrapper
          const mJson = mRes.ok ? await mRes.json().catch(() => []) : [];
          let membersCount = 0;
          if (Array.isArray(mJson)) membersCount = mJson.length;
          else if (
            mJson &&
            typeof mJson === "object" &&
            Array.isArray((mJson as unknown as { members?: unknown }).members)
          )
            membersCount = (
              (mJson as unknown as { members?: unknown }).members as unknown[]
            ).length;

          // children: could be array or object { children: [...] }
          const cJson = cRes.ok ? await cRes.json().catch(() => []) : [];
          let childrenCount = 0;
          if (Array.isArray(cJson)) childrenCount = cJson.length;
          else if (
            cJson &&
            typeof cJson === "object" &&
            Array.isArray((cJson as unknown as { children?: unknown }).children)
          )
            childrenCount = (
              (cJson as unknown as { children?: unknown }).children as unknown[]
            ).length;

          // department detail - check parentId and then fetch parent name if needed
          const dJson = dRes.ok ? await dRes.json().catch(() => null) : null;
          let pName: string | null = null;
          if (dJson && typeof dJson === "object") {
            const maybeParent = (dJson as unknown as { parentId?: unknown })
              .parentId;
            if (typeof maybeParent === "string") {
              const parentId = maybeParent;
              const maybeParentName = (
                dJson as unknown as { parentName?: unknown }
              ).parentName;
              if (typeof maybeParentName === "string") pName = maybeParentName;
              else {
                const pRes = await authFetch(`/api/departments/${parentId}`);
                if (pRes.ok) {
                  const pJson = await pRes.json().catch(() => null);
                  if (
                    pJson &&
                    typeof (pJson as unknown as { name?: unknown }).name ===
                      "string"
                  ) {
                    pName = (pJson as unknown as { name: string }).name;
                  }
                }
              }
            }
          }

          setMemberCount(membersCount);
          setChildCount(childrenCount);
          setParentName(pName);
        } catch {
          // ignore fetch errors for small card
        }
      })();
      return () => {
        mounted = false;
      };
    }, [dept.id]);

    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 border hover:shadow-md transition">
        <div className="flex items-start justify-between">
          <div>
            <button onClick={onOpen} className="text-left">
              <h3 className="text-lg font-semibold text-teal-700 dark:text-teal-300">
                {dept.name}
              </h3>
            </button>
            <div className="text-sm text-gray-500 mt-1 dark:text-gray-300">
              {parentName ? `Parent: ${parentName}` : "Top-level department"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500 dark:text-gray-300">
              Members
            </div>
            <div className="text-xl font-bold text-black dark:text-gray-300">
              {memberCount ?? "—"}
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-gray-600 dark:text-gray-300">
          <div>{childCount ?? "—"} sub-departments</div>
          <div
            className="px-2 py-1 bg-gray-50 dark:bg-gray-700 rounded hover:bg-gray-500 cursor-pointer"
            onClick={onOpen}
          >
            View
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold dark:text-gray-300">
          {currentDeptName ?? "Departments"}
        </h2>
        <Guard can={currentId ? !!canCreateChildDept : !!canCreateTopLevel}>
          <button
            className="px-3 py-1 rounded bg-teal-600 text-white dark:bg-teal-600 dark:text-white"
            onClick={async () => {
              setShowForm(true);
            }}
          >
            {currentId ? "Add Child Department" : "Add Department"}
          </button>
        </Guard>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children.map((c) => (
          <DepartmentCard
            key={c.id}
            dept={c}
            onOpen={() => setCurrentId(c.id)}
          />
        ))}
      </div>

      <Guard can={!!canManageCurrent && !!currentId}>
        <div className="mt-6 p-3 border rounded">
          <h4 className="font-medium mb-2 text-gray-500 dark:text-gray-300">
            Add members
          </h4>
          <div className="grid gap-2 md:grid-cols-3 items-center">
            <div className="md:col-span-2">
              <Select
                isMulti
                classNamePrefix="react-select"
                placeholder="Select users to add"
                options={selectableUsers.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.email})`,
                }))}
                onChange={async (
                  selected: MultiValue<{ value: string; label: string }>
                ) => {
                  if (!currentId) return;
                  try {
                    // If adding as admin but a non-owner admin already exists, block unless super-admin
                    if (
                      addRole === "admin" &&
                      hasNonOwnerAdmin &&
                      !isSuperAdmin
                    ) {
                      window.alert(
                        "There is already an admin for this department."
                      );
                      return;
                    }

                    // Ensure only one admin is assigned among the new members (client-side guard).
                    let adminAssigned = hasNonOwnerAdmin;
                    for (const s of selected) {
                      let roleToSend = addRole;
                      if (addRole === "admin" && !isSuperAdmin) {
                        if (adminAssigned) {
                          // convert to editor
                          roleToSend = "editor";
                        } else {
                          adminAssigned = true;
                        }
                      }
                      const res = await authFetch(
                        `/api/departments/${currentId}/members`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            userId: s.value,
                            role: roleToSend,
                          }),
                        }
                      );
                      if (!res.ok) {
                        const err = (await res
                          .json()
                          .catch(() => ({} as unknown))) as
                          | { message?: string }
                          | unknown;
                        window.alert(
                          getErrorMessage(err) || "Failed to add member"
                        );
                      }
                    }
                    const refreshed = await authFetch(
                      `/api/departments/${currentId}/members`
                    );
                    setMembers(refreshed.ok ? await refreshed.json() : []);
                  } catch {
                    // console.error(err);
                    toast.error("Failed to add members");
                  }
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Role
              </span>
              <select
                className="border rounded px-2 py-1 text-sm dark:bg-gray-700 dark:text-gray-300"
                value={addRole}
                onChange={(e) =>
                  setAddRole(e.target.value as "admin" | "editor" | "viewer")
                }
              >
                {/* Do not allow creating owner via this form. Only allow admin if there is no existing non-owner admin or caller is super-admin */}
                {!hasNonOwnerAdmin || isSuperAdmin ? (
                  <option value="admin">admin</option>
                ) : (
                  <option value="admin" disabled>
                    admin (already assigned)
                  </option>
                )}
                <option value="editor">editor</option>
                <option value="viewer">viewer</option>
              </select>
            </div>
          </div>
        </div>
      </Guard>

      {/* Current Members List */}
      {currentId && members.length > 0 && (
        <div className="mt-6 p-4 border rounded-lg">
          <h4 className="font-medium mb-4 text-lg text-gray-500 dark:text-gray-300">
            Department Members
          </h4>

          {/* Owner Section */}
          {members
            .filter((m) => m.role === "owner")
            .map((member) => (
              <div
                key={member.user.id}
                className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-700 rounded-lg mb-2"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    {member.user.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-300">
                      {member.user.name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {member.user.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="px-3 py-1 bg-blue-600 text-white text-sm font-medium rounded-full">
                    Owner
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-300">
                    (Department Creator)
                  </span>
                </div>
              </div>
            ))}

          {/* Other Members Section */}
          {otherMembers.length > 0 && (
            <div className="space-y-2">
              <h5 className="font-medium text-gray-700 mt-4 mb-2 dark:text-gray-300">
                Members
              </h5>
              {otherMembers.map((member) => (
                <div
                  key={member.user.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                      {member.user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-300">
                        {member.user.name}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">
                        {member.user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    {/* Role Badge/Selector */}
                    <div className="flex items-center space-x-2">
                      {canManageCurrent ? (
                        <select
                          value={member.role}
                          disabled={
                            memberActionLoading === `role-${member.user.id}`
                          }
                          onChange={async (e) => {
                            const newRole = e.target.value as
                              | "admin"
                              | "editor"
                              | "viewer";
                            setMemberActionLoading(`role-${member.user.id}`);
                            try {
                              // Check if trying to assign admin when one already exists
                              if (
                                newRole === "admin" &&
                                hasNonOwnerAdmin &&
                                member.role !== "admin" &&
                                !isSuperAdmin
                              ) {
                                window.alert(
                                  "There is already an admin for this department."
                                );
                                return;
                              }

                              const res = await authFetch(
                                `/api/departments/${currentId}/members`,
                                {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    userId: member.user.id,
                                    role: newRole,
                                  }),
                                }
                              );

                              if (!res.ok) {
                                const err = await res.json().catch(() => ({}));
                                window.alert(
                                  getErrorMessage(err) ||
                                    "Failed to update role"
                                );
                                return;
                              }

                              // Refresh members list
                              const refreshed = await authFetch(
                                `/api/departments/${currentId}/members`
                              );
                              setMembers(
                                refreshed.ok ? await refreshed.json() : []
                              );
                            } catch {
                              // console.error("Error updating role:", err);
                              toast.error("Failed to update member role");
                            } finally {
                              setMemberActionLoading(null);
                            }
                          }}
                          className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {/* Only show admin option if no admin exists or this member is already admin or user is super admin */}
                          {(!hasNonOwnerAdmin ||
                            member.role === "admin" ||
                            isSuperAdmin) && (
                            <option value="admin">Admin</option>
                          )}
                          <option value="editor">Editor</option>
                          <option value="viewer">Viewer</option>
                        </select>
                      ) : (
                        <span
                          className={`px-3 py-1 text-sm font-medium rounded-full ${
                            member.role === "admin"
                              ? "bg-orange-100 text-orange-800"
                              : member.role === "editor"
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {member.role.charAt(0).toUpperCase() +
                            member.role.slice(1)}
                        </span>
                      )}

                      {/* Loading indicator for role change */}
                      {memberActionLoading === `role-${member.user.id}` && (
                        <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      )}
                    </div>

                    {/* Remove Member Button */}
                    {canManageCurrent && (
                      <button
                        disabled={
                          memberActionLoading === `remove-${member.user.id}`
                        }
                        onClick={async () => {
                          if (
                            !window.confirm(
                              `Remove ${member.user.name} from this department?`
                            )
                          ) {
                            return;
                          }

                          setMemberActionLoading(`remove-${member.user.id}`);
                          try {
                            const res = await authFetch(
                              `/api/departments/${currentId}/members/${member.user.id}`,
                              { method: "DELETE" }
                            );

                            if (!res.ok) {
                              const err = await res.json().catch(() => ({}));
                              toast.error(
                                getErrorMessage(err) ||
                                  "Failed to remove member"
                              );
                              return;
                            }

                            // Refresh members list
                            const refreshed = await authFetch(
                              `/api/departments/${currentId}/members`
                            );
                            setMembers(
                              refreshed.ok ? await refreshed.json() : []
                            );
                          } catch {
                            // console.error("Error removing member:", err);
                            toast.error("Failed to remove member");
                          } finally {
                            setMemberActionLoading(null);
                          }
                        }}
                        className="p-1 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Remove member"
                      >
                        {memberActionLoading === `remove-${member.user.id}` ? (
                          <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {otherMembers.length === 0 && (
            <div className="text-center py-6 text-gray-500 dark:text-gray-300">
              <p>No members added yet.</p>
              {canManageCurrent && (
                <p className="text-sm mt-1">
                  Use the "Add members" section above to invite users to this
                  department.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Navigation/Breadcrumb */}
      {currentId && (
        <div className="mt-6 flex items-center space-x-2 text-sm">
          <button
            onClick={() => setCurrentId(null)}
            className="text-teal-600 hover:text-teal-800 underline dark:text-teal-300 dark:hover:text-teal-500"
          >
            ← Back to Departments
          </button>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="rounded shadow max-w-2xl w-full p-4">
            <DepartmentForm
              users={allUsers}
              title={
                currentId ? "Create Child Department" : "Create Department"
              }
              submitButtonText={currentId ? "Create Child" : "Create"}
              onCancel={() => setShowForm(false)}
              onSave={async (values: DepartmentFormInput) => {
                if (!values.name.trim()) return;
                let createdId: string | null = null;
                if (!currentId) {
                  const r = await authFetch(`/api/departments`, {
                    method: "POST",
                    body: JSON.stringify({ name: values.name.trim() }),
                  });
                  const created = r.ok ? await r.json() : null;
                  createdId = created?.id || null;
                  const listR = await authFetch(`/api/departments/accessible`);
                  setChildren(listR.ok ? await listR.json() : []);
                } else {
                  const r = await authFetch(
                    `/api/departments/${currentId}/children`,
                    {
                      method: "POST",
                      body: JSON.stringify({ name: values.name.trim() }),
                    }
                  );
                  const created = r.ok ? await r.json() : null;
                  createdId = created?.id || null;
                  const listR = await authFetch(
                    `/api/departments/${currentId}/children`
                  );
                  setChildren(listR.ok ? await listR.json() : []);
                }
                if (createdId && values.members.length > 0) {
                  for (const userId of values.members) {
                    await authFetch(`/api/departments/${createdId}/members`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ userId, role: values.role }),
                    });
                  }
                }
                setShowForm(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
