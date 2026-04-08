/**
 * Reviews Export Component - Export reviews data in various formats
 * Supports CSV, JSON, and Excel formats with filtering options
 */

"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

// Utils and Validation
import { validateReviewExport } from "@/lib/schemas/reviews/shop-review";
import { formatReviewForDisplay } from "@/lib/utils/reviews/shop-reviews";

// Icons
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';
import { 
  Download, 
  FileText, 
  Database, 
  FileSpreadsheet,
  Loader2,
  Calendar,
  Filter
} from "lucide-react";

export default function ReviewsExport({ 
  shopId,
  reviews = [],
  filters = {},
  disabled = false 
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState(null);
  const { toast } = useToast();

  // Export formats configuration
  const exportFormats = {
    csv: {
      label: 'CSV File',
      icon: FileText,
      description: 'Comma-separated values',
      extension: 'csv',
    },
    json: {
      label: 'JSON File',
      icon: Database,
      description: 'JavaScript Object Notation',
      extension: 'json',
    },
    excel: {
      label: 'Excel File',
      icon: FileSpreadsheet,
      description: 'Microsoft Excel format',
      extension: 'xlsx',
    },
  };

  // Generate filename with timestamp
  const generateFilename = (format, includeFilters = false) => {
    const timestamp = new Date().toISOString().split('T')[0];
    const filterSuffix = includeFilters && Object.keys(filters).length > 0 ? '_filtered' : '';
    return `shop_reviews_${timestamp}${filterSuffix}.${exportFormats[format].extension}`;
  };

  // Convert reviews to CSV format
  const convertToCSV = (reviewsData) => {
    if (!reviewsData.length) return '';

    const headers = [
      'Review ID',
      'Customer Name',
      formatLabel('Rating'),
      formatLabel('Title'),
      'Review Text',
      'Product Quality Rating',
      'Customer Service Rating',
      'Shipping Speed Rating',
      'Value for Money Rating',
      'Verified Purchase',
      formatLabel('Status'),
      'Helpful Count',
      'Not Helpful Count',
      'Has Response',
      'Response Text',
      'Created Date',
      'Updated Date'
    ];

    const csvContent = [
      headers.join(','),
      ...reviewsData.map(review => {
        const row = [
          review.id,
          `"${review.profiles?.display_name || 'Anonymous'}"`,
          review.rating,
          `"${review.title || ''}"`,
          `"${review.review_text || ''}"`,
          review.product_quality_rating || '',
          review.customer_service_rating || '',
          review.shipping_speed_rating || '',
          review.value_for_money_rating || '',
          review.is_verified_purchase ? 'Yes' : 'No',
          review.REVIEWS_STATUS,
          review.helpful_count || 0,
          review.not_helpful_count || 0,
          review.hasResponse ? 'Yes' : 'No',
          `"${review.shop_review_responses?.[0]?.response_text || ''}"`,
          new Date(review.created_at).toLocaleDateString(),
          new Date(review.updated_at).toLocaleDateString()
        ];
        return row.join(',');
      })
    ].join('\n');

    return csvContent;
  };

  // Convert reviews to Excel format using exceljs
  const convertToExcel = async (reviewsData) => {
    const ExcelJS = (await import('exceljs')).default;
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Reviews');

    // Define headers
    const headers = [
      'Review ID',
      'Customer Name',
      formatLabel('Rating'),
      formatLabel('Title'),
      'Review Text',
      'Product Quality Rating',
      'Customer Service Rating',
      'Shipping Speed Rating',
      'Value for Money Rating',
      'Verified Purchase',
      formatLabel('Status'),
      'Helpful Count',
      'Not Helpful Count',
      'Has Response',
      'Response Text',
      'Created Date',
      'Updated Date'
    ];

    // Add headers to worksheet
    worksheet.addRow(headers);

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add data rows
    reviewsData.forEach(review => {
      const row = [
        review.id,
        review.profiles?.display_name || 'Anonymous',
        review.rating,
        review.title || '',
        review.review_text || '',
        review.product_quality_rating || '',
        review.customer_service_rating || '',
        review.shipping_speed_rating || '',
        review.value_for_money_rating || '',
        review.is_verified_purchase ? 'Yes' : 'No',
        review.REVIEWS_STATUS,
        review.helpful_count || 0,
        review.not_helpful_count || 0,
        review.hasResponse ? 'Yes' : 'No',
        review.shop_review_responses?.[0]?.response_text || '',
        new Date(review.created_at).toLocaleDateString(),
        new Date(review.updated_at).toLocaleDateString()
      ];
      worksheet.addRow(row);
    });

    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = Math.max(column.width || 10, 15);
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return buffer;
  };

  // Convert reviews to JSON format
  const convertToJSON = (reviewsData) => {
    const exportData = {
      exportInfo: {
        shopId,
        exportDate: new Date().toISOString(),
        totalReviews: reviewsData.length,
        filters: filters,
      },
      reviews: reviewsData.map(review => ({
        id: review.id,
        customer: {
          name: review.profiles?.display_name || 'Anonymous',
          avatar: review.profiles?.avatar_url || null,
        },
        rating: {
          overall: review.rating,
          productQuality: review.product_quality_rating,
          customerService: review.customer_service_rating,
          shippingSpeed: review.shipping_speed_rating,
          valueForMoney: review.value_for_money_rating,
        },
        content: {
          title: review.title,
          text: review.review_text,
        },
        metadata: {
          isVerifiedPurchase: review.is_verified_purchase,
          status: review.REVIEWS_STATUS,
          helpfulCount: review.helpful_count || 0,
          notHelpfulCount: review.not_helpful_count || 0,
          createdAt: review.created_at,
          updatedAt: review.updated_at,
        },
        response: review.shop_review_responses?.[0] ? {
          text: review.shop_review_responses[0].response_text,
          createdAt: review.shop_review_responses[0].created_at,
        } : null,
      }))
    };

    return JSON.stringify(exportData, null, 2);
  };

  // Download file with given content
  const downloadFile = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Handle export action
  const handleExport = async (format, includeFilters = false) => {
    if (!shopId) {
      toast({
        variant: "destructive",
        title: "Export failed",
        description: "Shop ID is required for export.",
      });
      return;
    }

    // Validate export parameters
    const exportParams = {
      shopId,
      format,
      includeResponses: true,
      includeReports: false,
      ...filters,
    };

    const validation = validateReviewExportParams(exportParams);
    if (!validation.success) {
      toast({
        variant: "destructive",
        title: "Export failed",
        description: "Invalid export parameters.",
      });
      return;
    }

    setIsExporting(true);
    setExportFormat(format);

    try {
      // Use provided reviews or filter them based on current filters
      let reviewsToExport = reviews;
      
      if (includeFilters && Object.keys(filters).length > 0) {
        reviewsToExport = reviews.filter(review => {
          if (filters.status && review.REVIEWS_STATUS !== filters.status) return false;
          if (filters.minRating && review.rating < filters.minRating) return false;
          if (filters.maxRating && review.rating > filters.maxRating) return false;
          return true;
        });
      }

      // Format reviews for export
      const formattedReviews = reviewsToExport.map(formatReviewForDisplay);
      
      let content = '';
      let mimeType = '';
      
      switch (format) {
        case 'csv':
          content = convertToCSV(formattedReviews);
          mimeType = 'text/csv;charset=utf-8;';
          break;
        case 'json':
          content = convertToJSON(formattedReviews);
          mimeType = 'application/json;charset=utf-8;';
          break;
        case 'excel':
          content = await convertToExcel(formattedReviews);
          mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        default:
          throw new Error('Unsupported format');
      }

      const filename = generateFilename(format, includeFilters);
      downloadFile(content, filename, mimeType);

      toast({
        title: "Export successful",
        description: `Reviews exported as ${format.toUpperCase()} file.`,
      });

    } catch (error) {
      console.error('Export error:', error);
      toast({
        variant: "destructive",
        title: "Export failed",
        description: "An error occurred while exporting reviews.",
      });
    } finally {
      setIsExporting(false);
      setExportFormat(null);
    }
  };

  // Quick export presets
  const handleQuickExport = (timeframe) => {
    const now = new Date();
    let dateFrom;

    switch (timeframe) {
      case 'week':
        dateFrom = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        dateFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'quarter':
        dateFrom = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        dateFrom = null;
    }

    const timeFilters = dateFrom ? { 
      ...filters, 
      dateFrom: dateFrom.toISOString() 
    } : filters;

    // Filter reviews by timeframe
    const filteredReviews = dateFrom 
      ? reviews.filter(review => new Date(review.created_at) >= dateFrom)
      : reviews;

    if (filteredReviews.length === 0) {
      toast({
        title: "No data to export",
        description: `No reviews found for the selected timeframe.`,
      });
      return;
    }

    handleExport('csv', true);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm"
          disabled={disabled || isExporting || reviews.length === 0}
          className="flex items-center gap-2"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Export
              {reviews.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {reviews.length}
                </Badge>
              )}
            </>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Export Reviews
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />

        {/* Export Formats */}
        {Object.entries(exportFormats).map(([format, config]) => {
          const Icon = config.icon;
          return (
            <DropdownMenuItem
              key={format}
              onClick={() => handleExport(format)}
              disabled={isExporting}
              className="flex items-center gap-3 cursor-pointer"
            >
              <Icon className="h-4 w-4" />
              <div className="flex-1">
                <div className="font-medium">{config.label}</div>
                <div className="text-xs text-gray-500">{config.description}</div>
              </div>
              {isExporting && exportFormat === format && (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />

        <DropdownMenuLabel className="flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          Quick Exports
        </DropdownMenuLabel>

        {/* Quick Export Options */}
        <DropdownMenuItem
          onClick={() => handleQuickExport('week')}
          disabled={isExporting}
          className="cursor-pointer"
        >
          Last 7 days
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => handleQuickExport('month')}
          disabled={isExporting}
          className="cursor-pointer"
        >
          Last 30 days
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => handleQuickExport('quarter')}
          disabled={isExporting}
          className="cursor-pointer"
        >
          Last 90 days
        </DropdownMenuItem>

        {Object.keys(filters).length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handleExport('csv', true)}
              disabled={isExporting}
              className="cursor-pointer"
            >
              <Filter className="h-4 w-4 mr-2" />
              Export with current filters
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
