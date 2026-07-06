import React, { useState, useEffect } from "react";
import Select, { MultiValue } from "react-select";
import { User, Group } from "../../types";
import { authFetch } from "../../services/api";

type NotifyOption = "none" | "all" | "selected";

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (notificationData: {
    notifyOption: NotifyOption;
    notifyAttendees?: string[];
    notifyGuestAttendees?: string[];
    notifyGroupMemberIds?: string[];
  }) => void;
  attendees: string[];
  guestAttendees: string[];
  groupIds: string[];
  allUsers: User[];
  allGuestUsers: User[];
  groups: Group[];
}

export const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  attendees,
  guestAttendees,
  groupIds,
  allUsers,
  allGuestUsers,
  groups,
}) => {
  const [notifyOption, setNotifyOption] = useState<NotifyOption>("none");
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);
  const [selectedGuestAttendees, setSelectedGuestAttendees] = useState<
    string[]
  >([]);
  const [selectedGroupMemberIds, setSelectedGroupMemberIds] = useState<
    string[]
  >([]);
  const [groupMembers, setGroupMembers] = useState<User[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  // Fetch group members when groups are selected and modal is in "selected" mode
  useEffect(() => {
    if (!isOpen || notifyOption !== "selected" || groupIds.length === 0) {
      setGroupMembers([]);
      return;
    }

    const fetchGroupMembers = async () => {
      setLoadingGroups(true);
      try {
        const memberSet = new Set<string>();

        // Fetch details for each selected group
        await Promise.all(
          groupIds.map(async (groupId) => {
            try {
              const res = await authFetch(`/api/groups/${groupId}`);
              if (res.ok) {
                const group: Group = await res.json();
                if (group.users && Array.isArray(group.users)) {
                  group.users.forEach((user) => memberSet.add(user.id));
                }
              }
            } catch (err) {
              console.error(`Error fetching group ${groupId}:`, err);
            }
          })
        );

        // Convert set to array and fetch full user details
        const memberIds = Array.from(memberSet);
        if (memberIds.length > 0) {
          try {
            const usersRes = await authFetch("/api/users");
            if (usersRes.ok) {
              const allSystemUsers: User[] = await usersRes.json();
              const members = allSystemUsers.filter((u) =>
                memberIds.includes(u.id)
              );
              setGroupMembers(members);
            }
          } catch (err) {
            console.error("Error fetching users:", err);
          }
        } else {
          setGroupMembers([]);
        }
      } catch (err) {
        console.error("Error fetching group members:", err);
        setGroupMembers([]);
      } finally {
        setLoadingGroups(false);
      }
    };

    fetchGroupMembers();
  }, [isOpen, notifyOption, groupIds]);

  // Reset selections when modal closes or option changes
  useEffect(() => {
    if (!isOpen) {
      setNotifyOption("none");
      setSelectedAttendees([]);
      setSelectedGuestAttendees([]);
      setSelectedGroupMemberIds([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (notifyOption === "selected") {
      // Validate that at least some attendees are selected
      if (
        selectedAttendees.length === 0 &&
        selectedGuestAttendees.length === 0 &&
        selectedGroupMemberIds.length === 0
      ) {
        alert("Please select at least one attendee to notify.");
        return;
      }
    }

    onConfirm({
      notifyOption,
      notifyAttendees:
        notifyOption === "selected" ? selectedAttendees : undefined,
      notifyGuestAttendees:
        notifyOption === "selected" ? selectedGuestAttendees : undefined,
      notifyGroupMemberIds:
        notifyOption === "selected" ? selectedGroupMemberIds : undefined,
    });
  };

  // Filter users to only show those in the attendees list
  const availableAttendees = allUsers.filter((u) => attendees.includes(u.id));
  const availableGuestAttendees = allGuestUsers.filter((u) =>
    guestAttendees.includes(u.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-[var(--theme-surface)] dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-gray-100">
            Notification Options
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-6">
            Choose how you want to notify attendees about this meeting.
          </p>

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
                    Create the meeting without sending email notifications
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
                    Notify all attendees
                  </span>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Send email notifications to all selected attendees, guests,
                    and group members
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
                    Notify selected attendees
                  </span>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Choose specific attendees to notify from individuals,
                    guests, and group members
                  </p>
                </div>
              </label>
            </div>
          </div>

          {notifyOption === "selected" && (
            <div className="space-y-4 mb-6 border-t pt-4">
              {availableAttendees.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-gray-100">
                    Individual Attendees
                  </label>
                  <Select
                    isMulti
                    options={availableAttendees.map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.email})`,
                    }))}
                    value={availableAttendees
                      .filter((u) => selectedAttendees.includes(u.id))
                      .map((u) => ({
                        value: u.id,
                        label: `${u.name} (${u.email})`,
                      }))}
                    onChange={(
                      selected: MultiValue<{ value: string; label: string }>
                    ) => {
                      setSelectedAttendees(selected.map((s) => s.value));
                    }}
                    classNamePrefix="react-select"
                    placeholder="Select individual attendees to notify"
                  />
                </div>
              )}

              {availableGuestAttendees.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-gray-100">
                    Guest Attendees
                  </label>
                  <Select
                    isMulti
                    options={availableGuestAttendees.map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.email})`,
                    }))}
                    value={availableGuestAttendees
                      .filter((u) => selectedGuestAttendees.includes(u.id))
                      .map((u) => ({
                        value: u.id,
                        label: `${u.name} (${u.email})`,
                      }))}
                    onChange={(
                      selected: MultiValue<{ value: string; label: string }>
                    ) => {
                      setSelectedGuestAttendees(selected.map((s) => s.value));
                    }}
                    classNamePrefix="react-select"
                    placeholder="Select guest attendees to notify"
                  />
                </div>
              )}

              {groupIds.length > 0 && (
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-900 dark:text-gray-100">
                    Group Members
                    {loadingGroups && (
                      <span className="ml-2 text-sm text-gray-500">
                        (Loading...)
                      </span>
                    )}
                  </label>
                  {loadingGroups ? (
                    <div className="text-sm text-gray-500 p-2">
                      Loading group members...
                    </div>
                  ) : groupMembers.length > 0 ? (
                    <Select
                      isMulti
                      options={groupMembers.map((u) => ({
                        value: u.id,
                        label: `${u.name} (${u.email})`,
                      }))}
                      value={groupMembers
                        .filter((u) => selectedGroupMemberIds.includes(u.id))
                        .map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.email})`,
                        }))}
                      onChange={(
                        selected: MultiValue<{ value: string; label: string }>
                      ) => {
                        setSelectedGroupMemberIds(selected.map((s) => s.value));
                      }}
                      classNamePrefix="react-select"
                      placeholder="Select group members to notify"
                    />
                  ) : (
                    <div className="text-sm text-gray-500 p-2">
                      No members found in selected groups
                    </div>
                  )}
                </div>
              )}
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
