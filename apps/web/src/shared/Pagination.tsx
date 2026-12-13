import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Page } from "../api/types";

export function pageRowNumber(
  result: Pick<Page<unknown>, "page" | "pageSize">,
  index: number,
) {
  return (result.page - 1) * result.pageSize + index + 1;
}

export function Pagination<T>({
  result,
  onPageChange,
}: {
  result: Page<T>;
  onPageChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  if (pages === 1) return null;
  return (
    <nav className="pagination" aria-label="List pages">
      <span>
        {pageRowNumber(result, 0)}–
        {Math.min(result.page * result.pageSize, result.total)} of{" "}
        {result.total}
      </span>
      <div>
        <button
          className="secondary"
          disabled={result.page === 1}
          onClick={() => onPageChange(result.page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={18} /> Previous
        </button>
        <span aria-live="polite">
          Page {result.page} of {pages}
        </span>
        <button
          className="secondary"
          disabled={result.page >= pages}
          onClick={() => onPageChange(result.page + 1)}
          aria-label="Next page"
        >
          Next <ChevronRight size={18} />
        </button>
      </div>
    </nav>
  );
}
