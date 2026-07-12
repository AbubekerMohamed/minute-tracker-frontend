import axios from "axios";

const backendBaseUrl = "";

export const api = axios.create({
  baseURL: backendBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Small fetch wrapper that attaches Authorization header when token exists
export async function authFetch(input: RequestInfo, init?: RequestInit) {
  const token = localStorage.getItem("token");
  const isFormData =
    typeof FormData !== "undefined" && init?.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(init && init.headers ? (init.headers as Record<string, string>) : {}),
  };
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers["Authorization"] = `Bearer ${token}`;
  let url: RequestInfo = input;
  if (typeof input === "string") {
    const isAbsolute = /^https?:\/\//i.test(input);
    url = isAbsolute ? input : backendBaseUrl + input;
  }
  const response = await fetch(url, {
    ...init,
    headers,
  });
  return response;
}

// Attendance helpers
export const getAttendance = async (meetingId: string) =>
  authFetch(`/api/meetings/${meetingId}/attendance`).then((r) => r.json());

export const initAttendance = async (meetingId: string) =>
  authFetch(`/api/meetings/${meetingId}/attendance/init`, {
    method: "POST",
  }).then((r) => r.json());

export const markAttendance = async (
  meetingId: string,
  userId: string,
  body: {
    status?: "present" | "absent" | "late" | "excused";
    checkIn?: boolean;
    checkOut?: boolean;
    notes?: string;
    source?: string;
  }
) =>
  authFetch(`/api/meetings/${meetingId}/attendance/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(async (r) => {
    const data = await r.json().catch(() => null);
    if (!r.ok) {
      const message =
        (data && (data.message as string)) || "Attendance update failed";
      throw new Error(message);
    }
    return data;
  });

// AI Priority endpoints
export const generateAIPriority = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/calculate-priority`, {
    method: "POST",
  }).then((r) => r.json());

export const approveAIPriority = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/approve-priority`, {
    method: "POST",
  }).then((r) => r.json());

export const rejectAIPriority = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/reject-priority`, {
    method: "POST",
  }).then((r) => r.json());

// Assignment suggestions endpoints
export const getAssignmentSuggestions = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/suggested-assignees`).then(
    (r) => r.json()
  );

// Insights endpoints
export const getDepartmentInsights = async (departmentId: string) =>
  authFetch(`/api/insights/department/${departmentId}`).then((r) => r.json());

export const regenerateDepartmentInsights = async (departmentId: string) =>
  authFetch(`/api/insights/department/${departmentId}/regenerate`, {
    method: "POST",
  }).then((r) => r.json());

export const getOrganizationInsights = async () =>
  authFetch(`/api/insights/organization`).then((r) => r.json());

// Executive summary endpoints
export const getExecutiveSummary = async (meetingId: string) =>
  authFetch(`/api/meetings/${meetingId}/executive-summary`).then((r) => r.json());

export const regenerateExecutiveSummary = async (meetingId: string) =>
  authFetch(`/api/meetings/${meetingId}/executive-summary/regenerate`, {
    method: "POST",
  }).then((r) => r.json());

export const getThreadSummary = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/thread-summary`).then((r) =>
    r.json()
  );

// Readiness checker endpoints
export const getReadinessScores = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/readiness`).then((r) => r.json());

export const updateReadinessScores = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/readiness/update`, {
    method: "POST",
  }).then((r) => r.json());

// Completeness checker endpoints
export const getTaskCompleteness = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/completeness`).then((r) => r.json());

export const getBatchCompleteness = async (ids: string[]) =>
  authFetch(`/api/action-items/batch-completeness`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  }).then((r) => r.json());

// Department settings endpoints
export const getDepartmentSettings = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/settings`).then((r) => r.json());

export const updateDepartmentSettings = async (
  departmentId: string,
  settings: any
) =>
  authFetch(`/api/departments/${departmentId}/settings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(settings),
  }).then((r) => r.json());

// Skills endpoints
export const addUserSkill = async (
  departmentId: string,
  userId: string,
  skillName: string,
  proficiency: number
) =>
  authFetch(`/api/departments/${departmentId}/skills`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, skillName, proficiency }),
  }).then((r) => r.json());

export const removeUserSkill = async (
  departmentId: string,
  skillId: string
) =>
  authFetch(`/api/departments/${departmentId}/skills/${skillId}`, {
    method: "DELETE",
  }).then((r) => r.json());

export const getDepartmentSkills = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/skills`).then((r) => r.json());

// Glossary endpoints
export const getDepartmentGlossary = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/glossary`).then((r) => r.json());

export const addGlossaryTerm = async (
  departmentId: string,
  term: string,
  definition: string,
  context?: string
) =>
  authFetch(`/api/departments/${departmentId}/glossary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ term, definition, context }),
  }).then((r) => r.json());

