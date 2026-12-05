"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { adminNavLabelBySegment } from "@/lib/admin-nav-items";

function toLabel(segment: string) {
  return (
    adminNavLabelBySegment[segment] ??
    segment.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

export function AdminBreadcrumbs() {
  const pathname = usePathname();
  const segments = pathname?.split("/").filter(Boolean) ?? [];
  const adminSegments = segments[0] === "admin" ? segments.slice(1) : segments;

  const crumbs: { href: string; label: string }[] = [];
  const pathParts: string[] = ["admin"];

  for (const segment of adminSegments) {
    pathParts.push(segment);

    if (/^\d+$/.test(segment)) {
      continue;
    }

    const label =
      segment === "create" ? "Create" : segment === "edit" ? "Edit" : toLabel(segment);

    crumbs.push({
      href: `/${pathParts.join("/")}`,
      label,
    });
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/admin/dashboard" />} aria-label="Go to admin dashboard">
            <Home className="size-4" />
          </BreadcrumbLink>
        </BreadcrumbItem>

        {crumbs.length > 0 && <BreadcrumbSeparator />}

        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;

          return (
            <Fragment key={crumb.href}>
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={crumb.href} />}>{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast ? <BreadcrumbSeparator /> : null}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}