"use client";

/**
 * ListingReviewsExport
 * Export listing reviews as CSV or JSON.
 * Uses prepareReviewExport from listing-reviews utils.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Download,
  FileText,
  Code2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { prepareReviewExport, getFilterSummary } from "@/lib/utils/reviews/listing-reviews";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildFilename(format, shopId) {
  const date = new Date().toISOString().slice(0, 10);
  return `listing-reviews-${shopId ? shopId.slice(0, 8) : "export"}-${date}.${format}`;
}

// ─── Main Component ───────────────────────────────────────────────────────────
/**
 * @param {{
 *   shopId: string,
 *   reviews: Array,
 *   filters: Object,
 *   disabled: boolean,
 * }} props
 */
export default function ListingReviewsExport({
  shopId,
  reviews = [],
  filters = {},
  disabled = false,
}) {
  const [exporting, setExporting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState(null);
  const [status, setStatus] = useState(null); // null | 'success' | 'error'

  const total = reviews.length;
  const filterSummary = getFilterSummary(filters);
  const hasFilters = filterSummary.length > 0;

  const handleExport = async (format) => {
    if (total === 0) return;
    setSelectedFormat(format);
    setConfirmOpen(true);
  };

  const runExport = async () => {
    if (!selectedFormat) return;

    setExporting(true);
    setStatus(null);

    try {
      const content = prepareReviewExport(reviews, selectedFormat);

      if (!content || content === "[]" || content === "") {
        throw new Error("No data to export");
      }

      const mimeType =
        selectedFormat === "json"
          ? "application/json"
          : "text/csv;charset=utf-8;";

      downloadFile(content, buildFilename(selectedFormat, shopId), mimeType);
      setStatus("success");
      setTimeout(() => {
        setConfirmOpen(false);
        setStatus(null);
      }, 1200);
    } catch (err) {
      console.error("[ListingReviewsExport] export failed:", err);
      setStatus("error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || total === 0}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export
            {total > 0 && (
              <Badge variant="secondary" className="ml-1 text-xs">
                {total}
              </Badge>
            )}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel className="text-xs text-gray-500">
            Export {total} review{total !== 1 ? "s" : ""}
            {hasFilters && " (filtered)"}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            onClick={() => handleExport("csv")}
            className="cursor-pointer"
          >
            <FileText className="h-4 w-4 mr-2 text-green-500" />
            Export as CSV
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => handleExport("json")}
            className="cursor-pointer"
          >
            <Code2 className="h-4 w-4 mr-2 text-blue-500" />
            Export as JSON
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Confirm Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Download className="h-5 w-5 text-blue-500" />
              Export Listing Reviews
            </DialogTitle>
          </DialogHeader>

          <div className="py-2 space-y-3">
            <p className="text-sm text-gray-700">
              Exporting{" "}
              <span className="font-semibold">{total} review{total !== 1 ? "s" : ""}</span>{" "}
              as{" "}
              <span className="uppercase font-semibold text-blue-600">
                {selectedFormat}
              </span>
              .
            </p>

            {hasFilters && (
              <div className="bg-yellow-50 rounded-md p-3">
                <p className="text-xs font-medium text-yellow-700 mb-1">
                  Active filters applied:
                </p>
                <ul className="text-xs text-yellow-600 list-disc list-inside space-y-0.5">
                  {filterSummary.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Exported columns info */}
            <div className="bg-gray-50 rounded-md p-3">
              <p className="text-xs font-medium text-gray-600 mb-1">
                Included columns:
              </p>
              <p className="text-xs text-gray-500 leading-relaxed">
                id, listing_title, rating, title, review_text, reviewer,
                is_verified_purchase, status, helpful_count, not_helpful_count,
                reply_count, created_at, sentiment
              </p>
            </div>

            {/* Status feedback */}
            {status === "success" && (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm">Download started!</span>
              </div>
            )}
            {status === "error" && (
              <div className="flex items-center gap-2 text-red-500">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">Export failed. Please try again.</span>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={exporting}
            >
              Cancel
            </Button>
            <Button
              onClick={runExport}
              disabled={exporting || status === "success"}
              className="min-w-[100px]"
            >
              {exporting ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full" />
                  Exporting…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  Download
                </span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
