import { type NextRequest, NextResponse } from "next/server";
import { ApiClientError } from "@/lib/api";
import { getServerApiClient } from "@/rpc/server-api-client";

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function textResponse(message: string, status: number) {
  return new NextResponse(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const startDate = params.get("start_date") ?? "";
  const endDate = params.get("end_date") ?? "";
  const format = params.get("format") === "pdf" ? "pdf" : "xlsx";

  if (!DATE_ONLY_PATTERN.test(startDate) || !DATE_ONLY_PATTERN.test(endDate)) {
    return textResponse("Parameter unduhan laporan periodik tidak valid.", 400);
  }

  try {
    const file = await getServerApiClient().download("/sppg/reports/export", {
      query: { start_date: startDate, end_date: endDate, format },
    });

    return new NextResponse(file.blob, {
      headers: {
        "content-type": file.contentType ?? "application/octet-stream",
        ...(file.filename
          ? {
              "content-disposition": `attachment; filename="${file.filename}"`,
            }
          : {}),
      },
    });
  } catch (error) {
    if (error instanceof ApiClientError && error.status < 500) {
      return textResponse(error.message, error.status);
    }

    console.error("[export] periodic report download failed", error);

    return textResponse("Gagal mengunduh laporan periodik.", 500);
  }
}
