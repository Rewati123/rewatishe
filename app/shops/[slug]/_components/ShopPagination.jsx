import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ShopPagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
}) {
  if (totalPages <= 1) return null;

  const startIndex = (currentPage - 1) * itemsPerPage + 1;
  const endIndex = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="mt-8 space-y-4">
      {/* Page info */}
      <p className="text-center text-gray-500 text-sm">
        Showing {startIndex} - {endIndex} of {totalItems} shops
      </p>

      {/* Pagination Controls */}
      <div className="flex items-center justify-center gap-2">
        <Button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          variant="outline"
          size="icon"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>

        <div className="flex items-center gap-1">
          {/* First page */}
          {currentPage > 3 && (
            <>
              <PageButton
                page={1}
                currentPage={currentPage}
                onClick={onPageChange}
              />
              {currentPage > 4 && (
                <span className="px-2 text-gray-400">...</span>
              )}
            </>
          )}

          {/* Page numbers around current */}
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((page) => Math.abs(page - currentPage) <= 2)
            .map((page) => (
              <PageButton
                key={page}
                page={page}
                currentPage={currentPage}
                onClick={onPageChange}
              />
            ))}

          {/* Last page */}
          {currentPage < totalPages - 2 && (
            <>
              {currentPage < totalPages - 3 && (
                <span className="px-2 text-gray-400">...</span>
              )}
              <PageButton
                page={totalPages}
                currentPage={currentPage}
                onClick={onPageChange}
              />
            </>
          )}
        </div>

        <Button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          variant="outline"
          size="icon"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}

function PageButton({
  page,
  currentPage,
  onClick,
}) {
  const isActive = page === currentPage;
  return (
    <Button
      onClick={() => onClick(page)}
      variant={isActive ? "default" : "outline"}
      size="sm"
      className="min-w-[40px]"
    >
      {page}
    </Button>
  );
}