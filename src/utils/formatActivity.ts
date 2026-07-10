/**
 * Converts raw audit log action + entityType into a human-readable sentence.
 * Examples:
 *   meeting_create  → "scheduled a new meeting"
 *   action_item_complete → "completed a task"
 *   report_download → "downloaded a meeting report"
 */
export function formatActivityMessage(
  action: string,
  entityType: string,
  entityName?: string,
  details?: string,
): string {
  const name = entityName ? `"${entityName}"` : undefined;

  // Parse details for extra context
  let parsed: Record<string, any> = {};
  try {
    if (details) parsed = JSON.parse(details);
  } catch {
    // ignore
  }

  switch (action) {
    // ── Meetings ────────────────────────────────────────────────────
    case "meeting_create":
      return name
        ? `Scheduled a new meeting ${name}`
        : "Scheduled a new meeting";
    case "meeting_update":
      return name ? `Updated meeting ${name}` : "Updated a meeting";
    case "meeting_delete":
      return name ? `Deleted meeting ${name}` : "Deleted a meeting";
    case "meeting_status_change":
      return name
        ? `Changed status of meeting ${name}`
        : "Changed a meeting status";

    // ── Action Items / Tasks ─────────────────────────────────────────
    case "action_item_create":
      return name ? `Created task ${name}` : "Created a new task";
    case "action_item_update":
      return name ? `Updated task ${name}` : "Updated a task";
    case "action_item_delete":
      return name ? `Deleted task ${name}` : "Deleted a task";
    case "action_item_assign":
      return name ? `Assigned task ${name}` : "Assigned a task";
    case "action_item_complete":
      return name ? `Completed task ${name}` : "Marked a task as completed";

    // ── Reports ──────────────────────────────────────────────────────
    case "report_generate":
      return parsed.meetingTitle
        ? `Generated report for meeting "${parsed.meetingTitle}"`
        : "Generated a meeting report";
    case "report_download":
      return parsed.meetingTitle
        ? `Downloaded report for meeting "${parsed.meetingTitle}"`
        : "Downloaded a meeting report";

    // ── Users ────────────────────────────────────────────────────────
    case "user_login":
      return "Signed in to the system";
    case "user_logout":
      return "Signed out of the system";
    case "user_update":
      return "Updated their profile";

    // ── Departments ──────────────────────────────────────────────────
    case "department_create":
      return name ? `Created department ${name}` : "Created a new department";
    case "department_update":
      return name ? `Updated department ${name}` : "Updated a department";
    case "department_delete":
      return name ? `Deleted department ${name}` : "Deleted a department";
    case "department_member_add":
      return name
        ? `Added a member to department ${name}`
        : "Added a member to a department";
    case "department_member_remove":
      return name
        ? `Removed a member from department ${name}`
        : "Removed a member from a department";

    // ── Comments ─────────────────────────────────────────────────────
    case "comment_create":
      return "Added a comment on a task";
    case "comment_update":
      return "Edited a comment on a task";
    case "comment_delete":
      return "Deleted a comment on a task";

    default: {
      // Fallback: prettify snake_case
      const pretty = action
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      return name ? `${pretty} — ${name}` : pretty;
    }
  }
}

/**
 * Returns a Tailwind colour class + label for a given action string.
 */
export function getActionBadge(action: string): {
  label: string;
  className: string;
} {
  if (action.includes("create") || action.includes("generate")) {
    return {
      label: "Created",
      className:
        "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400",
    };
  }
  if (action.includes("update")) {
    return {
      label: "Updated",
      className:
        "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400",
    };
  }
  if (action.includes("delete")) {
    return {
      label: "Deleted",
      className:
        "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400",
    };
  }
  if (action.includes("complete")) {
    return {
      label: "Completed",
      className:
        "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400",
    };
  }
  if (action.includes("download")) {
    return {
      label: "Downloaded",
      className:
        "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400",
    };
  }
  if (action.includes("login") || action.includes("logout")) {
    return {
      label: "Auth",
      className:
        "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400",
    };
  }
  if (action.includes("assign")) {
    return {
      label: "Assigned",
      className:
        "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-900/30 dark:text-sky-400",
    };
  }
  return {
    label: "Activity",
    className:
      "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400",
  };
}

/**
 * Returns an icon name hint for a given action/entityType pair.
 * The caller maps this to the actual Lucide component.
 */
export function getActivityIconHint(
  action: string,
  entityType: string,
):
  | "calendar"
  | "check-square"
  | "user"
  | "file-text"
  | "building"
  | "clock"
  | "download"
  | "message" {
  if (entityType === "Meeting" || action.includes("meeting")) return "calendar";
  if (entityType === "ActionItem" || action.includes("action_item"))
    return "check-square";
  if (entityType === "User" || action.includes("user")) return "user";
  if (entityType === "Report" || action.includes("report")) {
    if (action.includes("download")) return "download";
    return "file-text";
  }
  if (entityType === "Department" || action.includes("department"))
    return "building";
  if (entityType === "ActionItemComment" || action.includes("comment"))
    return "message";
  return "clock";
}
