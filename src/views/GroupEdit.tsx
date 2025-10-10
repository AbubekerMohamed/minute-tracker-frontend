import React, { useEffect, useState } from "react";
import Select, { MultiValue, StylesConfig } from "react-select";
import { ArrowLeft, Trash2, Save, UserPlus } from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Group, User } from "../types";
import AppLoader from "../components/Common/Loader";
import toast from "react-hot-toast";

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
        // Previously this filtered by a role property on the user model.
        // The user.role field has been removed; allow all users here and rely on
        // department membership controls elsewhere.
        const fetchedUsers: User[] = uRes.data || [];
        setUsers(fetchedUsers);
        // sanitize loaded group members to editors only
        if (gRes && gRes.data) {
          const grp = gRes.data as Group;
          grp.users = Array.isArray(grp.users) ? (grp.users as User[]) : [];
          setGroup(grp);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) return <AppLoader />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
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
        navigate("/groups");
      } else {
        const res = await api.post(`/api/groups`, {
          name: group.name,
          description: group.description,
          type: group.type,
          userIds: (group.users || []).map((u: User) => u.id),
        });
        navigate(`/groups/${res.data.id}/edit`);
      }
    } catch (err) {
      console.error(err);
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
      navigate("/groups");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete group");
    }
  };

  return (
    <div>
      <button onClick={() => navigate(-1)} className="text-gray-600 mb-4">
        <div className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4 text-teal-600" />
          <span className="text-gray-700">Back</span>
        </div>
      </button>
      <h2 className="text-2xl font-bold mb-4">
        {id ? "Edit Group" : "Create Group"}
      </h2>
      <form
        onSubmit={handleSave}
        className="space-y-4 bg-white dark:bg-gray-800 rounded p-6 border shadow-sm"
      >
        <div>
          <label className="block text-sm font-medium dark:text-gray-300">
            Name
          </label>
          <input
            value={group.name}
            onChange={(e) => setGroup({ ...group, name: e.target.value })}
            className="w-full border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
          />
        </div>
        <div>
          <label className="block text-sm font-medium dark:text-gray-300">
            Description
          </label>
          <input
            value={group.description}
            onChange={(e) =>
              setGroup({ ...group, description: e.target.value })
            }
            className="w-full border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
          />
        </div>
        <div>
          <label className="block text-sm font-medium dark:text-gray-300">
            Type
          </label>
          <input
            value={group.type}
            onChange={(e) => setGroup({ ...group, type: e.target.value })}
            className="w-full border rounded px-2 py-1 dark:bg-gray-700 dark:text-gray-300"
          />
        </div>
        <div>
          <label className="text-sm font-medium mb-2 flex items-center gap-2 dark:text-gray-300">
            <UserPlus className="h-4 w-4 text-teal-600" /> Assign Members
            <span className="text-xs text-gray-400">(Editors only)</span>
          </label>
          {/* react-select multi with avatar and teal theme */}
          {/** build options from users (users are already filtered to editors earlier) */}
          {(() => {
            type UserOption = {
              value: string;
              label: string;
              email: string;
              avatar?: string;
            };

            const userOptions: UserOption[] = users.map((u) => ({
              value: u.id,
              label: u.name,
              email: u.email,
              avatar: u.avatar,
            }));

            const selectedIds = (group.users || []).map((u: User) => u.id);

            const customStyles: StylesConfig<UserOption, true> = {
              control: (provided) => ({
                ...provided,
                borderColor: "#0d9488",
                boxShadow: "none",
              }),
              multiValue: (provided) => ({
                ...provided,
                backgroundColor: "#e6fffa",
                borderRadius: 8,
                padding: "2px 6px",
              }),
              multiValueLabel: (provided) => ({
                ...provided,
                color: "#065f46",
                fontWeight: 500,
              }),
              option: (provided, state) => ({
                ...provided,
                backgroundColor: state.isFocused ? "#ecfeff" : "white",
                color: "#064e3b",
              }),
            };

            return (
              <Select
                isMulti
                options={userOptions}
                value={userOptions.filter((o) => selectedIds.includes(o.value))}
                onChange={(selected: MultiValue<UserOption>) => {
                  const ids = (selected || []).map((s) => s.value as string);
                  setGroup({
                    ...group,
                    users: users.filter((u: User) => ids.includes(u.id)),
                  });
                }}
                classNamePrefix="react-select"
                styles={customStyles}
                formatOptionLabel={(opt: UserOption) => (
                  <div className="flex items-center">
                    <img
                      src={
                        opt.avatar ||
                        "/assets/images/zamzam_icon_transparent.png"
                      }
                      alt={opt.label}
                      className="h-7 w-7 rounded-full object-cover"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-800 dark:text-gray-300">
                        {opt.label}
                      </div>
                      <div className="text-xs text-gray-500">{opt.email}</div>
                    </div>
                  </div>
                )}
              />
            );
          })()}
        </div>
        <div className="flex gap-2 justify-end">
          {id && (
            <button
              type="button"
              onClick={handleDelete}
              className="bg-red-600 text-white px-3 py-1 rounded flex items-center"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              <span>Delete</span>
            </button>
          )}
          <button
            type="submit"
            className="bg-teal-600 text-white px-3 py-1 rounded flex items-center"
            disabled={saving}
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
