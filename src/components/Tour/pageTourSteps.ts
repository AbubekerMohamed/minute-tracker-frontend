import type { Step } from "react-joyride";

// ══════════════════════════════════════════════════════════════════════════════
// Dashboard Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const dashboardSteps: Step[] = [
  {
    target: '[data-tour="dashboard-kpi"]',
    placement: "bottom",
    disableBeacon: true,
    title: "Key Performance Indicators",
    content:
      "Quick overview of your task statistics: total tasks, completed, overdue, and meetings. Click any card to jump to a filtered view.",
  },
  {
    target: '[data-tour="dashboard-chart"]',
    placement: "left",
    disableBeacon: true,
    title: "Task Performance Analysis",
    content:
      "Visual charts showing task completion trends over time, plus a departmental breakdown table with success rates.",
  },
  {
    target: '[data-tour="dashboard-activity"]',
    placement: "left",
    disableBeacon: true,
    title: "Recent Activity",
    content:
      "Live feed of the latest updates — new meetings, task assignments, and status changes across your organization.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Meetings Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const meetingsSteps: Step[] = [
  {
    target: '[data-tour="control-search"]',
    placement: "bottom",
    disableBeacon: true,
    title: "Search & Filter Meetings",
    content:
      "Type to search meetings. Press Enter to add filter chips. Use the dropdown to apply predefined filters like 'My Meetings' or group by department.",
  },
  {
    target: '[data-tour="control-views"]',
    placement: "bottom",
    disableBeacon: true,
    title: "Switch Between Views",
    content:
      "View your meetings as a list, Kanban board, calendar, activity matrix, or Gantt chart. Each view offers a different perspective.",
  },
  {
    target: '[data-tour="meetings-new-btn"]',
    placement: "left",
    disableBeacon: true,
    title: "Create New Meeting",
    content:
      "Click here to schedule a new meeting. You'll add attendees, set agendas, and create action items all in one form.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Tasks (Action Items) Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const tasksSteps: Step[] = [
  {
    target: '[data-tour="control-search"]',
    placement: "bottom",
    disableBeacon: true,
    title: "Search & Filter Tasks",
    content:
      "Search tasks by description or status. Apply filters like 'My Tasks', 'Overdue', or 'High Priority'. Group tasks by assignee, deadline, or meeting.",
  },
  {
    target: '[data-tour="control-views"]',
    placement: "bottom",
    disableBeacon: true,
    title: "Task Views",
    content:
      "Switch between list, Kanban, calendar, Gantt, map (location-based), or pivot (analytics) views to manage tasks your way.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Reports Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const reportsSteps: Step[] = [
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Performance Reports",
    content:
      "This page provides insights into team workload, task completion rates, and meeting summaries. Department owners can download Word reports for each meeting.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Notifications Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const notificationsSteps: Step[] = [
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Notifications Center",
    content:
      "View all your notifications for task assignments, deadline reminders, and meeting invites. Mark them as read individually or all at once.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Settings Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const settingsSteps: Step[] = [
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Settings",
    content:
      "Customize your experience: switch between dark/light mode, choose a font family and size, change the app language, and manage your profile settings.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Profile Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const profileSteps: Step[] = [
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Your Profile",
    content:
      "Update your avatar, name, and password here. Changes are saved immediately and will reflect across the app.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Groups Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const groupsSteps: Step[] = [
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Access Groups",
    content:
      "Manage user groups here. Groups make it easy to assign multiple people to meetings and tasks at once. Admin groups have elevated permissions.",
  },
];

// ══════════════════════════════════════════════════════════════════════════════
// Departments Tour Steps
// ══════════════════════════════════════════════════════════════════════════════
export const departmentsSteps: Step[] = [
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Departments",
    content:
      "Organize your organization into departments. Each department can have its own owners, admins, and members with role-based access control.",
  },
];
