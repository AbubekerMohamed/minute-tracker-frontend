export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  verified: boolean;
  isSuperAdmin?: boolean;
}

export interface Meeting {
  id: string;
  title: string;
  startTime?: string | null;
  endTime?: string | null;
  venue?: string;
  reference: string;
  summary: string;
  attendees: User[];
  alsoInAttendance?: User[];
  groups?: { id: string; name: string }[];
  groupIds?: string[];
  status: "scheduled" | "in-progress" | "completed" | "cancelled";
  actionItems: ActionItem[];
  agendas?: Agenda[];
  documents?: Document[];
  createdBy: User;
  department?: { id: string; name: string };
  departmentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  type?: string;
  users?: User[];
}

export interface ActionItem {
  id: string;
  meetingId: string;
  description: string;
  assignees: User[];
  deadline: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "not-started" | "in-progress" | "completed" | "overdue";
  progress: number;
  actionTaken?: string;
  location?: string;
  attachments?: string[]; // Array of Appwrite file IDs
  createdBy: User;
  createdAt: string;
  updatedAt: string;
  isRolledOver?: boolean;
  suggested?: boolean;

  // Advanced Task Management
  parentId?: string;
  parent?: ActionItem;
  subtasks?: ActionItem[];
  startDate?: string;
  duration?: number;
  tags?: Tag[];
  dependencies?: TaskDependency[];
  dependedOnBy?: TaskDependency[];
  recurringConfigId?: string;
  recurringConfig?: RecurringTaskConfig;

  // AI Task Breakdown
  breakdownMarkdown?: string | null;
  breakdownGenerationCount?: number;
  breakdownGeneratedAt?: string | null;
  breakdownGeneratedBy?: string | null;

  // AI Prioritization
  urgencyScore?: number;
  impactScore?: number;
  aiPriority?: string;
  priorityReasoning?: string | null;
  aiPriorityApproved?: boolean;
  aiPriorityApprovedBy?: string;
  aiPriorityApprovedAt?: string;

  // AI Readiness/Risk Checker
  readinessScore?: number;
  clarityScore?: number;
  auditabilityScore?: number;
  estimationAccuracy?: number;

  // Comments
  comments?: ActionItemComment[];

  // Overdue tracking
  overdueDays?: number; // Days past deadline while still incomplete (incremented daily)
  completedLateDays?: number; // Set once when completed after deadline
}

export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface TaskDependency {
  id: string;
  fromId: string;
  toId: string;
  type: "FS" | "SS" | "FF" | "SF";
  fromTask?: ActionItem;
  toTask?: ActionItem;
}

export interface RecurringTaskConfig {
  id: string;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  interval: number;
  nextRun: string;
  lastRun?: string;
}

export interface SuggestedActionItem {
  meetingId?: string;
  description: string;
  assignees: { id: string; name: string }[];
  deadline: string;
  priority: "low" | "medium" | "high" | "critical";
}

export interface Agenda {
  id: string;
  meetingId?: string;
  title: string;
  comments?: string;
  discussion?: string;
  responses?: string;
  resolution?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Document {
  id: string;
  meetingId?: string;
  title: string;
  description?: string;
  url?: string;
  attachments?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Notification {
  id: string;
  type:
    | "deadline-reminder"
    | "overdue-task"
    | "meeting-reminder"
    | "task-assigned";
  title: string;
  message: string;
  actionItemId?: string;
  meetingId?: string;
  userId: string;
  read: boolean;
  createdAt: string;
}

export interface AppSettings {
  id: string; // Always "global"
  aiLimitedAccessEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  action: string;
  entityType: "meeting" | "action-item" | "user";
  entityId: string;
  userId: string;
  timestamp: string;
  /** Raw string stored in DB — parse as JSON if structured data is needed */
  details: string;
  /** Parsed details if needed as structured data */
  changes?: Record<string, unknown>;
}

// FEAT-4: Action item comment
export interface ActionItemComment {
  id: string;
  actionItemId: string;
  content: string;
  author: { id: string; name: string; avatar?: string };
  createdAt: string;
  updatedAt: string;
}

// FEAT-5: Meeting template
export interface MeetingTemplate {
  id: string;
  name: string;
  description?: string;
  agendas: {
    title: string;
    comments?: string;
    discussion?: string;
    responses?: string;
    resolution?: string;
  }[];
  isPublic: boolean;
  createdBy: { id: string; name: string };
  departmentId?: string;
  createdAt: string;
  updatedAt: string;
}
