"use client";

import { ListPaging } from "@/components/reports/list-paging";
import { SppgReportCard } from "@/components/reports/sppg-report-card";
import { SppgReportListSkeleton } from "@/components/reports/sppg-report-list-skeleton";
import { useSppgReportList } from "@/hooks/use-sppg-reports";

export function SppgReportContainer() {
  const list = useSppgReportList();

  if (list.isLoading) {
    return <SppgReportListSkeleton />;
  }

  if (list.isError) {
    return <div className="py-8 text-destructive">Gagal memuat laporan.</div>;
  }

  if (list.items.length === 0) {
    return (
      <div className="rounded-2xl border border-border/60 border-dashed bg-muted/30 px-4 py-10 text-center text-muted-foreground text-sm">
        Belum ada laporan SPPG.
      </div>
    );
  }

  return (
    <div className="page-enter flex w-full flex-col gap-4 sm:gap-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.items.map((report) => (
          <SppgReportCard key={report.id} report={report} />
        ))}
      </div>
      <ListPaging
        feed={list.feed}
        isMobile={list.isMobile}
        pagination={list.pagination}
      />
    </div>
  );
}
