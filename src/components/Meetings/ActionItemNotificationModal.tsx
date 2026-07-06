import React, { useState, useEffect } from "react";
import Select, { MultiValue } from "react-select";
import { User } from "../../types";

type NotifyOption = "none" | "all" | "selected";

interface NewActionItem {
  description: string;
  assigneeIds?: string[];
  deadline?: Date | string;
  priority?: string;
}

interface ActionItemNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (notificationData: {
    notifyOption: NotifyOption;
    notifyAssignees?: string[];
  }) => void;
  newActionItems: NewActionItem[];
  allUsers: User[];
}

export const ActionItemNotificationModal: React.FC<
  ActionItemNotificationModalProps
> = ({ isOpen, onClose, onConfirm, newActionItems, allUsers }) => {
  const [notifyOption, setNotifyOption] = useState<NotifyOption>("none");
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);

  // Collect all unique assignee IDs from new action items
  const allAssigneeIds = React.useMemo(() => {
    const assigneeSet = new Set<string>();
    newActionItems.forEach((item) => {
      if (Array.isArray(item.assigneeIds) && item.assigneeIds.length > 0) {
        item.assigneeIds.forEach((id) => assigneeSet.add(id));
      }
    });
    return Array.from(assigneeSet);
  }, [newActionItems]);

  // Get user objects for assignees
  const assigneeUsers = React.useMemo(() => {
    return allUsers.filter((u) => allAssigneeIds.includes(u.id));
  }, [allUsers, allAssigneeIds]);

  // Reset selections when modal closes
  useEffect(() => {
    if (!isOpen) {
      setNotifyOption("none");
      setSelectedAssignees([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (notifyOption === "selected") {
      // Validate that at least some assignees are selected
      if (selectedAssignees.length === 0) {
        alert("Please select at least one assignee to notify.");
        return;
      }
    }

    onConfirm({
      notifyOption,
      notifyAssignees:
        notifyOption === "selected" ? selectedAssignees : undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
            Action Item Notification Options
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
            Choose how you want to notify assignees about the new action items
            in this meeting.
          </p>

          {/* Show list of new action items */}
          <div className="mb-6 p-4 bg-[#FAF9F5] dark:bg-gray-700 rounded-lg">
            <h3 className="text-sm font-medium mb-2 text-gray-900 dark:text-gray-100">
              New Action Items ({newActionItems.length}):
            </h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 dark:text-gray-300">
              {newActionItems.map((item, idx) => (
                <li key={idx}>
                  {item.description}
                  {item.assigneeIds && item.assigneeIds.length > 0 && (
                    <span className="text-gray-500 dark:text-gray-400 ml-2">
                      ({item.assigneeIds.length} assignee
                      {item.assigneeIds.length !== 1 ? "s" : ""})
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-[#FAF9F5] dark:hover:bg-gray-700">
                <input
                  type="radio"
                  name="notifyOption"
                  value="none"
                  checked={notifyOption === "none"}
                  onChange={() => setNotifyOption("none")}
                  className="w-4 h-4 text-teal-600"
                />
                <div>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    Don't notify
                  </span>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Update the meeting without sending email notifications
                  </p>
                </div>
              </label>
            </div>

            <div>
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-[#FAF9F5] dark:hover:bg-gray-700">
                <input
                  type="radio"
                  name="notifyOption"
                  value="all"
                  checked={notifyOption === "all"}
                  onChange={() => setNotifyOption("all")}
                  className="w-4 h-4 text-teal-600"
                />
                <div>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    Notify all assignees
                  </span>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Send email notifications to all assignees of new action
                    items ({allAssigneeIds.length} assignee
                    {allAssigneeIds.length !== 1 ? "s" : ""})
                  </p>
                </div>
              </label>
            </div>

            <div>
              <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-[#FAF9F5] dark:hover:bg-gray-700">
                <input
                  type="radio"
                  name="notifyOption"
                  value="selected"
                  checked={notifyOption === "selected"}
                  onChange={() => setNotifyOption("selected")}
                  className="w-4 h-4 text-teal-600"
                />
                <div>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    Notify selected assignees
                  </span>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Choose specific assignees to notify from the new action
                    items
                  </p>
                </div>
              </label>
            </div>
          </div>

          {notifyOption === "selected" && assigneeUsers.length > 0 && (
            <div className="space-y-4 mb-6 border-t pt-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-gray-100">
                  Select Assignees to Notify
                </label>
                <Select
                  isMulti
                  options={assigneeUsers.map((u) => ({
                    value: u.id,
                    label: `${u.name} (${u.email})`,
                  }))}
                  value={assigneeUsers
                    .filter((u) => selectedAssignees.includes(u.id))
                    .map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.email})`,
                    }))}
                  onChange={(
                    selected: MultiValue<{ value: string; label: string }>
                  ) => {
                    setSelectedAssignees(selected.map((s) => s.value));
                  }}
                  classNamePrefix="react-select"
                  placeholder="Select assignees to notify"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300 rounded px-4 py-2 hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="bg-teal-600 dark:bg-teal-400 dark:hover:bg-teal-500 text-white rounded px-4 py-2 hover:bg-teal-700 disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
