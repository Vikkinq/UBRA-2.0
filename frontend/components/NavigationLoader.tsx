"use client";

import { usePathname } from "next/navigation";

import { SkeletonLoader } from "@/components/SkeletonLoader";
import { resolveAdminSkeletonVariant, type SkeletonVariant } from "@/lib/admin-skeleton-variant";
import { cn } from "@/lib/utils";

type NavigationLoaderProps = {
  /** Override auto-detection from the current pathname. */
  variant?: SkeletonVariant;
  className?: string;
  /** Wait ~150ms before showing, so fast navigations never flash a skeleton. Default: true. */
  delayed?: boolean;
};

/**
 * Shell for route-transition loading. Renders {@link SkeletonLoader} today; later can swap in
 * branded full-page loaders for public routes without changing call sites.
 */
export function NavigationLoader({ variant, className, delayed = true }: NavigationLoaderProps) {
  const pathname = usePathname();
  const resolvedVariant = variant ?? resolveAdminSkeletonVariant(pathname);

  return (
    <SkeletonLoader
      variant={resolvedVariant}
      layout="page"
      className={cn(delayed && "skeleton-delayed", className)}
    />
  );
}