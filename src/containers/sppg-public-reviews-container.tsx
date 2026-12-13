"use client";

import { SppgPublicReviewsSkeleton } from "@/components/dashboard/sppg/public-reviews-skeleton";
import { SppgPublicReviewsTable } from "@/components/dashboard/sppg/public-reviews-table";
import { ListPaging } from "@/components/reports/list-paging";
import { PublicReportCard } from "@/components/reports/public-report-card";
import { useSppgReviewList } from "@/hooks/use-sppg-reviews";

export function SppgPublicReviewsContainer() {
  const list = useSppgReviewList();

  if (list.isLoading) {
    return <SppgPublicReviewsSkeleton />;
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
      {list.isMobile ? (
        <div className="grid grid-cols-1 gap-4">
          {list.items.map((review) => (
            <PublicReportCard
              key={review.id}
              review={review}
              showSppgName={false}
            />
          ))}
        </div>
      ) : (
        <SppgPublicReviewsTable reviews={list.items} />
      )}
      <ListPaging
        feed={list.feed}
        isMobile={list.isMobile}
        pagination={list.pagination}
      />
    </div>
  );
}
