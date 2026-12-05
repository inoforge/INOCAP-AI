export const STATUSES = ["new", "in_progress", "resolved", "archived"] as const;
export const CATEGORIES = ["general", "career", "student", "skills", "opportunities", "finance"] as const;
export type Status = (typeof STATUSES)[number];
export type Category = (typeof CATEGORIES)[number];
export const STATUS_LABEL: Record<Status, string> = { new: "New", in_progress: "In progress", resolved: "Resolved", archived: "Archived" };
export const CATEGORY_LABEL: Record<Category, string> = { general: "General", career: "Career", student: "Student", skills: "Skills & learning", opportunities: "Opportunities", finance: "Finance" };

export interface Submission {
  id: string; name: string; email: string; category: Category; subject: string; message: string;
  status: Status; aiResponse: string | null; createdAt: string; updatedAt: string;
}
export interface SubmissionList { items: Submission[]; total: number; page: number; pageSize: number }
export interface Stats { total: number; last7Days: number; aiAnswered: number; byStatus: Record<Status, number>; byCategory: Record<Category, number> }
export interface Settings { siteTitle: string; welcomeMessage: string; acceptingSubmissions: boolean; aiEnabled: boolean }
export interface PublicSettings extends Settings { aiAvailable: boolean }
