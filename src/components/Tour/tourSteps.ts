import type { Step } from "react-joyride";

export const tourSteps: Step[] = [
  // ── 1. Welcome ─────────────────────────────────────────────────────────────
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "Welcome to Task Tracker 👋",
    content:
      "This quick walkthrough will show you the key areas of the app: the sidebar navigation, meetings, tasks, progress tracking, and reports. Let's get started!",
  },

  // ── 2. Sidebar Navigation ───────────────────────────────────────────────────
  {
    target: '[data-tour="sidebar-nav"]',
    placement: "right",
    disableBeacon: true,
    title: "Sidebar Navigation",
    content:
      "Use the sidebar to move between sections. You'll find Dashboard, Meetings, Tasks, Reports, and more here. Click any item to navigate.",
  },

  // ── 3. Dashboard ────────────────────────────────────────────────────────────
  {
    target: '[data-tour="nav-dashboard"]',
    placement: "right",
    disableBeacon: true,
    title: "Dashboard",
    content:
      "The Dashboard gives you a live overview of all tasks, completion rates, overdue items, and upcoming meetings at a glance.",
  },

  // ── 4. Meetings ─────────────────────────────────────────────────────────────
  {
    target: '[data-tour="nav-meetings"]',
    placement: "right",
    disableBeacon: true,
    title: "Meetings",
    content:
      "The Meetings section lets you schedule, document, and track all your meetings. You can view them as a Kanban board, list, calendar, or activity timeline.",
  },

  // ── 5. Tasks (Action Items) ──────────────────────────────────────────────────
  {
    target: '[data-tour="nav-tasks"]',
    placement: "right",
    disableBeacon: true,
    title: "Tasks (Action Items)",
    content:
      "Tasks are action items assigned from meetings. Track them by status (Not Started → In Progress → Completed), priority, assignee, or deadline using multiple view modes.",
  },

  // ── 6. Reports ──────────────────────────────────────────────────────────────
  {
    target: '[data-tour="nav-reports"]',
    placement: "right",
    disableBeacon: true,
    title: "Reports & Analytics",
    content:
      "The Reports section shows team workload analysis, task completion rates, and meeting summaries. Department owners can download Word reports for each meeting.",
  },

  // ── 7. Notifications ────────────────────────────────────────────────────────
  {
    target: '[data-tour="nav-notifications"]',
    placement: "right",
    disableBeacon: true,
    title: "Notifications",
    content:
      "Stay updated with real-time notifications for new task assignments, status changes, and meeting invitations.",
  },

  // ── 8. Header – Guidelines ──────────────────────────────────────────────────
  {
    target: '[data-tour="header-guidelines"]',
    placement: "bottom",
    disableBeacon: true,
    title: "User Guidelines",
    content:
      "Click here at any time to open the full user guide — covering meetings, tasks, progress tracking, roles, and best practices.",
  },

  // ── 9. Header – Notifications Bell ──────────────────────────────────────────
  {
    target: '[data-tour="header-notifications"]',
    placement: "bottom",
    disableBeacon: true,
    title: "Notification Bell",
    content:
      "Click the bell for a quick preview of your latest notifications. Double-click to open the full notifications pane.",
  },

  // ── 10. User Profile Menu ───────────────────────────────────────────────────
  {
    target: '[data-tour="user-menu-trigger"]',
    placement: "right-end",
    disableBeacon: true,
    title: "Your Profile Menu",
    content:
      "Click your avatar to access your profile, toggle this walkthrough on or off, and log out. You can re-enable this tour any time from the menu.",
  },

  // ── 11. Wrap-Up ─────────────────────────────────────────────────────────────
  {
    target: "body",
    placement: "center",
    disableBeacon: true,
    title: "You're all set! 🎉",
    content:
      "You now know the key areas of Task Tracker. Start by heading to Meetings to create your first meeting, or check Tasks to see what's been assigned to you. Good luck!",
  },
];
