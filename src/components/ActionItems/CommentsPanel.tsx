import React, { useEffect, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Send, Trash2, Edit2, Check, X } from "lucide-react";
import { authFetch } from "../../services/api";
import { useAuth } from "../../hooks/useAuth";
import { getAvatarUrl } from "../../services/appwrite";
import { UserAvatar } from "../Common/UserAvatar";
import { toast } from "react-hot-toast";

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string; avatar?: string };
}

interface CommentsPanelProps {
  actionItemId: string;
}

export const CommentsPanel: React.FC<CommentsPanelProps> = ({
  actionItemId,
}) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!actionItemId) return;
    setLoading(true);
    authFetch(`/api/action-items/${actionItemId}/comments`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setComments(Array.isArray(data) ? data : []))
      .catch(() => setComments([]))
      .finally(() => setLoading(false));
  }, [actionItemId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments.length]);

  // ── Submit new comment — no form, pure button handler ──────────────────────
  const handleSubmit = async () => {
    if (!newComment.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await authFetch(
        `/api/action-items/${actionItemId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: newComment.trim() }),
        },
      );
      if (res.ok) {
        const created = await res.json();
        setComments((prev) => [...prev, created]);
        setNewComment("");
        inputRef.current?.focus();
      } else {
        toast.error("Failed to post comment");
      }
    } catch {
      toast.error("Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (id: string) => {
    if (!editContent.trim()) return;
    try {
      const res = await authFetch(
        `/api/action-items/${actionItemId}/comments/${id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: editContent.trim() }),
        },
      );
      if (res.ok) {
        const updated = await res.json();
        setComments((prev) => prev.map((c) => (c.id === id ? updated : c)));
        setEditingId(null);
      } else {
        toast.error("Failed to update comment");
      }
    } catch {
      toast.error("Failed to update comment");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      const res = await authFetch(
        `/api/action-items/${actionItemId}/comments/${id}`,
        { method: "DELETE" },
      );
      if (res.ok || res.status === 204) {
        setComments((prev) => prev.filter((c) => c.id !== id));
      } else {
        toast.error("Failed to delete comment");
      }
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  const isSuperAdmin = Boolean((user as any)?.isSuperAdmin);

  return (
    <div className="flex flex-col h-full">
      <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
        <span>Activity &amp; Comments</span>
        <span className="bg-slate-100 dark:bg-slate-700 text-slate-500 px-1.5 py-0.5 rounded-full text-[9px]">
          {comments.length}
        </span>
      </h4>

      {/* Comment list */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-80 custom-scrollbar">
        {loading ? (
          <div className="text-[12px] text-slate-400 py-4 text-center">
            Loading...
          </div>
        ) : comments.length === 0 ? (
          <div className="text-[12px] text-slate-400 py-6 text-center">
            No comments yet. Be the first to add an update.
          </div>
        ) : (
          comments.map((c) => (
            <div
              key={c.id}
              className="flex gap-2.5 group animate-in fade-in duration-200"
            >
              <UserAvatar
                name={c.author.name}
                avatar={
                  c.author.avatar ? getAvatarUrl(c.author.avatar) : undefined
                }
                size="xs"
                className="flex-shrink-0 mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2 mb-0.5">
                  <span className="text-[12px] font-bold text-slate-700 dark:text-slate-200">
                    {c.author.name}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatDistanceToNow(new Date(c.createdAt), {
                      addSuffix: true,
                    })}
                    {c.updatedAt !== c.createdAt && " (edited)"}
                  </span>
                </div>

                {editingId === c.id ? (
                  <div className="flex gap-1.5 mt-1">
                    <input
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="flex-1 text-[12px] px-2 py-1 border border-[var(--color-primary)] rounded-[4px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleEdit(c.id);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleEdit(c.id)}
                      className="p-1 text-emerald-500 hover:text-emerald-600"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-1 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <p className="text-[12px] text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                    {c.content}
                  </p>
                )}
              </div>

              {(c.author.id === user?.id || isSuperAdmin) &&
                editingId !== c.id && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    {c.author.id === user?.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setEditContent(c.content);
                        }}
                        className="p-1 text-slate-300 hover:text-[var(--color-primary)] rounded"
                      >
                        <Edit2 className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="p-1 text-slate-300 hover:text-rose-500 rounded"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* ── New comment input — DIV not form, avoids nested <form> bug ───────── */}
      <div className="mt-3 flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
        <UserAvatar
          name={user?.name}
          avatar={
            (user as any)?.avatar
              ? getAvatarUrl((user as any).avatar)
              : undefined
          }
          size="xs"
          className="flex-shrink-0 mt-0.5"
        />
        <div className="flex-1 flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-[6px] px-2.5 py-1.5 focus-within:border-[var(--color-primary)] transition-colors">
          <input
            ref={inputRef}
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment or update..."
            className="flex-1 text-[12px] bg-transparent outline-none text-slate-700 dark:text-slate-200 placeholder:text-slate-400"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.stopPropagation();
                handleSubmit();
              }
            }}
          />
          <button
            type="button"
            disabled={submitting || !newComment.trim()}
            onClick={handleSubmit}
            className="p-1 text-[var(--color-primary)] hover:text-[var(--color-primary)]/80 disabled:opacity-40 transition-opacity"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
