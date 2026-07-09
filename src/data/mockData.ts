import { User, Meeting, ActionItem, Notification, AuditLog } from "../types";

export const mockUsers: User[] = [
  {
    id: "1",
    name: "Digital Team",
    email: "digital.team@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "2",
    name: "IT Team",
    email: "it.team@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "3",
    name: "Transformation Office",
    email: "transformation.office@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "4",
    name: "Legal Department",
    email: "legal.department@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "5",
    name: "Marketing Department",
    email: "marketing.department@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "6",
    name: "Human Capital Directorate",
    email: "human.capital.directorate@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "7",
    name: "Business Development Team",
    email: "business.development.team@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "8",
    name: "Operations Team",
    email: "operations.team@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "9",
    name: "Compliance Department",
    email: "compliance.department@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "10",
    name: "Executive Management",
    email: "executive.management@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "11",
    name: "Product Development",
    email: "product.development@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "12",
    name: "Finance Department",
    email: "finance.department@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "13",
    name: "Risk Management",
    email: "risk.management@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "14",
    name: "Customer Service",
    email: "customer.service@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "15",
    name: "Internal Audit",
    email: "internal.audit@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "16",
    name: "Public Relations",
    email: "public.relations@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
  {
    id: "17",
    name: "Branches",
    email: "branches@company.com",
    role: "editor",
    avatar:
      "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
  },
];

export const mockActionItems: ActionItem[] = [
  {
    id: "ADF-01",
    meetingId: "ADF-01",
    description:
      "Prepare policies, procedures, checklists, and guidelines for Ansar Digital Financing.",
    assignee: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    deadline: "2025-07-31",
    priority: "medium",
    status: "not-started",
    progress: 0,
    actionTaken: "Develop and finalize documents for Ansar Digital Financing.",
    tags: [
      { id: "1", name: "NIST-Phase 1", color: "#3b82f6" },
      { id: "2", name: "High Risk", color: "#ef4444" },
    ],
    subtasks: [
      {
        id: "ST-01",
        description: "Draft initial policy",
        status: "completed",
        progress: 100,
        assignees: [],
      },
      {
        id: "ST-02",
        description: "Internal review",
        status: "in-progress",
        progress: 50,
        assignees: [],
      },
      {
        id: "ST-03",
        description: "Legal approval",
        status: "not-started",
        progress: 0,
        assignees: [],
      },
    ],
    createdBy: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
  {
    id: "ADF-02",
    meetingId: "ADF-02",
    description: "Manage the server for Ansar Digital Financing.",
    assignee: {
      id: "2",
      name: "IT Team",
      email: "it.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    deadline: "2025-12-31",
    priority: "medium",
    status: "not-started",
    progress: 0,
    actionTaken: "Oversee and maintain server operations.",
    createdBy: {
      id: "2",
      name: "IT Team",
      email: "it.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
  {
    id: "ADF-03",
    meetingId: "ADF-03",
    description:
      "Communicate NBE licensing requirements and prepare necessary documents.",
    assignee: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    deadline: "2025-07-31",
    priority: "medium",
    status: "not-started",
    progress: 0,
    actionTaken:
      "Compile and submit all required licensing documents to the NBE and follow up on the process.",
    createdBy: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
  {
    id: "ADF-04",
    meetingId: "ADF-04",
    description: "Follow up with Kifya Team on all raised issues.",
    assignee: {
      id: "3",
      name: "Transformation Office",
      email: "transformation.office@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    deadline: "2025-12-31",
    priority: "medium",
    status: "not-started",
    progress: 0,
    actionTaken:
      "Address system issues, SAFEE product gaps, branding elements, and related concerns.",
    createdBy: {
      id: "3",
      name: "Transformation Office",
      email: "transformation.office@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
  {
    id: "ADF-05",
    meetingId: "ADF-05",
    description:
      "Strengthen the collection team and request additional resources if required.",
    assignee: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    deadline: "2025-07-31",
    priority: "medium",
    status: "not-started",
    progress: 0,
    actionTaken:
      "Recruit required staff via the Human Capital Directorate or explore alternative solutions.",
    createdBy: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
];

export const mockMeetings: Meeting[] = [
  {
    id: "ADF-01",
    title:
      "Prepare policies, procedures, checklists, and guidelines for Ansar Digital Financing.",
    date: "2025-02-27",
    reference: "ADF-01",
    summary: "Ensure alignment with Ansar objectives.",
    attendees: [
      {
        id: "1",
        name: "Digital Team",
        email: "digital.team@company.com",
        role: "editor",
        avatar:
          "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
      },
    ],
    status: "completed",
    actionItems: [
      {
        id: "ADF-01",
        meetingId: "ADF-01",
        description:
          "Prepare policies, procedures, checklists, and guidelines for Ansar Digital Financing.",
        assignee: {
          id: "1",
          name: "Digital Team",
          email: "digital.team@company.com",
          role: "editor",
          avatar:
            "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
        },
        deadline: "2025-07-31",
        priority: "medium",
        status: "not-started",
        progress: 0,
        actionTaken:
          "Develop and finalize documents for Ansar Digital Financing.",
        createdBy: {
          id: "1",
          name: "Digital Team",
          email: "digital.team@company.com",
          role: "editor",
          avatar:
            "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
        },
        createdAt: "2025-07-03T08:36:06.012170+00:00",
        updatedAt: "2025-07-03T08:36:06.012170+00:00",
      },
    ],
    createdBy: {
      id: "1",
      name: "Digital Team",
      email: "digital.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
  {
    id: "ADF-02",
    title: "Manage the server for Ansar Digital Financing.",
    date: "2025-02-27",
    reference: "ADF-02",
    summary: "Ensure server stability and efficiency.",
    attendees: [
      {
        id: "2",
        name: "IT Team",
        email: "it.team@company.com",
        role: "editor",
        avatar:
          "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
      },
    ],
    status: "completed",
    actionItems: [
      {
        id: "ADF-02",
        meetingId: "ADF-02",
        description: "Manage the server for Ansar Digital Financing.",
        assignee: {
          id: "2",
          name: "IT Team",
          email: "it.team@company.com",
          role: "editor",
          avatar:
            "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
        },
        deadline: "2025-12-31",
        priority: "medium",
        status: "not-started",
        progress: 0,
        actionTaken: "Oversee and maintain server operations.",
        createdBy: {
          id: "2",
          name: "IT Team",
          email: "it.team@company.com",
          role: "editor",
          avatar:
            "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
        },
        createdAt: "2025-07-03T08:36:06.012170+00:00",
        updatedAt: "2025-07-03T08:36:06.012170+00:00",
      },
    ],
    createdBy: {
      id: "2",
      name: "IT Team",
      email: "it.team@company.com",
      role: "editor",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=40&h=40&fit=crop&crop=face",
    },
    createdAt: "2025-07-03T08:36:06.012170+00:00",
    updatedAt: "2025-07-03T08:36:06.012170+00:00",
  },
];

export const mockNotifications: Notification[] = [
  {
    id: "1",
    type: "action_item_assigned",
    title: "New Action Item Assigned",
    message:
      "You have been assigned a new action item: Prepare policies for Digital Financing",
    read: false,
    createdAt: "2025-01-15T10:30:00Z",
    userId: "1",
  },
  {
    id: "2",
    type: "meeting_reminder",
    title: "Meeting Reminder",
    message: "Digital Financing Review meeting starts in 30 minutes",
    read: false,
    createdAt: "2025-01-15T09:30:00Z",
    userId: "1",
  },
  {
    id: "3",
    type: "deadline_approaching",
    title: "Deadline Approaching",
    message: 'Action item "Server Management" is due tomorrow',
    read: true,
    createdAt: "2025-01-14T16:00:00Z",
    userId: "2",
  },
];

export const mockAuditLogs: AuditLog[] = [
  {
    id: "1",
    action: "create",
    entityType: "action_item",
    entityId: "ADF-01",
    userId: "1",
    userName: "Digital Team",
    timestamp: "2025-01-15T08:30:00Z",
    details: "Created action item: Prepare policies for Digital Financing",
  },
  {
    id: "2",
    action: "update",
    entityType: "action_item",
    entityId: "ADF-02",
    userId: "2",
    userName: "IT Team",
    timestamp: "2025-01-15T09:15:00Z",
    details: "Updated status to in-progress",
  },
  {
    id: "3",
    action: "create",
    entityType: "meeting",
    entityId: "ADF-01",
    userId: "1",
    userName: "Digital Team",
    timestamp: "2025-01-14T14:20:00Z",
    details: "Created meeting: Digital Financing Policy Review",
  },
];
