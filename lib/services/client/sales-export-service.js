/**
 * Sales Export Service
 * Client-side service for handling sales data export functionality
 */

import { salesAnalyticsService } from "@/lib/services/shared/sales-analytics-service.js";
import { EXPORT_FORMATS } from "@/lib/utils/sales-analytics-utils.js";

export const salesExportService = {
  /**
   * Export sales data to CSV format
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @returns {Promise<Object>} Export result
   */
  async exportToCsv(shopId, filters = {}) {
    console.log(
      "📄 SalesExportService.exportToCsv - Exporting CSV for shop:",
      shopId
    );

    try {
      const result = await salesAnalyticsService.prepareSalesExport(
        shopId,
        filters,
        EXPORT_FORMATS.CSV
      );

      if (!result.success) {
        return result;
      }

      // Create CSV content
      const csvContent = this.createCsvContent(result.data);

      // Trigger download
      this.downloadFile(csvContent, result.data.filename, "text/csv");

      console.log("✅ SalesExportService.exportToCsv - CSV export completed");

      return {
        success: true,
        data: { filename: result.data.filename },
        error: null,
        metadata: result.metadata,
      };
    } catch (error) {
      console.error("❌ SalesExportService.exportToCsv - Error:", error);
      return {
        success: false,
        error: error.message || "Failed to export CSV",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Export sales data to Excel format
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @returns {Promise<Object>} Export result
   */
  async exportToExcel(shopId, filters = {}) {
    console.log(
      "📊 SalesExportService.exportToExcel - Exporting Excel for shop:",
      shopId
    );

    try {
      const result = await salesAnalyticsService.prepareSalesExport(
        shopId,
        filters,
        EXPORT_FORMATS.EXCEL
      );

      if (!result.success) {
        return result;
      }

      // Check if SheetJS is available
      if (typeof window !== "undefined" && !window.XLSX) {
        return {
          success: false,
          error: "Excel export library not available. Please install SheetJS.",
          data: null,
          metadata: { timestamp: new Date().toISOString() },
        };
      }

      // Create Excel workbook
      const workbook = this.createExcelWorkbook(result.data);

      // Trigger download
      if (typeof window !== "undefined" && window.XLSX) {
        window.XLSX.writeFile(workbook, result.data.filename);
      }

      console.log(
        "✅ SalesExportService.exportToExcel - Excel export completed"
      );

      return {
        success: true,
        data: { filename: result.data.filename },
        error: null,
        metadata: result.metadata,
      };
    } catch (error) {
      console.error("❌ SalesExportService.exportToExcel - Error:", error);
      return {
        success: false,
        error: error.message || "Failed to export Excel",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Export sales data to PDF format
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @returns {Promise<Object>} Export result
   */
  async exportToPdf(shopId, filters = {}) {
    console.log(
      "📄 SalesExportService.exportToPdf - Exporting PDF for shop:",
      shopId
    );

    try {
      const result = await salesAnalyticsService.prepareSalesExport(
        shopId,
        filters,
        EXPORT_FORMATS.PDF
      );

      if (!result.success) {
        return result;
      }

      // Check if jsPDF is available
      if (typeof window !== "undefined" && !window.jsPDF) {
        return {
          success: false,
          error: "PDF export library not available. Please install jsPDF.",
          data: null,
          metadata: { timestamp: new Date().toISOString() },
        };
      }

      // Create PDF document
      const pdfDoc = this.createPdfDocument(result.data);

      // Trigger download
      if (pdfDoc) {
        pdfDoc.save(result.data.filename);
      }

      console.log("✅ SalesExportService.exportToPdf - PDF export completed");

      return {
        success: true,
        data: { filename: result.data.filename },
        error: null,
        metadata: result.metadata,
      };
    } catch (error) {
      console.error("❌ SalesExportService.exportToPdf - Error:", error);
      return {
        success: false,
        error: error.message || "Failed to export PDF",
        data: null,
        metadata: { timestamp: new Date().toISOString() },
      };
    }
  },

  /**
   * Creates CSV content from export data
   * @param {Object} exportData - Prepared export data
   * @returns {string} CSV content
   */
  createCsvContent(exportData) {
    if (!exportData.headers || !exportData.rows) {
      throw new Error("Invalid export data structure");
    }

    const { headers, rows } = exportData;

    // Escape CSV values
    const escapeCsvValue = (value) => {
      if (value === null || value === undefined) return "";
      const stringValue = String(value);

      // If value contains comma, newline, or quotes, wrap in quotes and escape quotes
      if (
        stringValue.includes(",") ||
        stringValue.includes("\n") ||
        stringValue.includes('"')
      ) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }

      return stringValue;
    };

    // Create CSV content
    const csvRows = [];

    // Add headers
    csvRows.push(headers.map(escapeCsvValue).join(","));

    // Add data rows
    rows.forEach((row) => {
      csvRows.push(row.map(escapeCsvValue).join(","));
    });

    return csvRows.join("\n");
  },

  /**
   * Creates Excel workbook from export data
   * @param {Object} exportData - Prepared export data
   * @returns {Object} Excel workbook
   */
  createExcelWorkbook(exportData) {
    if (typeof window === "undefined" || !window.XLSX) {
      throw new Error("Excel library not available");
    }

    const { headers, rows } = exportData;

    // Create worksheet data
    const worksheetData = [headers, ...rows];

    // Create worksheet
    const worksheet = window.XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths
    const columnWidths = headers.map((header) => ({
      wch: Math.max(header.length, 15),
    }));
    worksheet["!cols"] = columnWidths;

    // Create workbook
    const workbook = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(workbook, worksheet, "Sales Analytics");

    return workbook;
  },

  /**
   * Creates PDF document from export data
   * @param {Object} exportData - Prepared export data
   * @returns {Object} PDF document
   */
  createPdfDocument(exportData) {
    if (typeof window === "undefined" || !window.jsPDF) {
      throw new Error("PDF library not available");
    }

    const { headers, rows } = exportData;

    // Create new PDF document
    const doc = new window.jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    // Add title
    doc.setFontSize(16);
    doc.text("Sales Analytics Report", 14, 20);

    // Add generation date
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

    // Check if autoTable is available for better table formatting
    if (doc.autoTable) {
      doc.autoTable({
        startY: 40,
        head: [headers],
        body: rows,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [66, 139, 202] },
        margin: { top: 40 },
      });
    } else {
      // Basic table implementation
      let yPosition = 50;
      const lineHeight = 6;

      // Add headers
      doc.setFontSize(8);
      let xPosition = 14;
      headers.forEach((header) => {
        doc.text(String(header), xPosition, yPosition);
        xPosition += 30;
      });

      yPosition += lineHeight;

      // Add rows (limit to prevent page overflow)
      const maxRows = Math.min(rows.length, 50);
      for (let i = 0; i < maxRows; i++) {
        xPosition = 14;
        rows[i].forEach((cell) => {
          const cellText = String(cell).substring(0, 20); // Truncate long text
          doc.text(cellText, xPosition, yPosition);
          xPosition += 30;
        });
        yPosition += lineHeight;

        // Add new page if needed
        if (yPosition > 280) {
          doc.addPage();
          yPosition = 20;
        }
      }
    }

    return doc;
  },

  /**
   * Downloads file content
   * @param {string} content - File content
   * @param {string} filename - File name
   * @param {string} contentType - MIME type
   */
  downloadFile(content, filename, contentType) {
    if (typeof window === "undefined") {
      throw new Error("File download only available in browser environment");
    }

    const blob = new Blob([content], { type: contentType });
    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up the URL object
    window.URL.revokeObjectURL(url);
  },

  /**
   * Gets available export formats
   * @returns {Array} Available export formats
   */
  getAvailableFormats() {
    const formats = [
      {
        key: EXPORT_FORMATS.CSV,
        label: "CSV",
        description: "Comma-separated values file",
        mimeType: "text/csv",
        available: true,
      },
    ];

    // Check for Excel support
    if (typeof window !== "undefined" && window.XLSX) {
      formats.push({
        key: EXPORT_FORMATS.EXCEL,
        label: "Excel",
        description: "Microsoft Excel spreadsheet",
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        available: true,
      });
    }

    // Check for PDF support
    if (typeof window !== "undefined" && window.jsPDF) {
      formats.push({
        key: EXPORT_FORMATS.PDF,
        label: "PDF",
        description: "Portable Document Format",
        mimeType: "application/pdf",
        available: true,
      });
    }

    return formats;
  },

  /**
   * Validates export parameters
   * @param {string} shopId - Shop/vendor ID
   * @param {Object} filters - Filter parameters
   * @param {string} format - Export format
   * @returns {Object} Validation result
   */
  validateExportParams(shopId, filters = {}, format) {
    const errors = [];

    if (!shopId || typeof shopId !== "string") {
      errors.push("Valid shop ID is required");
    }

    if (!format || !Object.values(EXPORT_FORMATS).includes(format)) {
      errors.push("Valid export format is required");
    }

    // Check if requested format is available
    const availableFormats = this.getAvailableFormats();
    const formatAvailable = availableFormats.some(
      (f) => f.key === format && f.available
    );

    if (!formatAvailable) {
      errors.push(
        `${format.toUpperCase()} export is not available. Required libraries may be missing.`
      );
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },
};
