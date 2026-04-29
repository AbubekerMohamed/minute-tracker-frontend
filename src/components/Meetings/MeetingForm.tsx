import React from "react";
import { User } from "../../types";
import { MeetingFormBase, MeetingFormInput } from "./MeetingFormBase";

interface MeetingFormProps {
  users: User[];
  onSave: (data: MeetingFormInput) => void;
  onCancel: () => void;
  loading: boolean;
}

export const MeetingForm: React.FC<MeetingFormProps> = ({
  users,
  onSave,
  onCancel,
  loading,
}) => {
  return (
    <MeetingFormBase
      title="Create Meeting"
      breadcrumbs={[
        { label: "Operations" },
        { label: "Meetings", href: "/meetings" },
        { label: "New" }
      ]}
      users={users}
      onSave={onSave}
      onCancel={onCancel}
      loading={loading}
      submitButtonText="Create Meeting"
      defaultValues={{
        title: "",
        startTime: new Date(),
        reference: "",
        summary: "",
        status: "scheduled",
        attendees: [],
        alsoInAttendance: [],
        actionItems: [
          {
            description: "",
            assigneeIds: [],
            deadline: new Date(),
            priority: "medium",
            progress: 0,
            status: "not-started",
            remarks: "",
            actionTaken: "",
            attachments: [],
          },
        ],
      }}
    />
  );
};
