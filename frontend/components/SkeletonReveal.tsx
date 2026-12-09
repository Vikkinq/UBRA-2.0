"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

type SkeletonRevealProps = {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
  /** Must match the .skeleton-exit duration (ms). */
  exitMs?: number;
};

export function SkeletonReveal({
  loading,
  skeleton,
  children,
  className,
  exitMs = 260,
}: SkeletonRevealProps) {
  const [skeletonMounted, setSkeletonMounted] = useState(loading);

  useEffect(() => {
    if (loading) {
      setSkeletonMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setSkeletonMounted(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [loading, exitMs]);

  return (
    <div className={cn("grid [&>*]:col-start-1 [&>*]:row-start-1", className)}>
      {!loading && <div className="content-reveal min-w-0">{children}</div>}
      {skeletonMounted && (
        <div
          className={cn(
            "min-w-0 bg-background",
            !loading && "z-[1] skeleton-exit",
            loading && "z-[1]",
          )}
          aria-hidden={!loading}
          aria-busy={loading}
        >
          {skeleton}
        </div>
      )}
    </div>
  );
}