import Link from "next/link";
import { SppgReportImage } from "@/components/reports/sppg-report-image";
import { Card } from "@/components/ui/card";
import type { TSppgReport } from "@/types";

export interface SppgReportRelatedReportsProps {
  reports: TSppgReport[];
}

export function SppgReportRelatedReports({
  reports,
}: SppgReportRelatedReportsProps) {
  return (
    <div className="mt-2 flex flex-col gap-3">
      <h3 className="mb-1 font-bold text-base">Laporan Terkait</h3>
      {reports.map((report) => (
        <Link key={report.id} href={`/laporan-sppg/${report.id}`}>
          <Card
            key={report.id}
            className="w-full cursor-pointer rounded-xl border-2 border-foreground/10 p-3.5 shadow-none transition-[background-color,border-color,transform] hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-muted/50"
          >
            <div className="flex h-full items-center gap-4">
              <div className="relative h-[70px] w-[70px] flex-shrink-0 overflow-hidden rounded-lg border border-border/5 bg-muted">
                <SppgReportImage
                  compact
                  src={report.imageUrl}
                  alt={report.title}
                  className="object-cover"
                />
              </div>
              <div className="flex h-full w-full min-w-0 flex-col justify-center">
                <div className="mb-1 font-semibold text-primary text-xs uppercase tracking-wider">
                  {report.author.sppgName}
                </div>
                <div className="mb-1 line-clamp-1 font-bold text-foreground text-sm leading-tight">
                  {report.title}
                </div>
                {report.totalPortion > 0 && (
                  <div className="font-medium text-muted-foreground text-xs">
                    {new Intl.NumberFormat("id-ID").format(report.totalPortion)}{" "}
                    porsi
                  </div>
                )}
              </div>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
