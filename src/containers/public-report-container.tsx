"use client";

import { ListPaging } from "@/components/reports/list-paging";
import { PublicReportCard } from "@/components/reports/public-report-card";
import { PublicReportListSkeleton } from "@/components/reports/public-report-list-skeleton";
import { usePublicReviewList } from "@/hooks/use-public-reviews";

export function PublicReportContainer() {
  const list = usePublicReviewList();

  if (list.isLoading) {
    return <PublicReportListSkeleton />;
  }

  if (list.isError) {
    return <div className="py-8 text-destructive">Gagal memuat laporan.</div>;
  }

  if (list.items.length === 0) {
    return (
      <div className="rounded-2xl border border-border/60 border-dashed bg-muted/30 px-4 py-10 text-center text-muted-foreground text-sm">
        Belum ada laporan masyarakat.
      </div>
    );
  }

  return (
    <div className="page-enter flex w-full flex-col gap-4 sm:gap-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.items.map((review) => (
          <PublicReportCard key={review.id} review={review} />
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
