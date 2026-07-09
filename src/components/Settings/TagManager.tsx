import React, { useState, useEffect } from "react";
import { Tag } from "../../types";
import { authFetch } from "../../services/api";
import { Button, Input, Modal, ColorPicker } from "antd";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";

interface TagManagerProps {
  onTagSelect?: (tagId: string) => void;
  selectedTagIds?: string[];
  multiSelect?: boolean;
}

export const TagManager: React.FC<TagManagerProps> = ({
  onTagSelect,
  selectedTagIds = [],
  multiSelect = false,
}) => {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", color: "#6b7280" });

  useEffect(() => {
    fetchTags();
  }, []);

  const fetchTags = async () => {
    try {
      const res = await authFetch("/api/tags");
      if (res.ok) {
        const data = await res.json();
        setTags(data);
      }
    } catch (error) {
      console.error("Failed to fetch tags:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!formData.name.trim()) return;
    try {
      const res = await authFetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success("Tag created");
        setFormData({ name: "", color: "#6b7280" });
        setIsModalOpen(false);
        fetchTags();
      } else {
        toast.error("Failed to create tag");
      }
    } catch (error) {
      toast.error("Failed to create tag");
    }
  };

  const handleUpdate = async () => {
    if (!editingTag || !formData.name.trim()) return;
    try {
      const res = await authFetch(`/api/tags/${editingTag.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success("Tag updated");
        setEditingTag(null);
        setIsModalOpen(false);
        setFormData({ name: "", color: "#6b7280" });
        fetchTags();
      } else {
        toast.error("Failed to update tag");
      }
    } catch (error) {
      toast.error("Failed to update tag");
    }
  };

  const handleDelete = async (tagId: string) => {
    if (!confirm("Are you sure you want to delete this tag?")) return;
    try {
      const res = await authFetch(`/api/tags/${tagId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Tag deleted");
        fetchTags();
      } else {
        toast.error("Failed to delete tag");
      }
    } catch (error) {
      toast.error("Failed to delete tag");
    }
  };

  const openCreateModal = () => {
    setEditingTag(null);
    setFormData({ name: "", color: "#6b7280" });
    setIsModalOpen(true);
  };

  const openEditModal = (tag: Tag) => {
    setEditingTag(tag);
    setFormData({ name: tag.name, color: tag.color });
    setIsModalOpen(true);
  };

  const handleTagClick = (tag: Tag) => {
    if (onTagSelect) {
      onTagSelect(tag.id);
    }
  };

  const isSelected = (tagId: string) => selectedTagIds.includes(tagId);

  if (loading) {
    return <div className="text-xs text-slate-400">Loading tags...</div>;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Tags ({tags.length})
        </h3>
        <Button
          type="primary"
          size="small"
          icon={<Plus className="w-3 h-3" />}
          onClick={openCreateModal}
          className="text-[10px]"
        >
          Add Tag
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <div
            key={tag.id}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-[4px] border transition-all ${
              isSelected(tag.id)
                ? "ring-2 ring-offset-1 ring-[var(--color-primary)]"
                : "hover:shadow-sm"
            }`}
            style={{
              backgroundColor: `${tag.color}20`,
              borderColor: tag.color,
            }}
          >
            <span
              className="text-[11px] font-semibold cursor-pointer"
              style={{ color: tag.color }}
              onClick={() => handleTagClick(tag)}
            >
              {tag.name}
            </span>
            <div className="flex items-center gap-1 ml-1">
              <button
                onClick={() => openEditModal(tag)}
                className="p-0.5 hover:bg-black/5 rounded transition-colors"
                title="Edit tag"
              >
                <Edit2 className="w-3 h-3 text-slate-400" />
              </button>
              <button
                onClick={() => handleDelete(tag.id)}
                className="p-0.5 hover:bg-black/5 rounded transition-colors"
                title="Delete tag"
              >
                <Trash2 className="w-3 h-3 text-slate-400" />
              </button>
            </div>
          </div>
        ))}
        {tags.length === 0 && (
          <div className="text-xs text-slate-400 italic">No tags created yet</div>
        )}
      </div>

      <Modal
        title={editingTag ? "Edit Tag" : "Create Tag"}
        open={isModalOpen}
        onOk={editingTag ? handleUpdate : handleCreate}
        onCancel={() => {
          setIsModalOpen(false);
          setEditingTag(null);
          setFormData({ name: "", color: "#6b7280" });
        }}
        okText={editingTag ? "Update" : "Create"}
        size="small"
      >
        <div className="space-y-3 pt-2">
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Name
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. High Priority"
              size="small"
            />
          </div>
          <div>
            <label className="text-[10px] font-medium text-slate-500 uppercase tracking-wider mb-1 block">
              Color
            </label>
            <ColorPicker
              value={formData.color}
              onChange={(color) => setFormData({ ...formData, color: color.toHexString() })}
              showText
              size="small"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
