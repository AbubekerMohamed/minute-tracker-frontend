import { useEffect, useMemo, useState } from "react";
import Select, { MultiValue } from "react-select";
import { Guard } from "../components/Common/Guard";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import {
  DepartmentForm,
  DepartmentFormInput,
} from "../components/Departments/DepartmentForm";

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

  useEffect(() => {
    const run = async () => {
      if (!currentId) {
        // Only list departments the user can access
        const r = await authFetch(`/api/departments/accessible`);
        const data = r.ok ? await r.json() : [];
        setChildren(data);
        setMembers([]);
        return;
      }
      const [cRes, mRes] = await Promise.all([
        authFetch(`/api/departments/${currentId}/children`),
        authFetch(`/api/departments/${currentId}/members`),
      ]);
      setChildren(cRes.ok ? await cRes.json() : []);
      setMembers(mRes.ok ? await mRes.json() : []);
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

  // Owner should be listed separately and not editable
  const ownerMember = members.find((m) => m.role === "owner");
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
      <div className="bg-white rounded-lg shadow p-4 border hover:shadow-md transition">
        <div className="flex items-start justify-between">
          <div>
            <button onClick={onOpen} className="text-left">
              <h3 className="text-lg font-semibold text-blue-700">
                {dept.name}
              </h3>
            </button>
            <div className="text-sm text-gray-500 mt-1">
              {parentName ? `Parent: ${parentName}` : "Top-level department"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Members</div>
            <div className="text-xl font-bold">{memberCount ?? "—"}</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-gray-600">
          <div>{childCount ?? "—"} sub-departments</div>
          <div className="px-2 py-1 bg-gray-50 rounded">View</div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Departments</h2>
        <Guard can={currentId ? !!canManageCurrent : !!canCreateTopLevel}>
          <button
            className="px-3 py-1 rounded bg-blue-600 text-white"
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

      <h3 className="mt-6 font-medium">Members</h3>
      <ul className="mt-2 space-y-1">
        {ownerMember && (
          <li key={ownerMember.user.id} className="text-sm">
            <div className="flex items-center gap-3">
              <span className="font-medium">{ownerMember.user.name}</span>
              <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                Owner
              </span>
              {/* Owner role is not editable and cannot be removed by non-super-admins */}
            </div>
          </li>
        )}

        {otherMembers.map((m) => (
          <li key={m.user.id} className="text-sm">
            <div className="flex items-center gap-3">
              <span>{m.user.name} —</span>
              <select
                className="border rounded px-2 py-1 text-sm"
                value={m.role}
                disabled={!canManageCurrent}
                onChange={async (e) => {
                  if (!currentId) return;
                  const newRole = e.target.value as
                    | "admin"
                    | "editor"
                    | "viewer";
                  try {
                    const res = await authFetch(
                      `/api/departments/${currentId}/members/${
                        m.user.id
                      }?role=${encodeURIComponent(newRole)}`,
                      {
                        method: "PATCH",
                      }
                    );
                    if (!res.ok) {
                      const err = (await res
                        .json()
                        .catch(() => ({} as unknown))) as
                        | { message?: string }
                        | unknown;
                      window.alert(
                        getErrorMessage(err) || "Failed to change role"
                      );
                      return;
                    }
                    const refreshed = await authFetch(
                      `/api/departments/${currentId}/members`
                    );
                    setMembers(refreshed.ok ? await refreshed.json() : []);
                  } catch (err) {
                    console.error(err);
                    window.alert("Failed to change role");
                  }
                }}
              >
                {/* Only allow one non-owner admin. If a non-owner admin exists, disable admin option for others (unless super-admin). */}
                <option
                  value="admin"
                  disabled={
                    hasNonOwnerAdmin && m.role !== "admin" && !isSuperAdmin
                  }
                >
                  admin
                </option>
                <option value="editor">editor</option>
                <option value="viewer">viewer</option>
              </select>
              <button
                className="text-red-600 text-xs underline disabled:opacity-50"
                disabled={!canManageCurrent}
                onClick={async () => {
                  if (!currentId) return;
                  try {
                    const res = await authFetch(
                      `/api/departments/${currentId}/members/${m.user.id}`,
                      { method: "DELETE" }
                    );
                    if (!res.ok) {
                      const err = (await res
                        .json()
                        .catch(() => ({} as unknown))) as
                        | { message?: string }
                        | unknown;
                      window.alert(
                        getErrorMessage(err) || "Failed to remove member"
                      );
                      return;
                    }
                    const refreshed = await authFetch(
                      `/api/departments/${currentId}/members`
                    );
                    setMembers(refreshed.ok ? await refreshed.json() : []);
                  } catch (err) {
                    console.error(err);
                    window.alert("Failed to remove member");
                  }
                }}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Guard can={!!canManageCurrent && !!currentId}>
        <div className="mt-6 p-3 border rounded">
          <h4 className="font-medium mb-2">Add members</h4>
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
                  } catch (err) {
                    console.error(err);
                    window.alert("Failed to add members");
                  }
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Role</span>
              <select
                className="border rounded px-2 py-1 text-sm"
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

      {showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded shadow max-w-2xl w-full p-4">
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
