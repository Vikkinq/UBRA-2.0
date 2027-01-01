import type { ReactNode } from "react";

/** One labeled value shown on create/delete review screens. */
export interface ConfirmField {
  label: string;
  value: ReactNode;
}

/** One field that changed between the previous record and the new form values. */
export interface ConfirmChange {
  label: string;
  before: ReactNode;
  after: ReactNode;
}