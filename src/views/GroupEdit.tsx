import React, { useEffect, useState } from "react";
import Select, { MultiValue } from "react-select";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Group, User } from "../types";
import PageLoader from "../components/Common/PageLoader";
import toast from "react-hot-toast";
import { Input, Button, Select as AntSelect } from "antd";
import { FormSheet } from "../components/Common/FormSheet";
import { FormGrid, FormField } from "../components/Common/FormFields";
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

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api.get("/api/users"),
      id ? api.get(`/api/groups/${id}`) : Promise.resolve({ data: null }),
    ])
      .then(([uRes, gRes]) => {
        if (!mounted) return;
        const fetchedUsers: User[] = uRes.data || [];
        console.log("Fetched users:", fetchedUsers);
        setUsers(fetchedUsers);
        if (gRes && gRes.data) {
          const grp = gRes.data as Group;
          grp.users = Array.isArray(grp.users) ? (grp.users as User[]) : [];
          setGroup(grp);
        }
      })
      .catch((err) => {
        console.error("Error fetching data:", err);
        toast.error("Failed to load data");
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <PageLoader />;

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
      <Button
        type="primary"
        onClick={handleSave}
        disabled={saving}
        loading={saving}
      >
        Save
      </Button>
      <Button
        onClick={() => navigate(-1)}
      >
        Discard
      </Button>
      {id && (
        <Button
          type="default"
          onClick={handleDelete}
          className="hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300"
        >
          Delete
        </Button>
      )}
    </div>
  );

  return (
    <FormSheet title={id ? "Edit Group" : "New Group"} actions={actions}>
      <div className="p-6">
        <FormGrid>
          <FormField label="Group Name" labelClassName="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
            <Input
              value={group.name}
              onChange={(e) => setGroup({ ...group, name: e.target.value })}
              placeholder="e.g. Executive Board"
            />
          </FormField>
          <FormField label="Group Type" labelClassName="text-[12px] font-bold text-slate-400 uppercase tracking-widest">
            <AntSelect
              value={group.type || undefined}
              onChange={(value) => setGroup({ ...group, type: value })}
              placeholder="Select group type"
              className="w-full"
              options={[
                { value: "general", label: "General" },
                { value: "admin", label: "Admin" },
                { value: "management", label: "Management" },
                { value: "department", label: "Department" },
                { value: "project", label: "Project" },
                { value: "committee", label: "Committee" },
              ]}
            />
          </FormField>
        </FormGrid>

        <div className="mt-6">
          <FormField label="Description" labelClassName="text-[12px] font-bold text-slate-400 uppercase tracking-widest" stacked={true}>
            <Input.TextArea
              value={group.description || ""}
              onChange={(e) => setGroup({ ...group, description: e.target.value })}
              placeholder="Brief description of the group's purpose and responsibilities"
              rows={4}
            />
          </FormField>
        </div>

        <div className="mt-6 w-full bg-[var(--theme-surface)] dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-[6px] p-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 uppercase tracking-wider">
            Members
          </h3>
          <FormField label="Assign Members" labelClassName="text-[12px] font-bold text-slate-400 uppercase tracking-widest" stacked={true}>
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
            menuPortalTarget={document.body}
            menuShouldBlockScroll={false}
            styles={{
              control: (base) => ({
                ...base,
                width: "100%",
                border: "1px solid var(--border-input)",
                borderRadius: "4px",
                boxShadow: "none",
                backgroundColor: "transparent",
                "&:hover": {
                  borderColor: "var(--color-primary)",
                },
              }),
              menuPortal: (base) => ({
                ...base,
                zIndex: 9999,
              }),
            }}
            formatOptionLabel={(opt) => (
              <div className="flex items-center">
                {opt.avatar ? (
                  <img
                    src={getAvatarUrl(opt.avatar)}
                    alt={opt.label}
                    className="h-6 w-6 rounded-full object-cover mr-3"
                  />
                ) : (
                  <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center mr-3 text-blue-600 text-xs font-bold">
                    {getInitials(opt.label)}
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{opt.label}</span>
                  <span className="text-xs text-gray-500">{opt.email}</span>
                </div>
              </div>
            )}
          />
        </FormField>
      </div>
      </div>
    </FormSheet>
  );
}
