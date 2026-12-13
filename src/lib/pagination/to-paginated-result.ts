import type { ApiPaginationMeta, TPaginatedResult } from "@/types";
import { REPORT_LIST_PAGE_SIZE } from "./constants";

export type PageParams = {
  limit: number;
  page: number;
};

function toPositiveInt(value: unknown, fallback: number) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0 ? Math.floor(number) : fallback;
}

/** Clamps caller-supplied paging to positive integers. */
export function normalizePageParams(
  params: Partial<PageParams> | undefined,
  defaultLimit = REPORT_LIST_PAGE_SIZE,
): PageParams {
  return {
    page: toPositiveInt(params?.page, 1),
    limit: toPositiveInt(params?.limit, defaultLimit),
  };
}

/**
 * Wraps a page of items with pagination info. Missing or invalid meta from
 * the backend falls back to the requested page and the items received.
 */
export function toPaginatedResult<TItem>(
  items: TItem[],
  meta: ApiPaginationMeta | undefined,
  requested: PageParams,
): TPaginatedResult<TItem> {
  const limit = toPositiveInt(meta?.limit, requested.limit);
  const page = toPositiveInt(meta?.currentPage, requested.page);
  const totalItems = toPositiveInt(meta?.totalItems, items.length);
  const totalPages = toPositiveInt(
    meta?.totalPages,
    Math.max(1, Math.ceil(totalItems / limit)),
  );

  return {
    items,
    meta: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
    },
  };
}
