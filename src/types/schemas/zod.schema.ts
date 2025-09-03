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
  // optional flag for suggested items from external automation
  suggested: z.boolean().optional(),
});
export const meetingSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, { message: "Title is required" }),
  date: z.preprocess(
    (arg) =>
      typeof arg === "string" || arg instanceof Date
        ? new Date(arg)
        : undefined,
    z.date({
      message: "Must be a valid date",
    })
  ),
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
  reference: z.string().min(1, { message: "Reference is required" }),
  summary: z.string().min(1, { message: "Summary is required" }),
  status: z.enum(["scheduled", "completed", "cancelled"]),
  attendees: z
    .array(z.string())
    .min(1, { message: "At least one attendee is required" }),
  groupIds: z.array(z.string()).optional(),
  actionItems: z
    .array(actionItemSchema)
    .min(1, { message: "At least one action item is required" }),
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
      })
    )
    .optional(),
});
