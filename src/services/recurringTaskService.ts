import { authFetch } from "./api";

export const getAllRecurringTaskConfigs = async () =>
  authFetch("/api/recurring-task-configs").then((r) => r.json());

export const getRecurringTaskConfig = async (id: string) =>
  authFetch(`/api/recurring-task-configs/${id}`).then((r) => r.json());

export const createRecurringTaskConfig = async (data: {
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  interval: number;
  nextRun: string;
}) =>
  authFetch("/api/recurring-task-configs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => r.json());

export const updateRecurringTaskConfig = async (
  id: string,
  data: {
    frequency?: "daily" | "weekly" | "monthly" | "yearly";
    interval?: number;
    nextRun?: string;
    lastRun?: string;
  }
) =>
  authFetch(`/api/recurring-task-configs/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }).then((r) => r.json());

export const deleteRecurringTaskConfig = async (id: string) =>
  authFetch(`/api/recurring-task-configs/${id}`, {
    method: "DELETE",
  });
