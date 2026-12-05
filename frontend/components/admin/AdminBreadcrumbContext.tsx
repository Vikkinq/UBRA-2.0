"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type AdminBreadcrumbCrumb = {
  label: string;
  href?: string;
};

type AdminBreadcrumbContextValue = {
  trail: AdminBreadcrumbCrumb[] | null;
  setTrail: (trail: AdminBreadcrumbCrumb[] | null) => void;
};

const AdminBreadcrumbContext = createContext<AdminBreadcrumbContextValue | null>(null);

export function AdminBreadcrumbProvider({ children }: { children: ReactNode }) {
  const [trail, setTrailState] = useState<AdminBreadcrumbCrumb[] | null>(null);
  const setTrail = useCallback((next: AdminBreadcrumbCrumb[] | null) => setTrailState(next), []);

  const value = useMemo(() => ({ trail, setTrail }), [trail, setTrail]);

  return <AdminBreadcrumbContext.Provider value={value}>{children}</AdminBreadcrumbContext.Provider>;
}

export function useAdminBreadcrumbOverride(): AdminBreadcrumbCrumb[] | null {
  return useContext(AdminBreadcrumbContext)?.trail ?? null;
}

function useSetAdminBreadcrumbTrail() {
  const ctx = useContext(AdminBreadcrumbContext);
  if (!ctx) {
    throw new Error("useAdminBreadcrumbTrail must be used within AdminBreadcrumbProvider");
  }
  return ctx.setTrail;
}

/** Replace auto breadcrumbs for the current page (cleared on unmount). */
export function useAdminBreadcrumbTrail(trail: AdminBreadcrumbCrumb[] | null) {
  const setTrail = useSetAdminBreadcrumbTrail();

  useEffect(() => {
    setTrail(trail);
    return () => setTrail(null);
  }, [setTrail, trail]);
}