"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MasterdataTable } from "@/components/admin/masterdata/MasterdataTable";
import { MasterdataTabs } from "@/components/admin/masterdata/MasterdataTabs";
import {
  DEFAULT_MASTERDATA_TAB,
  isMasterdataTab,
  type MasterdataTabId,
} from "@/lib/masterdata-tabs";

export default function AdminMasterdataPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab: MasterdataTabId = isMasterdataTab(tabParam) ? tabParam : DEFAULT_MASTERDATA_TAB;

  useEffect(() => {
    if (tabParam != null && !isMasterdataTab(tabParam)) {
      router.replace(`?tab=${DEFAULT_MASTERDATA_TAB}`);
    }
  }, [tabParam, router]);

  function handleTabChange(nextTab: MasterdataTabId) {
    router.replace(`?tab=${nextTab}`);
  }

  return (
    <div>
      <AdminPageHeader
        title="General Masterdata"
        description="Maintain shared lookup data used across the application."
      />

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <MasterdataTabs activeTab={tab} onTabChange={handleTabChange} />
        <MasterdataTable key={tab} type={tab} />
      </div>
    </div>
  );
}