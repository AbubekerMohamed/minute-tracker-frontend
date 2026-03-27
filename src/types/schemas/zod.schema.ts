import z from "zod";

// Zod schemas
export const actionItemSchema = z.object({
  id: z.string().optional(),
  description: z.string().min(1, { message: "Description is required" }),
  assigneeIds: z
    .array(z.string())
    .min(1, { message: "At least one assignee is required" }),
  deadline: z.preprocess(
    (arg) =>
      typeof arg === "string" || arg instanceof Date
        ? new Date(arg)
        : undefined,
    z.date({
      message: "Must be a valid date",
    })
  ),

  priority: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["not-started", "in-progress", "completed", "overdue"]),
  progress: z.number().min(0).max(100),
  remarks: z.string().optional(),
  actionTaken: z.string().optional(),
  attachments: z.array(z.string()).optional(),
  // optional flag for suggested items from external automation
  suggested: z.boolean().optional(),
});
export const meetingSchema = z
  .object({
    id: z.string().optional(),
    title: z.string().min(1, { message: "Title is required" }),
    startTime: z.preprocess(
      (arg) =>
        typeof arg === "string" || arg instanceof Date
          ? new Date(arg)
          : undefined,
      z.date().optional()
    ),
    endTime: z.preprocess(
      (arg) =>
        typeof arg === "string" || arg instanceof Date
          ? new Date(arg)
          : undefined,
      z.date().optional()
    ),
    venue: z.string().optional(),
    reference: z.string().min(1, { message: "Reference is required" }),
    summary: z.string().min(1, { message: "Summary is required" }),
    status: z.enum(["scheduled", "in-progress", "completed", "cancelled"]),
    attendees: z.array(z.string()).optional(),
    alsoInAttendance: z.array(z.string()).optional(),
    groupIds: z.array(z.string()).optional(),
    departmentId: z.string().optional(),
    actionItems: z.array(actionItemSchema).optional(),
    agendas: z
      .array(
        z.object({
          id: z.string().optional(),
          title: z.string().min(1, { message: "Agenda title is required" }),
          comments: z.string().optional(),
          discussion: z.string().optional(),
          responses: z.string().optional(),
          resolution: z.string().optional(),
        })
      )
      .optional(),
    documents: z
      .array(
        z.object({
          id: z.string().optional(),
          title: z.string().min(1, { message: "Document title is required" }),
          description: z.string().optional(),
          attachments: z.array(z.string()).optional(),
        })
      )
      .optional(),
    // Action item notification fields (optional)
    notifyActionItemsOption: z.enum(["none", "all", "selected"]).optional(),
    notifyActionItemAssignees: z.array(z.string()).optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: "End time must be later than start time",
      path: ["endTime"],
    }
  )
  .refine(
    (data) => {
      // Either attendees or groupIds must be provided (but not both required)
      return (
        (data.attendees && data.attendees.length > 0) ||
        (data.groupIds && data.groupIds.length > 0) ||
        (data.alsoInAttendance && data.alsoInAttendance.length > 0)
      );
    },
    {
      message: "Either individual attendees or groups must be selected",
      path: ["attendees"],
    }
  );

// Admin meeting creation schema with simplified requirements
export const adminMeetingSchema = z
  .object({
    title: z.string().min(1, { message: "Title is required" }),
    startTime: z.preprocess(
      (arg) =>
        typeof arg === "string" || arg instanceof Date
          ? new Date(arg)
          : undefined,
      z.date({
        message: "Start time is required",
      })
    ),
    endTime: z.preprocess(
      (arg) =>
        typeof arg === "string" || arg instanceof Date
          ? new Date(arg)
          : undefined,
      z.date({
        message: "End time is required",
      })
    ),
    venue: z.string().min(1, { message: "Venue is required" }),
    reference: z.string().min(1, { message: "Reference is required" }),
    summary: z.string().min(1, { message: "Summary is required" }),
    attendees: z.array(z.string()).optional(),
    alsoInAttendance: z.array(z.string()).optional(),
    groupIds: z.array(z.string()).optional(),
    departmentId: z.string().min(1, { message: "Department is required" }),
    agendas: z
      .array(
        z.object({
          title: z.string().min(1, { message: "Agenda title is required" }),
        })
      )
      .optional(),
    documents: z
      .array(
        z.object({
          title: z.string().min(1, { message: "Document title is required" }),
          description: z.string().optional(),
          attachments: z.array(z.string()).optional(),
        })
      )
      .optional(),
    // Notification fields (optional)
    notifyOption: z.enum(["none", "all", "selected"]).optional(),
    notifyAttendees: z.array(z.string()).optional(),
    notifyGuestAttendees: z.array(z.string()).optional(),
    notifyGroupMemberIds: z.array(z.string()).optional(),
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: "End time must be later than start time",
      path: ["endTime"],
    }
  )
  .refine(
    (data) => {
      // Either attendees or groupIds must be provided (but not both required)
      return (
        (data.attendees && data.attendees.length > 0) ||
        (data.groupIds && data.groupIds.length > 0) ||
        (data.alsoInAttendance && data.alsoInAttendance.length > 0)
      );
    },
    {
      message: "Either individual attendees or groups must be selected",
      path: ["attendees"],
    }
  );
