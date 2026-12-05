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
import { useAdminBreadcrumbOverride } from "@/components/admin/AdminBreadcrumbContext";
import { adminNavLabelBySegment } from "@/lib/admin-nav-items";

function toLabel(segment: string) {
  return (
    adminNavLabelBySegment[segment] ??
    segment.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

function crumbsFromPathname(pathname: string | null) {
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

  return crumbs;
}

export function AdminBreadcrumbs() {
  const pathname = usePathname();
  const override = useAdminBreadcrumbOverride();

  const crumbs =
    override?.map((crumb) => ({
      label: crumb.label,
      href: crumb.href,
    })) ?? crumbsFromPathname(pathname);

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
          const key = `${crumb.label}-${crumb.href ?? "page"}-${index}`;

          return (
            <Fragment key={key}>
              <BreadcrumbItem>
                {isLast || !crumb.href ? (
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