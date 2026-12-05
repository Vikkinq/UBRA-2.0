import type { PaginationMeta } from "@/lib/types/job-applications";

export type AdminUserStatus = "active" | "suspended";

export type AdminUserCounts = {
  applications: number;
  interviews: number;
  documents: number;
};

export type AdminUser = {
  id: number;
  user_code: string;
  name: string;
  username: string | null;
  email: string;
  contact: string | null;
  avatar_url: string | null;
  status: AdminUserStatus;
  role: string | null;
  roles: string[];
  counts?: AdminUserCounts;
  created_at: string | null;
  updated_at: string | null;
  deleted_at?: string | null;
};

export type AdminRoleOption = {
  id: number;
  name: string;
};

export type AdminUsersListResponse = {
  data: AdminUser[];
  meta: PaginationMeta;
};

export type AdminUserFormValues = {
  name: string;
  email: string;
  username: string;
  contact: string;
  role: string;
  password: string;
  password_confirmation: string;
  status: AdminUserStatus;
};

export const emptyAdminUserFormValues: AdminUserFormValues = {
  name: "",
  email: "",
  username: "",
  contact: "",
  role: "user",
  password: "",
  password_confirmation: "",
  status: "active",
};