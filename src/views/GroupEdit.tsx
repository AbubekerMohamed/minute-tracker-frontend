import React, { useEffect, useState } from "react";
import Select, { MultiValue } from "react-select";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Group, User } from "../types";
import AppLoader from "../components/Common/Loader";
import toast from "react-hot-toast";
import { FormSheet } from "../components/Common/FormSheet";
import { FormGrid, FormField, MinimalInput } from "../components/Common/FormFields";
import { getAvatarUrl } from "../services/appwrite";

export default function GroupEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [group, setGroup] = useState<Partial<Group>>({
    name: "",
    description: "",
    type: "",
    users: [] as User[],
  });
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.get("/api/users"),
      id ? api.get(`/api/groups/${id}`) : Promise.resolve({ data: null }),
    ])
      .then(([uRes, gRes]) => {
        if (!mounted) return;
        const fetchedUsers: User[] = uRes.data || [];
        setUsers(fetchedUsers);
        if (gRes && gRes.data) {
          const grp = gRes.data as Group;
          grp.users = Array.isArray(grp.users) ? (grp.users as User[]) : [];
          setGroup(grp);
        }
      })
      .catch(() => {})
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <AppLoader />;

  const handleSave = async () => {
    setSaving(true);
    try {
      if (id) {
        const res = await api.put(`/api/groups/${id}`, {
          name: group.name,
          description: group.description,
          type: group.type,
          userIds: (group.users || []).map((u: User) => u.id),
        });
        setGroup(res.data);
        toast.success("Group updated");
        navigate("/groups");
      } else {
        const res = await api.post(`/api/groups`, {
          name: group.name,
          description: group.description,
          type: group.type,
          userIds: (group.users || []).map((u: User) => u.id),
        });
        toast.success("Group created");
        navigate(`/groups/${res.data.id}/edit`);
      }
    } catch {
      toast.error("Failed to save group");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (!confirm("Delete this group?")) return;
    try {
      await api.delete(`/api/groups/${id}`);
      toast.success("Group deleted");
      navigate("/groups");
    } catch {
      toast.error("Failed to delete group");
    }
  };

  const actions = (
    <div className="flex gap-2">
      <button
        onClick={handleSave}
        disabled={saving}
        className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded font-medium hover:opacity-90 disabled:opacity-50 text-sm"
      >
        {saving ? "Saving..." : "Save"}
      </button>
      <button
        onClick={() => navigate(-1)}
        className="px-4 py-1.5 bg-[var(--theme-surface)] dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-300 dark:border-gray-600 rounded font-medium hover:bg-[#FAF9F5] dark:hover:bg-gray-600 transition-colors text-sm"
      >
        Discard
      </button>
      {id && (
        <button
          onClick={handleDelete}
          className="px-4 py-1.5 bg-[var(--theme-surface)] text-red-600 border border-red-200 rounded font-medium hover:bg-red-50 transition-colors text-sm ml-4"
        >
          Delete
        </button>
      )}
    </div>
  );

  return (
    <FormSheet title={id ? "Edit Group" : "New Group"} actions={actions}>
      <FormGrid>
        <FormField label="Group Name">
          <MinimalInput
            value={group.name}
            onChange={(e) => setGroup({ ...group, name: e.target.value })}
            placeholder="e.g. Executive Board"
          />
        </FormField>
        <FormField label="Group Type">
          <MinimalInput
            value={group.type}
            onChange={(e) => setGroup({ ...group, type: e.target.value })}
            placeholder="e.g. management"
          />
        </FormField>
      </FormGrid>
      
      <div className="mt-8">
        <FormField label="Description">
          <MinimalInput
            value={group.description || ""}
            onChange={(e) => setGroup({ ...group, description: e.target.value })}
            placeholder="Brief description of the group"
          />
        </FormField>
      </div>

      <div className="mt-12">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6 border-b border-[var(--border-input)] pb-2">
          Members
        </h3>
        <FormField label="Assign Members">
          <Select
            isMulti
            options={users.map((u) => ({
              value: u.id,
              label: u.name,
              email: u.email,
              avatar: u.avatar,
            }))}
            value={(group.users || []).map((u: User) => ({
              value: u.id,
              label: u.name,
              email: u.email,
              avatar: u.avatar,
            }))}
            onChange={(selected) => {
              const ids = (selected || []).map((s) => s.value);
              setGroup({
                ...group,
                users: users.filter((u: User) => ids.includes(u.id)),
              });
            }}
            styles={{
              control: (base) => ({
                ...base,
                border: "none",
                borderBottom: "1px solid var(--border-input)",
                borderRadius: 0,
                boxShadow: "none",
                backgroundColor: "transparent",
                "&:hover": {
                  borderBottom: "1px solid var(--color-primary)",
                },
              }),
            }}
            formatOptionLabel={(opt) => (
              <div className="flex items-center">
                <img
                  src={getAvatarUrl(opt.avatar) || "/assets/images/zamzam_icon_transparent.png"}
                  alt={opt.label}
                  className="h-6 w-6 rounded-full object-cover mr-3"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{opt.label}</span>
                  <span className="text-xs text-gray-500">{opt.email}</span>
                </div>
              </div>
            )}
          />
        </FormField>
      </div>
    </FormSheet>
  );
}
