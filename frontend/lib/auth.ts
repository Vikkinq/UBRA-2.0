// frontend/lib/auth.ts
import { cookies } from "next/headers";

import { serverApiFetchBase } from "@/lib/server-api";

export type CareerProfile = {
  id: number;
  user_id: number;
  professional_title: string | null;
  summary: string | null;
  phone: string | null;
  location: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  facebook_url: string | null;
  photo_url: string | null;
};

export type AuthUserPlan = {
  name: string;
  slug: string;
  /** True when the default plan's features apply because there is no paid-up subscription (e.g. pending payment). */
  is_fallback: boolean;
  subscription: {
    plan_name: string | null;
    status: string;
    billing_cycle: "monthly" | "yearly";
    period_ends: string | null;
  } | null;
  /** Feature key to limit; null means unlimited. */
  features: Record<string, number | null>;
};

export type AuthUser = {
  ulid: string;
  user_code: string;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
  career_profile: CareerProfile | null;
  plan?: AuthUserPlan | null;
};

export async function getServerUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();

  const res = await fetch(`${serverApiFetchBase()}/user`, {
    headers: {
      Cookie: cookieStore.toString(),
      Referer: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    },
    cache: "no-store",
  });

  if (!res.ok) return null;
  return res.json();
}
