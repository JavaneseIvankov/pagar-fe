import { FeedLoadMoreSentinel } from "./feed-load-more-sentinel";
import { PaginationControls } from "./pagination-controls";

export interface ListPagingProps {
  feed: {
    canLoadMore: boolean;
    isLoadingMore: boolean;
    loadMore: () => void;
  };
  isMobile: boolean;
  pagination: {
    currentPage: number;
    onPageChange: (page: number) => void;
    totalPages: number;
  } | null;
}

/** Page buttons on desktop, an infinite-scroll trigger on mobile. */
export function ListPaging({ feed, isMobile, pagination }: ListPagingProps) {
  if (!isMobile) {
    return pagination ? <PaginationControls {...pagination} /> : null;
  }

  return (
    <>
      <FeedLoadMoreSentinel
        onVisible={feed.loadMore}
        disabled={!feed.canLoadMore}
      />
      {feed.isLoadingMore ? (
        <p className="text-center text-muted-foreground text-sm">
          Memuat laporan berikutnya...
        </p>
      ) : null}
    </>
  );
}