export const updateGlossaryTerm = async (
  departmentId: string,
  termId: string,
  definition: string,
  context?: string
) =>
  authFetch(`/api/departments/${departmentId}/glossary/${termId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ definition, context }),
  }).then((r) => r.json());

export const deleteGlossaryTerm = async (
  departmentId: string,
  termId: string
) =>
  authFetch(`/api/departments/${departmentId}/glossary/${termId}`, {
    method: "DELETE",
  }).then((r) => r.json());

export const extractTerms = async (departmentId: string, text: string) =>
  authFetch(`/api/departments/${departmentId}/glossary/extract`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  }).then((r) => r.json());

// Nudges endpoints
export const getUserNudges = async () =>
  authFetch(`/api/nudges`).then((r) => r.json());

export const dismissNudge = async (taskId: string) =>
  authFetch(`/api/nudges/dismiss`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskId }),
  }).then((r) => r.json());

export const getStalledTasks = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/stalled-tasks`).then((r) => r.json());

// Action item breakdown endpoints
export const generateActionItemBreakdown = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/breakdown`, {
    method: "POST",
  }).then((r) => r.json());

export const updateBreakdownCheckboxes = async (
  actionItemId: string,
  breakdownMarkdown: string
) =>
  authFetch(`/api/action-items/${actionItemId}/breakdown/checkboxes`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ breakdownMarkdown }),
  }).then((r) => r.json());

// Action item comments endpoints
export const getActionItemComments = async (actionItemId: string) =>
  authFetch(`/api/action-items/${actionItemId}/comments`).then((r) => r.json());

export const createActionItemComment = async (
  actionItemId: string,
  content: string
) =>
  authFetch(`/api/action-items/${actionItemId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  }).then((r) => r.json());

export const updateActionItemComment = async (
  actionItemId: string,
  commentId: string,
  content: string
) =>
  authFetch(`/api/action-items/${actionItemId}/comments/${commentId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  }).then((r) => r.json());

export const deleteActionItemComment = async (
  actionItemId: string,
  commentId: string
) =>
  authFetch(`/api/action-items/${actionItemId}/comments/${commentId}`, {
    method: "DELETE",
  }).then((r) => r.json());

// Meeting templates endpoints
export const getMeetingTemplates = async () =>
  authFetch(`/api/meeting-templates`).then((r) => r.json());

export const getMeetingTemplate = async (templateId: string) =>
  authFetch(`/api/meeting-templates/${templateId}`).then((r) => r.json());

export const createMeetingTemplate = async (template: any) =>
  authFetch(`/api/meeting-templates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(template),
  }).then((r) => r.json());

export const updateMeetingTemplate = async (
  templateId: string,
  template: any
) =>
  authFetch(`/api/meeting-templates/${templateId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(template),
  }).then((r) => r.json());

export const deleteMeetingTemplate = async (templateId: string) =>
  authFetch(`/api/meeting-templates/${templateId}`, {
    method: "DELETE",
  }).then((r) => r.json());

// Recurring task config endpoints
export const getRecurringTaskConfigs = async () =>
  authFetch(`/api/recurring-task-configs`).then((r) => r.json());

export const getRecurringTaskConfig = async (configId: string) =>
  authFetch(`/api/recurring-task-configs/${configId}`).then((r) => r.json());

export const createRecurringTaskConfig = async (config: any) =>
  authFetch(`/api/recurring-task-configs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  }).then((r) => r.json());

export const updateRecurringTaskConfig = async (
  configId: string,
  config: any
) =>
  authFetch(`/api/recurring-task-configs/${configId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  }).then((r) => r.json());

export const deleteRecurringTaskConfig = async (configId: string) =>
  authFetch(`/api/recurring-task-configs/${configId}`, {
    method: "DELETE",
  }).then((r) => r.json());

// Department analytics endpoint
export const getDepartmentAnalytics = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/analytics`).then((r) => r.json());

// Department tree endpoint
export const getDepartmentTree = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/tree`).then((r) => r.json());

// Department children endpoint
export const getDepartmentChildren = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/children`).then((r) => r.json());

// Department my-role endpoint
export const getMyDepartmentRole = async (departmentId: string) =>
  authFetch(`/api/departments/${departmentId}/my-role`).then((r) => r.json());

// Accessible departments endpoint
export const getAccessibleDepartments = async () =>
  authFetch(`/api/departments/accessible`).then((r) => r.json());

// Create department child endpoint
export const createDepartmentChild = async (
  parentDepartmentId: string,
  departmentData: any
) =>
  authFetch(`/api/departments/${parentDepartmentId}/children`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(departmentData),
  }).then((r) => r.json());
