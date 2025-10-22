import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ActionItem } from "../types";
import { User, Calendar, Edit3, Tag, Gauge, ListTodo } from "lucide-react";
import AppLoader from "../components/Common/Loader";
import { ActionItemForm } from "../components/Forms/ActionItemForm";
import { authFetch } from "../services/api";
import { format } from "date-fns";
import { toast } from "react-hot-toast";

export const ActionItemDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [actionItem, setActionItem] = useState<ActionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!id) return;
    authFetch(`/api/action-items/${id}`)
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => setActionItem(data))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    // if URL has ?edit=1 or ?edit=true start in edit mode
    const e = searchParams.get("edit");
    setEditing(e === "1" || e === "true");
  }, [searchParams]);

  if (loading) return <AppLoader />;
  if (!actionItem) return <div className="p-8">Not found</div>;

  const progressRaw = Number(actionItem.progress ?? 0);
  let progressPercent =
    progressRaw <= 1 ? Math.round(progressRaw * 100) : Math.round(progressRaw);
  if (progressPercent < 0) progressPercent = 0;
  if (progressPercent > 100) progressPercent = 100;

  return (
    <div className="p-8 max-w-3xl mx-auto bg-white dark:bg-gray-800">
      <button
        onClick={() => navigate("/actions")}
        className="mb-4 text-teal-600"
      >
        Back
      </button>
      {editing ? (
        <ActionItemForm
          actionItem={actionItem}
          onSave={async (payload) => {
            try {
              const res = await authFetch(
                `/api/action-items/${actionItem.id}`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                }
              );
              if (res.ok) {
                const updated = await res.json();
                setActionItem(updated);
              } else {
                toast.error("Failed to update action item");
                // console.error("Failed to update action item");
              }
            } catch {
              toast.error("Failed to update action item");
              // console.error(err);
            } finally {
              setEditing(false);
              // remove edit param from URL
              navigate(`/actions/${actionItem.id}`);
            }
          }}
          onCancel={() => {
            setEditing(false);
            navigate(`/actions/${actionItem.id}`);
          }}
        />
      ) : (
        <div>
          <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-gray-50">
            {actionItem.description}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-700 dark:text-gray-300 mb-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-teal-600" />
              <span>{actionItem.assignees.map((a) => a.name).join(", ")}</span>
            </div>
            <div className="flex items-center gap-2 sm:justify-end">
              <Calendar className="h-4 w-4 text-teal-600" />
              <span>{format(new Date(actionItem.deadline), "PPP p")}</span>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 mb-4">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200">
              <Tag className="h-3 w-3" /> {actionItem.priority}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium border ${
                actionItem.status === "completed"
                  ? "bg-green-50 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-100 dark:border-green-700"
                  : actionItem.status === "in-progress"
                  ? "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-100 dark:border-blue-700"
                  : actionItem.status === "overdue"
                  ? "bg-red-50 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-100 dark:border-red-700"
                  : "bg-gray-50 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700"
              }`}
            >
              <span className="inline-flex items-center justify-center mr-2 py-1 text-xs font-medium">
                <ListTodo className="h-3 w-3" />
              </span>

              {actionItem.status.replace("-", " ")}
            </span>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300 mb-2">
              <span className="inline-flex items-center gap-2">
                <Gauge className="h-4 w-4 text-teal-600" /> Progress
              </span>
              <span className="font-medium">{progressPercent}%</span>
            </div>
            <div className="w-full bg-teal-50 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  actionItem.status === "completed"
                    ? "bg-green-600"
                    : actionItem.status === "overdue"
                    ? "bg-red-600"
                    : progressPercent >= 75
                    ? "bg-green-600"
                    : progressPercent >= 50
                    ? "bg-yellow-600"
                    : progressPercent >= 25
                    ? "bg-blue-600"
                    : "bg-gray-600"
                }`}
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>

          {actionItem.remarks && (
            <div className="bg-blue-50 dark:bg-gray-800 rounded-lg p-4 mb-4 border border-blue-100">
              <div className="text-sm text-gray-700 dark:text-gray-300">
                <span className="font-medium">Latest update: </span>
                <div
                  className="prose max-w-none mt-1"
                  dangerouslySetInnerHTML={{ __html: actionItem.remarks }}
                />
              </div>
            </div>
          )}

          {actionItem.actionTaken && (
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4 mb-4 border border-gray-100">
              <div className="text-sm text-gray-700 dark:text-gray-300">
                <span className="font-medium">Action taken: </span>
                <div
                  className="prose max-w-none mt-1"
                  dangerouslySetInnerHTML={{ __html: actionItem.actionTaken }}
                />
              </div>
            </div>
          )}

          <div className="text-sm text-gray-500 mb-4">
            <div>Created by: {actionItem.createdBy?.name}</div>
            <div>
              Created: {format(new Date(actionItem.createdAt), "PPP p")}
            </div>
            <div>
              Updated: {format(new Date(actionItem.updatedAt), "PPP p")}
            </div>
          </div>

          {actionItem.isRolledOver && (
            <div className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
              Rolled over from previous meeting
            </div>
          )}

          <div className="mt-6">
            <button
              onClick={() => navigate(`/actions/${actionItem.id}/edit`)}
              className="mt-4 px-4 py-2 bg-teal-600 text-white rounded-lg inline-flex items-center gap-2"
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
