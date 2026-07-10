export type DigestFrequency =
  | "daily"
  | "weekly"
  | "bi-weekly"
  | "monthly"
  | "yearly";

export interface DigestConfig {
  id: string;
  name: string;
  departmentId: string;
  isActive: boolean;
  frequency: DigestFrequency;
  sendTime: string; // HH:MM
  startDate: string; // ISO date string
  recipients: string[];
  subject: string;
  introText?: string | null;
  includeKpiSummary: boolean;
  lastSentAt?: string | null; // ISO datetime string
  createdById: string;
  createdAt: string;
  updatedAt: string;
}
