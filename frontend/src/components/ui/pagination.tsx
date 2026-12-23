import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";

type PaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
  loading?: boolean;
};

export function Pagination({
  page,
  pageSize,
  totalItems,
  itemLabel,
  onPageChange,
  loading = false,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="flex items-center gap-3">
        <span aria-live="polite">
          Showing {start}–{end} of {totalItems} {itemLabel}
        </span>
        {loading && (
          <span role="status" className="inline-flex items-center gap-1.5 text-slate-400">
            <LoaderCircle size={12} className="animate-spin" />
            Updating
          </span>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label={`${itemLabel} pagination`}
          className="flex items-center gap-2 self-end sm:self-auto"
        >
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Go to previous page"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft size={14} />
            Previous
          </button>

          <span aria-current="page" className="min-w-[5rem] text-center font-medium text-slate-700 dark:text-slate-200">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="Go to next page"
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Next
            <ChevronRight size={14} />
          </button>
        </nav>
      )}
    </div>
  );
}
