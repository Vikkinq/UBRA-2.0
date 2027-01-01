"use client";

import { useEffect } from "react";

const ROOT_ATTR = "data-admin-interactive";

/**
 * Marks the document root while any `/admin` layout is mounted so interactive
 * styles apply to portaled UI (filters, dialogs, sheets) as well as in-layout content.
 */
export function AdminInteractiveScope() {
  useEffect(() => {
    document.documentElement.setAttribute(ROOT_ATTR, "");
    return () => document.documentElement.removeAttribute(ROOT_ATTR);
  }, []);

  return null;
}