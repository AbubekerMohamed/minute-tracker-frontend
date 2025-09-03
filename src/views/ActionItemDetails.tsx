import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { ActionItem } from "../types";
import { User, Calendar, Edit3 } from "lucide-react";
import AppLoader from "../components/Common/Loader";
import { ActionItemForm } from "../components/Forms/ActionItemForm";
import { authFetch } from "../services/api";
import { format } from "date-fns";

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

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <button onClick={() => navigate(-1)} className="mb-4 text-teal-600">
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
                console.error("Failed to update action item");
              }
            } catch (err) {
              console.error(err);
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
          <h2 className="text-2xl font-bold mb-2">{actionItem.description}</h2>

          <div className="flex items-center space-x-3 text-sm text-gray-600 mb-4">
            <div className="flex items-center space-x-1">
              <User className="h-4 w-4" />
              <span>{actionItem.assignees.map((a) => a.name).join(", ")}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Calendar className="h-4 w-4" />
              <span>{format(new Date(actionItem.deadline), "PPP p")}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2 mb-4">
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                actionItem.priority === "critical"
                  ? "bg-purple-100 text-purple-800"
                  : actionItem.priority === "high"
                  ? "bg-red-100 text-red-800"
                  : actionItem.priority === "medium"
                  ? "bg-yellow-100 text-yellow-800"
                  : "bg-green-100 text-green-800"
              }`}
            >
              {actionItem.priority}
            </span>

            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                actionItem.status === "completed"
                  ? "bg-green-100 text-green-800"
                  : actionItem.status === "in-progress"
                  ? "bg-blue-100 text-blue-800"
                  : actionItem.status === "overdue"
                  ? "bg-red-100 text-red-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {actionItem.status.replace("-", " ")}
            </span>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
              <span>Progress</span>
              <span className="font-medium">
                {Math.round(actionItem.progress)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-300 ${
                  actionItem.status === "completed"
                    ? "bg-green-600"
                    : actionItem.status === "overdue"
                    ? "bg-red-600"
                    : actionItem.progress >= 75
                    ? "bg-green-600"
                    : actionItem.progress >= 50
                    ? "bg-yellow-600"
                    : actionItem.progress >= 25
                    ? "bg-blue-600"
                    : "bg-gray-600"
                }`}
                style={{ width: `${actionItem.progress}%` }}
              ></div>
            </div>
          </div>

          {actionItem.remarks && (
            <div className="bg-gray-50 rounded-lg p-3 mb-4">
              <div className="text-sm text-gray-700">
                <span className="font-medium">Latest update: </span>
                <div
                  className="prose max-w-none mt-1"
                  dangerouslySetInnerHTML={{ __html: actionItem.remarks }}
                />
              </div>
            </div>
          )}

          {actionItem.actionTaken && (
            <div className="bg-white rounded-lg p-3 mb-4 border border-gray-100">
              <div className="text-sm text-gray-700">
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
