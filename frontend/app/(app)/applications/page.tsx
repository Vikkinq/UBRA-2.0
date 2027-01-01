"use client";

import { useEffect, useState } from "react";
import { Plus, Inbox, Eye, Pencil, Trash2 } from "lucide-react";

import { AppHeader } from "@/components/AppHeader";
import { AppPagination } from "@/components/AppPagination";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { JobApplication, PaginationMeta } from "@/lib/types/job-applications";
import { getCompanyDisplayName, formatSalaryRange, formatAppliedDate } from "@/lib/format";
import { api } from "@/lib/api";
import { notify, getApiErrorMessage } from "@/components/Toast";

import { FormModal } from "@/components/FormModal";
import { ApplicationFormFields, emptyApplicationFormValues, type ApplicationFormValues } from "@/components/app/applications/ApplicationFormFields";
import { ApplicationQuickView } from "@/components/app/applications/ApplicationQuickView";
import { StatusSelect } from "@/components/StatusSelect";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ConfirmCreateModal } from "@/components/modals/ConfirmCreateModal";
import { ConfirmUpdateModal } from "@/components/modals/ConfirmUpdateModal";
import {
  getApplicationDraftItemName,
  getApplicationFormChanges,
  getApplicationFormSummaryFields,
  getApplicationItemName,
  getApplicationSummaryFields,
  type ApplicationConfirmContext,
} from "@/components/app/applications/ApplicationConfirm";
import type { FilterOption, CompanyOption } from "@/lib/types/job-applications";
import { AppToolbar } from "@/components/AppToolbar";
import {
  applicationFiltersToSearchParams,
  buildApplicationFilterFields,
  emptyApplicationListFilters,
} from "@/lib/application-list-filters";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [appliedFilters, setAppliedFilters] = useState(emptyApplicationListFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusOptions, setStatusOptions] = useState<FilterOption[]>([]);
  const [employmentTypeOptions, setEmploymentTypeOptions] = useState<FilterOption[]>([]);
  const [sourceOptions, setSourceOptions] = useState<FilterOption[]>([]);
  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);
  const [industryOptions, setIndustryOptions] = useState<FilterOption[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formValues, setFormValues] = useState<ApplicationFormValues>(emptyApplicationFormValues);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  // null = the modal is in "Add" mode, a number = we're editing that application
  const [editingId, setEditingId] = useState<string | null>(null);
  // true when the edit was started from the QuickView drawer, so we can go back to it afterwards
  const [returnToQuickView, setReturnToQuickView] = useState(false);

  // Delete confirmation. The target is kept after closing so the dialog content
  // doesn't disappear mid close-animation.
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // true when the delete was started from the QuickView drawer, so Cancel can go back to it
  const [deleteFromQuickView, setDeleteFromQuickView] = useState(false);

  // Row ids with a status change in flight, so their select can show a spinner
  // and reject further changes while saving.
  const [savingStatusIds, setSavingStatusIds] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  /** Form values when edit started — used to build before/after on update confirm. */
  const [editBaseline, setEditBaseline] = useState<ApplicationFormValues | null>(null);

  // QuickView: we only store the id; the application itself is derived from the loaded list.
  const [quickViewId, setQuickViewId] = useState<string | null>(null);

  const quickViewIndex = applications.findIndex((application) => application.ulid === quickViewId);
  const quickViewApplication = quickViewIndex >= 0 ? applications[quickViewIndex] : null;

  const quickViewNav = quickViewApplication
    ? {
        index: quickViewIndex,
        total: applications.length,
        onPrev: () => setQuickViewId(applications[quickViewIndex - 1].ulid),
        onNext: () => setQuickViewId(applications[quickViewIndex + 1].ulid),
      }
    : undefined;

  function buildApplicationPayload(values: ApplicationFormValues) {
    return {
      company_id: values.companyMode === "existing" && values.companyId ? Number(values.companyId) : null,
      company_name: values.companyMode === "new" ? values.companyName || null : null,
      industry_id: values.companyMode === "new" && values.industryId ? Number(values.industryId) : null,
      status_id: values.statusId ? Number(values.statusId) : null,
      employment_type_id: values.employmentTypeId ? Number(values.employmentTypeId) : null,
      source_id: values.sourceId ? Number(values.sourceId) : null,
      job_title: values.jobTitle,
      job_url: values.jobUrl || null,
      location: values.location || null,
      salary_min: values.salaryMin ? Number(values.salaryMin) : null,
      salary_max: values.salaryMax ? Number(values.salaryMax) : null,
      salary_currency: values.salaryCurrency || null,
      applied_at: values.appliedAt || null,
      notes: values.notes || null,
    };
  }

  // Maps a saved application back into the form's shape (the reverse of buildApplicationPayload).
  function buildFormValues(application: JobApplication): ApplicationFormValues {
    const hasCompany = application.company !== null;

    return {
      ...emptyApplicationFormValues,
      companyMode: hasCompany ? "existing" : "new",
      companyId: application.company ? String(application.company.id) : "",
      companyName: hasCompany ? "" : (application.company_name ?? ""),
      industryId: "",
      statusId: String(application.status.id),
      employmentTypeId: application.employment_type ? String(application.employment_type.id) : "",
      sourceId: application.source ? String(application.source.id) : "",
      jobTitle: application.job_title,
      jobUrl: application.job_url ?? "",
      location: application.location ?? "",
      salaryMin: application.salary_min ? String(Number(application.salary_min)) : "",
      salaryMax: application.salary_max ? String(Number(application.salary_max)) : "",
      salaryCurrency: application.salary_currency ?? emptyApplicationFormValues.salaryCurrency,
      // <input type="date"> needs YYYY-MM-DD, even if the API returns a full datetime
      appliedAt: application.applied_at ? application.applied_at.slice(0, 10) : "",
      notes: application.notes ?? "",
    };
  }

  const confirmContext: ApplicationConfirmContext = {
    statusOptions,
    employmentTypeOptions,
    sourceOptions,
    companyOptions,
    industryOptions,
  };

  const isEditMode = editingId !== null;
  const applicationFormChanges =
    isEditMode && editBaseline ? getApplicationFormChanges(editBaseline, formValues, confirmContext) : { changes: [], unchanged: [] };

  function openCreateModal() {
    setEditingId(null);
    setEditBaseline(null);
    setFormValues(emptyApplicationFormValues);
    setConfirmError(null);
    setIsModalOpen(true);
  }

  function openEditModal(application: JobApplication, fromQuickView = false) {
    const baseline = buildFormValues(application);
    setEditingId(application.ulid);
    setEditBaseline(baseline);
    setReturnToQuickView(fromQuickView);
    setFormValues(baseline);
    setConfirmError(null);
    setQuickViewId(null); // the drawer closes while the modal is open
    setIsModalOpen(true);
  }

  // Runs on Cancel, Esc, X, and after a successful save. If the edit started from
  // the QuickView, it brings the drawer back so the user lands where they started.
  function handleModalOpenChange(open: boolean) {
    setIsModalOpen(open);

    if (!open && !isConfirmOpen && editingId !== null) {
      if (returnToQuickView) setQuickViewId(editingId);
      setEditingId(null);
      setEditBaseline(null);
      setReturnToQuickView(false);
    }

    if (!open && !isConfirmOpen) {
      setEditBaseline(null);
    }
  }

  function handleConfirmOpenChange(open: boolean) {
    if (isSubmitting) return;
    setIsConfirmOpen(open);

    if (!open) {
      setConfirmError(null);
      setIsModalOpen(true);
    }
  }

  async function handleStatusChange(application: JobApplication, option: FilterOption) {
    const previousStatus = application.status;
    const optimisticStatus = {
      id: option.value,
      name: option.label ?? previousStatus.name,
    };

    setSavingStatusIds((ids) => new Set(ids).add(application.ulid));
    setApplications((rows) => rows.map((row) => (row.ulid === application.ulid ? { ...row, status: optimisticStatus } : row)));

    try {
      const res = await api.patch(`/job-applications/${application.ulid}/status`, { status_id: option.value });
      const saved: JobApplication | undefined = res.data?.data ?? res.data;

      // Reconcile with the server's copy in case its name/casing differs from the option label.
      if (saved?.status) {
        setApplications((rows) => rows.map((row) => (row.ulid === application.ulid ? { ...row, status: saved.status } : row)));
      }

      notify.edit("Status Updated", {
        itemName: getApplicationItemName(application),
        description: `moved to ${optimisticStatus.name}.`,
      });
    } catch (err) {
      console.error(err);
      // Roll back: the request failed, so the row shouldn't keep showing the new status.
      setApplications((rows) => rows.map((row) => (row.ulid === application.ulid ? { ...row, status: previousStatus } : row)));
      notify.error("Status Change Failed", {
        itemName: getApplicationItemName(application),
        description: getApiErrorMessage(err),
      });
    } finally {
      setSavingStatusIds((ids) => {
        const next = new Set(ids);
        next.delete(application.ulid);
        return next;
      });
    }
  }

  function openDeleteDialog(application: JobApplication, fromQuickView = false) {
    setDeleteTarget(application);
    setDeleteFromQuickView(fromQuickView);
    setDeleteError(null);
    setQuickViewId(null); // the drawer closes while the dialog is open
    setIsDeleteOpen(true);
  }

  // Runs on Cancel, Esc and X (not after a successful delete). If the delete started
  // from the drawer, go back to it.
  function handleDeleteOpenChange(open: boolean) {
    setIsDeleteOpen(open);

    if (!open && deleteTarget && deleteFromQuickView) {
      setQuickViewId(deleteTarget.ulid);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const itemName = getApplicationItemName(deleteTarget);

      await api.delete(`/job-applications/${deleteTarget.ulid}`);

      setIsDeleteOpen(false);
      notify.delete("Successfully Deleted!", {
        itemName,
        description: "has been permanently removed.",
      });

      // Deleting the last item on a page beyond the first would leave an empty page.
      // Changing `page` already triggers a refetch, so only refresh manually otherwise.
      if (applications.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setRefreshKey((k) => k + 1);
      }
    } catch (err) {
      console.error(err);
      setDeleteError(`Couldn't delete this application. ${getApiErrorMessage(err)}`);
    } finally {
      setIsDeleting(false);
    }
  }

  /** Step 1: validate the form, then open the create/update confirmation modal. */
  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isEditMode && editBaseline) {
      const { changes } = getApplicationFormChanges(editBaseline, formValues, confirmContext);
      if (changes.length === 0) {
        notify.info("No changes", { description: "Update one or more fields before saving." });
        return;
      }
    }

    setConfirmError(null);
    setIsModalOpen(false);
    setIsConfirmOpen(true);
  }

  /** Step 2: user confirmed — send the API request. */
  async function handleConfirmSave() {
    setIsSubmitting(true);
    setConfirmError(null);

    const isEdit = editingId !== null;
    const draftName = getApplicationDraftItemName(formValues, confirmContext) ?? "Your application";

    try {
      const payload = buildApplicationPayload(formValues);
      const res = isEdit ? await api.put(`/job-applications/${editingId}`, payload) : await api.post("/job-applications", payload);
      const saved: JobApplication | undefined = res.data?.data ?? res.data;
      const itemName = saved?.job_title ? getApplicationItemName(saved) : draftName;

      if (!isEdit) setPage(1);

      setIsConfirmOpen(false);
      setIsModalOpen(false);
      setEditingId(null);
      setEditBaseline(null);
      setReturnToQuickView(false);
      setRefreshKey((k) => k + 1);

      if (isEdit) {
        notify.edit("Successfully Updated!", {
          itemName,
          description: "has been updated.",
        });
      } else {
        notify.create("Successfully Created!", {
          itemName,
          description: "has been added to your applications.",
        });
      }
    } catch (err) {
      console.error(err);
      setConfirmError(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }
  // Debounce: only update debouncedSearch 350ms after typing stops
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    let cancelled = false;

    async function loadApplications() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(page),
          ...(debouncedSearch && { search: debouncedSearch }),
        });
        const filterParams = applicationFiltersToSearchParams(appliedFilters);
        filterParams.forEach((value, key) => params.set(key, value));

        const { data: res } = await api.get(`/job-applications?${params.toString()}`);

        if (!cancelled) {
          setApplications(res.data);
          setMeta(res.meta);
          setStatusOptions(res.statuses);
          setEmploymentTypeOptions(res.employmentTypes);
          setSourceOptions(res.sources);
          setCompanyOptions(res.companies);
          setIndustryOptions(res.industries);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load applications.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadApplications();

    return () => {
      cancelled = true;
    };
  }, [page, debouncedSearch, appliedFilters, refreshKey]);

  const applicationFilterFields = buildApplicationFilterFields(
    statusOptions,
    employmentTypeOptions,
    sourceOptions,
    companyOptions,
  );

  return (
    <div className="flex flex-col gap-6">
      <AppHeader title="Job Applications" description="Track and manage every application you've submitted." />

      <AppToolbar
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search applications…"
        filterFields={applicationFilterFields}
        filterAppliedValues={appliedFilters}
        onFilterApply={(values) => {
          setAppliedFilters(values);
          setPage(1);
        }}
        onFilterClear={() => {
          setAppliedFilters(emptyApplicationListFilters);
          setPage(1);
        }}
        recordCount={meta?.total ?? null}
        recordCountNoun="application"
        recordCountLoading={loading}
        actions={
          <Button className="gap-2" onClick={openCreateModal}>
            <Plus className="size-4" />
            Add Application
          </Button>
        }
      />

      <div className="overflow-hidden rounded-lg border border-border">
        {error && <div className="px-4 py-3 text-sm text-destructive">{error}</div>}

        {loading ? (
          <div className="flex items-center justify-center px-6 py-16 text-sm text-muted-foreground">Loading applications...</div>
        ) : applications.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Inbox className="size-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">No applications yet</p>
              <p className="mt-1 max-w-xs text-sm text-muted-foreground">Start tracking your job search by adding your first application.</p>
            </div>
            <Button className="mt-2 gap-2" onClick={openCreateModal}>
              <Plus className="size-4" />
              Add Application
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Applied Date</TableHead>
                <TableHead>Company</TableHead>
                <TableHead>Job Position</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Employment Type</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Salary</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="w-32">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((application) => (
                <TableRow key={application.ulid} data-state={application.ulid === quickViewId ? "selected" : undefined}>
                  <TableCell className="text-muted-foreground">{formatAppliedDate(application.applied_at)}</TableCell>
                  <TableCell className="font-medium text-foreground">{getCompanyDisplayName(application)}</TableCell>
                  <TableCell className="text-muted-foreground">{application.job_title}</TableCell>
                  <TableCell>
                    <StatusSelect
                      value={String(application.status.id)}
                      label={application.status.name}
                      options={statusOptions}
                      isSaving={savingStatusIds.has(application.ulid)}
                      onChange={(option) => handleStatusChange(application, option)}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{application.employment_type?.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{application.location ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{formatSalaryRange(application)}</TableCell>
                  <TableCell className="max-w-48 truncate text-muted-foreground">{application.notes ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={`Quick view ${application.job_title}`}
                        onClick={() => setQuickViewId(application.ulid)}
                      >
                        <Eye className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={`Edit ${application.job_title}`}
                        onClick={() => openEditModal(application)}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-destructive"
                        aria-label={`Delete ${application.job_title}`}
                        onClick={() => openDeleteDialog(application)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <AppPagination meta={meta} onPageChange={setPage} noun="application" loading={loading} />
      </div>

      {/* Modal */}
      <FormModal
        open={isModalOpen}
        onOpenChange={handleModalOpenChange}
        title={editingId !== null ? "Edit Application" : "Add Application"}
        description={editingId !== null ? "Update the details of this application." : "Track a new job application."}
        submitLabel={editingId !== null ? "Save Changes" : "Save"}
        onSubmit={handleFormSubmit}
        isSubmitting={isSubmitting}
      >
        <ApplicationFormFields
          values={formValues}
          onChange={setFormValues}
          statusOptions={statusOptions}
          employmentTypeOptions={employmentTypeOptions}
          sourceOptions={sourceOptions}
          companyOptions={companyOptions}
          industryOptions={industryOptions}
        />
      </FormModal>

      {/* QuickView Drawer */}
      <ApplicationQuickView
        application={quickViewApplication}
        statusOptions={statusOptions}
        nav={quickViewNav}
        onClose={() => setQuickViewId(null)}
        onEdit={(application) => openEditModal(application, true)}
        onDelete={(application) => openDeleteDialog(application, true)}
      />

      {isEditMode ? (
        <ConfirmUpdateModal
          open={isConfirmOpen}
          onOpenChange={handleConfirmOpenChange}
          entity="Job Application"
          itemName={getApplicationDraftItemName(formValues, confirmContext) ?? undefined}
          changes={applicationFormChanges.changes}
          unchanged={applicationFormChanges.unchanged}
          onConfirm={handleConfirmSave}
          isLoading={isSubmitting}
          error={confirmError}
        />
      ) : (
        <ConfirmCreateModal
          open={isConfirmOpen}
          onOpenChange={handleConfirmOpenChange}
          entity="Job Application"
          itemName={getApplicationDraftItemName(formValues, confirmContext) ?? undefined}
          fields={getApplicationFormSummaryFields(formValues, confirmContext)}
          onConfirm={handleConfirmSave}
          isLoading={isSubmitting}
          error={confirmError}
        />
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <ConfirmDialog
          open={isDeleteOpen}
          onOpenChange={handleDeleteOpenChange}
          type="delete"
          entity="Job Application"
          itemName={getApplicationItemName(deleteTarget)}
          fields={getApplicationSummaryFields(deleteTarget)}
          onConfirm={handleDelete}
          isLoading={isDeleting}
          error={deleteError}
        />
      )}
    </div>
  );
}
