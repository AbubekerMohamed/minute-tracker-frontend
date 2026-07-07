# Complete User Guide - Task Tracker

## Table of Contents
1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Meeting Management](#meeting-management)
4. [Task Management](#task-management)
5. [Status Updates & Progress Tracking](#status-updates--progress-tracking)
6. [Reports & Analytics](#reports--analytics)
7. [User Roles & Permissions](#user-roles--permissions)
8. [Best Practices](#best-practices)
9. [Troubleshooting](#troubleshooting)

---

## Introduction

This Task Tracker application helps organizations manage meetings, assign tasks (action items), track progress, and generate comprehensive reports. The system ensures accountability through role-based access control and real-time status updates.

### Key Features

| Feature | Description |
|---------|-------------|
| **Meeting Management** | Schedule, organize, and document meetings with attendees and agendas |
| **Task Assignment** | Create and assign tasks to team members with deadlines and priorities |
| **Progress Tracking** | Real-time status updates with progress percentages and evidence attachments |
| **AI-Powered Suggestions** | Automatic task suggestions based on meeting content |
| **Performance Reports** | Generate detailed reports on team performance and task completion |
| **File Management** | Attach supporting documents to tasks for evidence and reference |

---

## Getting Started

### System Requirements

- Modern web browser (Chrome, Firefox, Safari, Edge)
- Stable internet connection
- Valid user account with appropriate permissions

### Navigation Overview

```mermaid
graph TD
    A[Dashboard] --> B[Meetings]
    A --> C[Action Items]
    A --> D[Reports]
    A --> E[Departments]
    B --> F[Create Meeting]
    B --> G[View Meeting Details]
    C --> H[My Tasks]
    C --> I[All Tasks]
    D --> J[Performance Reports]
    D --> K[Meeting Reports]
```

### Accessing the Application

1. Log in with your credentials
2. Navigate using the sidebar menu
3. Use the search bar for quick access to meetings or tasks
4. Access notifications for task assignments and updates

---

## Meeting Management

### Creating a Meeting

#### Step-by-Step Process

```mermaid
graph LR
    A[Start] --> B[Click Create Meeting]
    B --> C[Fill Meeting Details]
    C --> D[Add Attendees]
    D --> E[Set Agendas]
    E --> F[Create Tasks]
    F --> G[Save Meeting]
    G --> H[Notify Attendees]
```

#### Meeting Fields Reference

| Field | Description | Required |
|-------|-------------|----------|
| **Title** | Meeting subject/title | Yes |
| **Reference** | Unique meeting identifier (e.g., MTG-001) | Yes |
| **Date & Time** | Scheduled meeting start time | Yes |
| **Venue** | Physical or virtual location | Optional |
| **Summary** | Brief meeting description | Optional |
| **Department** | Associated department | Yes |
| **Attendees** | List of meeting participants | Yes |
| **Also in Attendance** | Guest attendees | Optional |
| **Groups** | Pre-defined attendee groups | Optional |

#### How to Create a Meeting

1. **Navigate to Meetings Section**
   - Click "Meetings" in the sidebar
   - Click the "Create Meeting" button

2. **Fill in Meeting Details**
   - Enter a descriptive title
   - Set the reference number (auto-generated or manual)
   - Select date and time using the date picker
   - Specify the venue (physical location or meeting link)
   - Add a summary for context

3. **Add Attendees**
   - Select individual attendees from the user list
   - Add guest attendees if needed
   - Select entire groups for bulk assignment
   - **Note:** Only attendees can be assigned tasks from this meeting

4. **Set Agendas** (Optional but Recommended)
   - Add agenda items for discussion topics
   - Include resolutions or decisions made
   - This helps AI generate better task suggestions

5. **Create Tasks** (See [Task Management](#task-management))
   - Add tasks directly during meeting creation
   - Use AI suggestions for automated task generation
   - Assign tasks to attendees

6. **Save the Meeting**
   - Click "Create Meeting" to save
   - Attendees will receive notifications
   - Meeting appears in the meetings list

### Editing Meetings

```mermaid
graph TD
    A[Open Meeting] --> B[Click Edit Button]
    B --> C[Modify Details]
    C --> D{Admin/Editor?}
    D -->|Yes| E[Save Changes]
    D -->|No| F[Request Permission]
    E --> G[Notify Attendees]
```

**Who Can Edit:**
- **Admins:** Full edit access to all meetings
- **Editors:** Can edit meetings in their departments
- **Regular Users:** View-only access

### Viewing Meeting Details

Click on any meeting card to view:
- Complete meeting information
- List of attendees
- All associated tasks with status
- Meeting documents and attachments
- Historical changes and updates

---

## Task Management

### Understanding Tasks (Action Items)

Tasks are action items that need to be completed by assigned team members. Each task is linked to a specific meeting and has defined deadlines, priorities, and progress tracking.

#### Task Structure

| Component | Description |
|-----------|-------------|
| **Description** | Clear, actionable task statement |
| **Assignees** | Team members responsible for completion |
| **Deadline** | Target completion date |
| **Priority** | Urgency level (Low, Medium, High, Critical) |
| **Progress** | Completion percentage (0-100%) |
| **Status** | Current state (auto-calculated) |
| **Action Taken** | Description of work completed |
| **Remarks** | Updates, notes, or blockers |
| **Attachments** | Supporting documents/evidence |

### Creating Tasks

#### Method 1: During Meeting Creation

```mermaid
graph TD
    A[Creating Meeting] --> B[Add Action Items Section]
    B --> C[Click + Add Action Item]
    C --> D[Fill Task Details]
    D --> E[Select Assignees]
    E --> F[Set Priority & Deadline]
    F --> G[Save Meeting]
```

#### Method 2: Using AI Suggestions

1. Fill in meeting details and agendas
2. Click "Suggest Action Items (AI)" button
3. AI analyzes meeting content and generates relevant tasks
4. Review and customize suggested tasks
5. Assign appropriate team members
6. Adjust deadlines and priorities as needed

#### Method 3: From Existing Meeting

1. Open the meeting details
2. Navigate to the Action Items panel
3. Click "+ Add Action Item" (Admin only)
4. Fill in task details
5. Save to add to the meeting

### Task Priority Levels

| Priority | Description | When to Use |
|----------|-------------|-------------|
| **Low** | Non-urgent tasks | Nice-to-have items, improvements |
| **Medium** | Standard priority | Regular tasks with reasonable timelines |
| **High** | Urgent tasks | Important items needing attention soon |
| **Critical** | Immediate attention | Blockers, compliance, or emergency items |

### Assigning Tasks

#### Assignment Rules

```mermaid
graph TD
    A[Task Assignment] --> B{Who Can Assign?}
    B -->|Admin| C[Any Attendee]
    B -->|Editor| D[Attendees in Department]
    B -->|Regular User| E[Cannot Assign]
    C --> F[Task Created]
    D --> F
    E --> G[Contact Admin]
```

**Important Notes:**
- Tasks can only be assigned to meeting attendees
- Multiple assignees can be added to a single task
- Guest attendees can also be assigned tasks
- Group assignments automatically include all group members

#### How to Assign Tasks

1. **Select Assignees**
   - Use the multi-select dropdown
   - Search by name for quick selection
   - Select multiple people for collaborative tasks

2. **Set Deadlines**
   - Choose a realistic completion date
   - Consider assignee workload
   - Align with meeting follow-up schedules

3. **Define Priority**
   - Assess urgency and impact
   - Use priority to guide assignee focus
   - Critical tasks appear prominently in dashboards

---

## Status Updates & Progress Tracking

### Task Status Workflow

```mermaid
stateDiagram-v2
    [*] --> Not Started
    Not Started --> In Progress: Progress > 0%
    In Progress --> In Progress: Progress 1-99%
    In Progress --> Completed: Progress = 100%
    In Progress --> Overdue: Deadline passed & Progress < 100%
    Overdue --> In Progress: Progress updated
    Overdue --> Completed: Progress = 100%
    Completed --> [*]
```

### Understanding Auto-Calculated Status

The system automatically calculates task status based on:

| Progress | Deadline Status | Auto Status |
|----------|----------------|-------------|
| 0% | Any | Not Started |
| 1-99% | Not passed | In Progress |
| 1-99% | Passed | Overdue |
| 100% | Any | Completed |

### Updating Task Progress

#### Who Can Update Progress

| Role | Can Update | What They Can Update |
|------|------------|---------------------|
| **Admin** | All tasks | All fields including deletion |
| **Editor** | Only assigned tasks | Progress, action taken, remarks, attachments |
| **Assignee** | Only their tasks | Progress, action taken, remarks, attachments |

#### Step-by-Step Progress Update

```mermaid
graph TD
    A[Open Meeting] --> B[Expand Task Card]
    B --> C[Adjust Progress Slider]
    C --> D[Update Action Taken]
    D --> E[Add Remarks]
    E --> F[Attach Evidence]
    F --> G[Click Save Task Progress]
    G --> H[Status Auto-Updates]
```

#### Detailed Update Process

1. **Open the Meeting**
   - Navigate to the meeting containing the task
   - Find the Action Items panel

2. **Expand Task Card**
   - Click on the task to expand details
   - All editable fields become visible

3. **Update Progress**
   - Use the slider to set progress (0-100%)
   - Status automatically updates based on progress
   - Visual indicators show completion level

4. **Document Action Taken**
   - Describe work completed in rich text editor
   - Include specific achievements
   - Reference any deliverables

5. **Add Remarks**
   - Note any blockers or challenges
   - Request help if needed
   - Provide context for delays

6. **Attach Evidence**
   - Upload supporting documents
   - Add screenshots or reports
   - Include proof of completion

7. **Save Changes**
   - Click "Save Task Progress" button
   - Changes sync to server
   - Status updates reflect immediately

### Progress Best Practices

| Practice | Why It Matters |
|----------|----------------|
| **Update regularly** | Keeps stakeholders informed |
| **Be specific** | Clear descriptions reduce confusion |
| **Attach evidence** | Provides proof of work |
| **Report blockers early** | Allows for proactive problem-solving |
| **Set realistic progress** | Accurate percentages aid planning |

---

## Reports & Analytics

### Report Types

```mermaid
graph TD
    A[Reports] --> B[Performance Reports]
    A --> C[Meeting Reports]
    B --> D[Team Workload Analysis]
    B --> E[Individual Performance]
    B --> F[Department Analytics]
    C --> G[Meeting Summaries]
    C --> H[Task Completion Rates]
    C --> I[Downloadable Reports]
```

### Accessing Reports

1. **Navigate to Reports Section**
   - Click "Reports" in the sidebar
   - View performance dashboards

2. **Key Performance Indicators (KPIs)**
   - Total Meetings conducted
   - Total Action Items created
   - Overall Completion Rate
   - Overdue Tasks count

### Team Workload Analysis

The workload table shows:

| Column | Description |
|--------|-------------|
| **Member** | Team member name with avatar |
| **Assigned** | Total tasks assigned to member |
| **Completed** | Tasks marked as completed |
| **Performance** | Completion rate percentage with visual bar |

### Meeting Reports

#### Viewing Meeting Summaries

1. Scroll to "Recent Meeting Summaries" section
2. View list of recent meetings with:
   - Meeting reference number
   - Date conducted
   - Meeting title
   - Summary text
   - Task completion rate

#### Downloading Meeting Reports

```mermaid
graph LR
    A[Select Meeting] --> B[Click Download Icon]
    B --> C[Generate DOCX]
    C --> D[Auto Download]
    D --> E[Open in Word]
```

**Download Process:**
1. Locate the meeting in the list
2. Click the download button (icon)
3. System generates Word document (.docx)
4. File auto-downloads to your device
5. Open in Microsoft Word or compatible editor

**Report Contents:**
- Meeting details (title, date, attendees)
- Complete agenda items
- All tasks with status and progress
- Action taken and remarks
- Attachments list

### Filtering Reports

| Filter | Purpose |
|--------|---------|
| **Department Scope** | View specific department data |
| **Analysis Period** | Filter by date range (YTD, Q1, etc.) |
| **Search** | Quick-find specific meetings |
| **User Scope** | View own tasks vs. all tasks (for admins) |

### Export Options

- **Individual Meeting Reports:** Download as Word document
- **Executive Digest:** Generate comprehensive PDF (coming soon)
- **Data Export:** Export raw data for custom analysis

---

## User Roles & Permissions

### Role Overview

| Role | Meeting Access | Task Access | Reports Access |
|------|----------------|-------------|----------------|
| **Super Admin** | Full access | Full access | All data |
| **Department Owner** | Department meetings | Department tasks | Department data |
| **Editor** | View & edit department meetings | Update assigned tasks | Department data |
| **Regular User** | View assigned meetings | View & update assigned tasks | Own tasks only |

### Permission Matrix

```mermaid
graph TD
    A[Permissions] --> B[Create Meetings]
    A --> C[Edit Meetings]
    A --> D[Delete Meetings]
    A --> E[Create Tasks]
    A --> F[Edit Tasks]
    A --> G[Delete Tasks]
    A --> H[Update Progress]
    A --> I[View Reports]
    A --> J[Download Reports]
    
    B --> K[Admins Only]
    C --> K
    D --> K
    E --> K
    F --> L[Admins + Editors]
    G --> K
    H --> M[Assignees + Admins]
    I --> N[All Users]
    J --> O[Department Owners + Admins]
```

### Role-Specific Capabilities

#### Super Admin
- Full system access
- View all departments and users
- Generate organization-wide reports
- Manage user accounts and permissions

#### Department Owner
- Create and manage department meetings
- Assign tasks to department members
- View department performance reports
- Download meeting reports

#### Editor
- View department meetings
- Create and edit meetings in their department
- Update progress on assigned tasks
- View department performance reports

#### Regular User
- View meetings they attend
- Update progress on tasks assigned to them
- View their own task performance
- Download reports for meetings they attend

---

## Best Practices

### Meeting Management

| Best Practice | Benefit |
|--------------|---------|
| **Set clear agendas** | Focused discussions, better outcomes |
| **Invite relevant attendees** | Right people, right decisions |
| **Create tasks during meeting** | Immediate action items, no follow-up needed |
| **Use AI suggestions** | Comprehensive task coverage |
| **Document decisions** | Clear reference for future |

### Task Assignment

| Best Practice | Benefit |
|--------------|---------|
| **Be specific in descriptions** | Clear expectations, less confusion |
| **Set realistic deadlines** | Achievable goals, better completion rates |
| **Match skills to tasks** | Higher quality work, faster completion |
| **Balance workload** | Prevent burnout, maintain productivity |
| **Use priorities wisely** | Focus on what matters most |

### Progress Tracking

| Best Practice | Benefit |
|--------------|---------|
| **Update progress weekly** | Accurate status, early issue detection |
| **Document action taken** | Clear record of work completed |
| **Attach evidence** | Proof of completion, audit trail |
| **Report blockers immediately** | Quick resolution, minimal delays |
| **Keep remarks professional** | Clear communication, team harmony |

### Report Usage

| Best Practice | Benefit |
|--------------|---------|
| **Review reports monthly** | Track trends, identify issues |
| **Share with team** | Transparency, accountability |
| **Use data for decisions** | Evidence-based planning |
| **Download for records** | Documentation, compliance |
| **Compare periods** | Measure improvement |

---

## Troubleshooting

### Common Issues & Solutions

| Issue | Possible Cause | Solution |
|-------|----------------|----------|
| **Cannot create meeting** | Insufficient permissions | Contact admin for role upgrade |
| **Task not visible** | Not assigned to you | Check with meeting organizer |
| **Progress not saving** | Network issue | Check connection, try again |
| **Download fails** | Browser blocking | Allow downloads, check popup blocker |
| **Report shows no data** | No tasks in period | Adjust date range filter |
| **AI suggestions not working** | Service unavailable | Contact system administrator |

### Getting Help

1. **Check This Guide** - Most answers are here
2. **Contact Department Admin** - For role and permission issues
3. **Contact System Admin** - For technical problems
4. **Check Notifications** - Important updates appear here

### System Requirements Checklist

- [ ] Stable internet connection
- [ ] Supported browser (latest version)
- [ ] JavaScript enabled
- [ ] Cookies enabled
- [ ] Pop-up blocker disabled for downloads

---

## Quick Reference

### Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Search | Ctrl/Cmd + K |
| New Meeting | Ctrl/Cmd + M |
| Navigate | Use sidebar or search |

### Status Quick Guide

| Status | Icon | Meaning |
|--------|------|---------|
| Not Started | Gray | Task not yet begun |
| In Progress | Blue | Work in progress |
| Completed | Green | Task finished |
| Overdue | Red | Deadline passed, not complete |

### Priority Quick Guide

| Priority | Stars | Urgency |
|----------|-------|---------|
| Low | ★ | Low |
| Medium | ★★ | Normal |
| High | ★★★ | High |
| Critical | ★★★★ | Critical |

---

## Appendix

### File Attachment Guidelines

**Supported File Types:**
- Images: JPEG, PNG, GIF
- Documents: PDF, Word (.doc, .docx)
- Spreadsheets: Excel (.xls, .xlsx)
- Text: Plain text, CSV

**File Size Limits:**
- Maximum per file: 10MB
- Maximum per task: 5 files

**Security Notes:**
- Files stored in secure Appwrite storage
- Access controlled by permissions
- Files validated before upload

### Glossary

| Term | Definition |
|------|------------|
| **Action Item** | A task that needs to be completed |
| **Assignee** | Person responsible for completing a task |
| **Attendee** | Person participating in a meeting |
| **Department** | Organizational unit for grouping users |
| **Progress** | Percentage of task completion |
| **Reference** | Unique identifier for meetings |
| **Remarks** | Notes or updates on task status |
| **Status** | Current state of a task |

---

**Document Version:** 2.0  
**Last Updated:** July 2026  
**For Questions:** Contact your system administrator

```
