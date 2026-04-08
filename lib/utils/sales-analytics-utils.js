/**
 * Sales Analytics Utilities
 * Helper functions for sales analytics validation, formatting, and utility operations
 */

// Export date ranges for sales analytics
export const SALES_DATE_RANGES = {
  TODAY: "today",
  YESTERDAY: "yesterday",
  LAST_7_DAYS: "last_7_days",
  LAST_30_DAYS: "last_30_days",
  LAST_90_DAYS: "last_90_days",
  THIS_MONTH: "this_month",
  LAST_MONTH: "last_month",
  THIS_QUARTER: "this_quarter",
  LAST_QUARTER: "last_quarter",
  THIS_YEAR: "this_year",
  LAST_YEAR: "last_year",
  CUSTOM: "custom",
};

// Sales status types
export const SALES_STATUS = {
  COMPLETED: "completed",
  RETURNED: "returned",
  REFUNDED: "refunded",
  DISPUTED: "disputed",
};

// Payment modes for filtering
export const PAYMENT_MODES = {
  COD: "cod",
  ONLINE: "online",
  UPI: "upi",
  CARD: "card",
  WALLET: "wallet",
  NET_BANKING: "net_banking",
  BANK_TRANSFER: "bank_transfer",
  EMI: "emi",
  PAY_LATER: "pay_later",
};

// Delivery statuses
export const DELIVERY_STATUS = {
  DELIVERED: "delivered",
  PENDING: "pending",
  SHIPPED: "shipped",
  OUT_FOR_DELIVERY: "out_for_delivery",
  CANCELLED: "cancelled",
  RETURNED_TO_SENDER: "returned_to_sender",
};

// Export formats supported
export const EXPORT_FORMATS = {
  CSV: "csv",
  EXCEL: "excel",
  PDF: "pdf",
};

/**
 * Component Helper Functions for SalesExportPanel
 * These functions contain the reusable logic extracted from the component
 */

// Configuration constants for the export panel
export const EXPORT_PANEL_CONFIG = {
  DEFAULT_CONFIG: {
    format: EXPORT_FORMATS.CSV,
    dateRange: SALES_DATE_RANGES.LAST_30_DAYS,
    startDate: "",
    endDate: "",
    includeDetails: true,
    includeReturns: true,
    includeRefunds: true,
    saleStatus: "all",
    paymentMode: "all",
    region: "",
  },

  FORMAT_OPTIONS: [
    {
      value: EXPORT_FORMATS.CSV,
      label: "CSV (Comma Separated)",
      icon: "FileSpreadsheet",
    },
    {
      value: EXPORT_FORMATS.EXCEL,
      label: "Excel (.xlsx)",
      icon: "FileSpreadsheet",
    },
    {
      value: EXPORT_FORMATS.PDF,
      label: "PDF Report",
      icon: "FileText",
    },
  ],

  DATE_RANGE_OPTIONS: [
    { value: SALES_DATE_RANGES.LAST_7_DAYS, label: "Last 7 Days" },
    { value: SALES_DATE_RANGES.LAST_30_DAYS, label: "Last 30 Days" },
    { value: SALES_DATE_RANGES.LAST_90_DAYS, label: "Last 90 Days" },
    { value: SALES_DATE_RANGES.THIS_MONTH, label: "This Month" },
    { value: SALES_DATE_RANGES.LAST_MONTH, label: "Last Month" },
    { value: SALES_DATE_RANGES.THIS_QUARTER, label: "This Quarter" },
    { value: SALES_DATE_RANGES.THIS_YEAR, label: "This Year" },
    { value: "CUSTOM_RANGE", label: "Custom Range" },
  ],

  SALE_STATUS_OPTIONS: [
    { value: "all", label: "All Statuses" },
    { value: SALES_STATUS.COMPLETED, label: "Completed" },
    { value: SALES_STATUS.RETURNED, label: "Returned" },
    { value: SALES_STATUS.REFUNDED, label: "Refunded" },
    { value: SALES_STATUS.DISPUTED, label: "Disputed" },
  ],

  PAYMENT_MODE_OPTIONS: [
    { value: "all", label: "All Modes" },
    { value: PAYMENT_MODES.COD, label: "Cash on Delivery" },
    { value: PAYMENT_MODES.ONLINE, label: "Online Payment" },
    { value: PAYMENT_MODES.UPI, label: "UPI" },
    { value: PAYMENT_MODES.CARD, label: "Card" },
    { value: PAYMENT_MODES.WALLET, label: "Wallet" },
    { value: PAYMENT_MODES.NET_BANKING, label: "Net Banking" },
    { value: PAYMENT_MODES.BANK_TRANSFER, label: "Bank Transfer" },
    { value: PAYMENT_MODES.EMI, label: "EMI" },
    { value: PAYMENT_MODES.PAY_LATER, label: "Pay Later" },
  ],

  INCLUDE_OPTIONS: [
    {
      id: "includeDetails",
      key: "includeDetails",
      label: "Detailed transaction information",
    },
    {
      id: "includeReturns",
      key: "includeReturns",
      label: "Return information",
    },
    {
      id: "includeRefunds",
      key: "includeRefunds",
      label: "Refund information",
    },
  ],

  STATUS_CONFIG: {
    completed: {
      color: "text-green-600",
      icon: "CheckCircle",
    },
    failed: {
      color: "text-red-600",
      icon: "AlertCircle",
    },
    processing: {
      color: "text-yellow-600",
      icon: "Clock",
    },
    default: {
      color: "text-gray-600",
      icon: "Clock",
    },
  },
};

/**
 * Builds export filters from configuration
 * @param {Object} exportConfig - Export configuration object
 * @returns {Object} Formatted export filters
 */
export function buildExportFilters(exportConfig) {
  return {
    ...exportConfig,
    dateRange: exportConfig.dateRange || null,
    startDate: exportConfig.startDate || null,
    endDate: exportConfig.endDate || null,
    saleStatus:
      exportConfig.saleStatus === "all" ? null : exportConfig.saleStatus,
    paymentMode:
      exportConfig.paymentMode === "all" ? null : exportConfig.paymentMode,
    region: exportConfig.region?.trim() || null,
  };
}

/**
 * Gets format icon identifier from format
 * @param {string} format - Export format
 * @returns {string} Icon identifier
 */
export function getFormatIconIdentifier(format) {
  const option = EXPORT_PANEL_CONFIG.FORMAT_OPTIONS.find(
    (opt) => opt.value === format
  );
  return option?.icon || "FileText";
}

/**
 * Gets status configuration for export history
 * @param {string} status - Export status
 * @returns {Object} Status configuration
 */
export function getExportStatusConfig(status) {
  return (
    EXPORT_PANEL_CONFIG.STATUS_CONFIG[status] ||
    EXPORT_PANEL_CONFIG.STATUS_CONFIG.default
  );
}

/**
 * Validates export configuration
 * @param {Object} config - Export configuration
 * @returns {Object} Validation result with errors if any
 */
export function validateExportConfig(config) {
  const errors = [];

  // Validate custom date range
  if (config.dateRange === "CUSTOM_RANGE") {
    if (!config.startDate || !config.endDate) {
      errors.push("Both start and end dates are required for custom range");
    } else {
      const startDate = new Date(config.startDate);
      const endDate = new Date(config.endDate);

      if (startDate > endDate) {
        errors.push("Start date cannot be after end date");
      }
    }
  }

  // Validate required fields
  if (!config.format) {
    errors.push("Export format is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Formats export history item for display
 * @param {Object} exportItem - Export history item
 * @returns {Object} Formatted export item
 */
export function formatExportHistoryItem(exportItem) {
  const statusConfig = getExportStatusConfig(exportItem.status);

  return {
    ...exportItem,
    formattedDate: new Date(exportItem.createdAt).toLocaleString(),
    statusConfig,
    iconIdentifier: getFormatIconIdentifier(exportItem.format),
  };
}

/**
 * Gets help text based on export format
 * @param {string} format - Export format
 * @returns {string} Help text
 */
export function getExportHelpText(format) {
  switch (format) {
    case EXPORT_FORMATS.PDF:
      return "PDF exports may take longer to process";
    case EXPORT_FORMATS.EXCEL:
      return "Excel exports include additional formatting and charts";
    case EXPORT_FORMATS.CSV:
    default:
      return "Export will be available for download immediately";
  }
}

/**
 * Handles export action with error handling
 * @param {string} shopId - Shop ID
 * @param {Object} config - Export configuration
 * @param {Function} exportFunction - Export function from store
 * @returns {Promise<Object>} Export result
 */
export async function handleExportAction(shopId, config, exportFunction) {
  if (!shopId) {
    throw new Error("Shop ID is required for export");
  }

  // Validate configuration
  const validation = validateExportConfig(config);
  if (!validation.isValid) {
    throw new Error(`Configuration error: ${validation.errors.join(", ")}`);
  }

  try {
    const exportFilters = buildExportFilters(config);
    const result = await exportFunction(shopId, config.format, exportFilters);

    if (!result.success) {
      throw new Error(result.error || "Export failed");
    }

    return {
      success: true,
      message: `Export completed successfully! File: ${result.data.filename}`,
      data: result.data,
    };
  } catch (error) {
    throw new Error(`Export error: ${error.message}`);
  }
}

/**
 * Creates configuration change handler
 * @param {Function} setConfig - State setter function
 * @returns {Function} Configuration change handler
 */
export function createConfigChangeHandler(setConfig) {
  return (key, value) => {
    setConfig((prev) => ({
      ...prev,
      [key]: value,
    }));
  };
}

/**
 * Gets filtered export history for display
 * @param {Array} history - Full export history
 * @param {number} limit - Number of items to return
 * @returns {Array} Filtered and formatted history
 */
export function getFilteredExportHistory(history, limit = 5) {
  if (!Array.isArray(history) || history.length === 0) {
    return [];
  }

  return history.slice(0, limit).map(formatExportHistoryItem);
}

/**
 * Determines if custom date range should be shown
 * @param {string} dateRange - Selected date range
 * @returns {boolean} Whether to show custom date inputs
 */
export function shouldShowCustomDateRange(dateRange) {
  return dateRange === "CUSTOM_RANGE";
}

/**
 * Creates export panel state manager
 * @returns {Object} State management utilities
 */
export function createExportPanelState() {
  const [isOpen, setIsOpen] = useState(false);
  const [exportConfig, setExportConfig] = useState(
    EXPORT_PANEL_CONFIG.DEFAULT_CONFIG
  );

  const handleConfigChange = createConfigChangeHandler(setExportConfig);

  const resetConfig = () => {
    setExportConfig(EXPORT_PANEL_CONFIG.DEFAULT_CONFIG);
  };

  const closePanel = () => {
    setIsOpen(false);
  };

  return {
    isOpen,
    setIsOpen,
    exportConfig,
    setExportConfig,
    handleConfigChange,
    resetConfig,
    closePanel,
  };
}

/**
 * Converts date range preset to actual start and end dates
 * @param {string} range - Date range preset
 * @returns {Object} Object with startDate and endDate
 */
export function getDateRangeFromPreset(range) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (range) {
    case SALES_DATE_RANGES.TODAY:
      return {
        startDate: today.toISOString(),
        endDate: new Date(
          today.getTime() + 24 * 60 * 60 * 1000 - 1
        ).toISOString(),
      };

    case SALES_DATE_RANGES.YESTERDAY:
      const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
      return {
        startDate: yesterday.toISOString(),
        endDate: new Date(
          yesterday.getTime() + 24 * 60 * 60 * 1000 - 1
        ).toISOString(),
      };

    case SALES_DATE_RANGES.LAST_7_DAYS:
      return {
        startDate: new Date(
          today.getTime() - 6 * 24 * 60 * 60 * 1000
        ).toISOString(),
        endDate: new Date(
          today.getTime() + 24 * 60 * 60 * 1000 - 1
        ).toISOString(),
      };

    case SALES_DATE_RANGES.LAST_30_DAYS:
      return {
        startDate: new Date(
          today.getTime() - 29 * 24 * 60 * 60 * 1000
        ).toISOString(),
        endDate: new Date(
          today.getTime() + 24 * 60 * 60 * 1000 - 1
        ).toISOString(),
      };

    case SALES_DATE_RANGES.LAST_90_DAYS:
      return {
        startDate: new Date(
          today.getTime() - 89 * 24 * 60 * 60 * 1000
        ).toISOString(),
        endDate: new Date(
          today.getTime() + 24 * 60 * 60 * 1000 - 1
        ).toISOString(),
      };

    case SALES_DATE_RANGES.THIS_MONTH:
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        startDate: thisMonthStart.toISOString(),
        endDate: new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59
        ).toISOString(),
      };

    case SALES_DATE_RANGES.LAST_MONTH:
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthEnd = new Date(
        now.getFullYear(),
        now.getMonth(),
        0,
        23,
        59,
        59
      );
      return {
        startDate: lastMonthStart.toISOString(),
        endDate: lastMonthEnd.toISOString(),
      };

    case SALES_DATE_RANGES.THIS_QUARTER:
      const quarterStart = new Date(
        now.getFullYear(),
        Math.floor(now.getMonth() / 3) * 3,
        1
      );
      const quarterEnd = new Date(
        now.getFullYear(),
        Math.floor(now.getMonth() / 3) * 3 + 3,
        0,
        23,
        59,
        59
      );
      return {
        startDate: quarterStart.toISOString(),
        endDate: quarterEnd.toISOString(),
      };

    case SALES_DATE_RANGES.THIS_YEAR:
      const yearStart = new Date(now.getFullYear(), 0, 1);
      const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
      return {
        startDate: yearStart.toISOString(),
        endDate: yearEnd.toISOString(),
      };

    default:
      // Default to last 30 days
      return {
        startDate: new Date(
          today.getTime() - 29 * 24 * 60 * 60 * 1000
        ).toISOString(),
        endDate: new Date(
          today.getTime() + 24 * 60 * 60 * 1000 - 1
        ).toISOString(),
      };
  }
}

/**
 * Validates sales analytics filter parameters
 * @param {Object} filters - Filter parameters
 * @returns {Object} Validation result
 */
export function validateSalesFilters(filters = {}) {
  const errors = [];

  // Validate date range
  if (filters.startDate && filters.endDate) {
    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);

    if (start > end) {
      errors.push("Start date cannot be after end date");
    }

    // Check if date range is too large (more than 2 years)
    const maxRange = 2 * 365 * 24 * 60 * 60 * 1000; // 2 years in milliseconds
    if (end - start > maxRange) {
      errors.push("Date range cannot exceed 2 years");
    }
  }

  // Validate pagination
  if (filters.page && (!Number.isInteger(filters.page) || filters.page < 1)) {
    errors.push("Page must be a positive integer");
  }

  if (
    filters.limit &&
    (!Number.isInteger(filters.limit) ||
      filters.limit < 1 ||
      (filters.limit > 100 && !filters.forExport))
  ) {
    errors.push("Limit must be between 1 and 100");
  }

  // Validate sale status
  if (
    filters.saleStatus &&
    filters.saleStatus !== "all" &&
    !Object.values(SALES_STATUS).includes(filters.saleStatus)
  ) {
    errors.push("Invalid sale status");
  }

  // Validate payment mode
  if (
    filters.paymentMode &&
    filters.paymentMode !== "all" &&
    !Object.values(PAYMENT_MODES).includes(filters.paymentMode)
  ) {
    errors.push("Invalid payment mode");
  }

  // Validate delivery status
  if (
    filters.deliveryStatus &&
    !Object.values(DELIVERY_STATUS).includes(filters.deliveryStatus)
  ) {
    errors.push("Invalid delivery status");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Formats sales data for display
 * @param {Object} salesData - Raw sales data
 * @param {string} currency - Currency code
 * @returns {Object} Formatted sales data
 */
export function formatSalesData(salesData, currency = "INR") {
  if (!salesData) return null;

  const formatCurrency = (amount) => {
    if (typeof amount !== "number") return "₹0.00";

    const symbol = getCurrencySymbol(currency);
    return `${symbol}${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formatPercentage = (value) => {
    if (typeof value !== "number") return "0%";
    return `${value.toFixed(2)}%`;
  };

  return {
    ...salesData,
    formattedTotalRevenue: formatCurrency(salesData.total_revenue),
    formattedItemRevenue: formatCurrency(salesData.total_item_revenue),
    formattedShippingRevenue: formatCurrency(salesData.total_shipping_revenue),
    formattedTaxCollected: formatCurrency(salesData.total_tax_collected),
    formattedDiscountsGiven: formatCurrency(salesData.total_discounts_given),
    formattedAverageOrderValue: formatCurrency(salesData.average_order_value),
    formattedRefundAmount: formatCurrency(salesData.total_refund_amount),
    formattedReturnRate: formatPercentage(salesData.return_rate_percentage),
    formattedRefundRate: formatPercentage(salesData.refund_rate_percentage),
    formattedCodPercentage: formatPercentage(salesData.cod_percentage),
  };
}

/**
 * Gets currency symbol from currency code
 * @param {string} currencyCode - Currency code
 * @returns {string} Currency symbol
 */
function getCurrencySymbol(currencyCode = "INR") {
  const symbols = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    AUD: "A$",
    CAD: "C$",
    SGD: "S$",
    AED: "د.إ",
  };

  return symbols[currencyCode] || "₹";
}

/**
 * Prepares export data for different formats
 * @param {Array} salesData - Array of sales records
 * @param {string} format - Export format
 * @returns {Object} Prepared export data
 */
export function prepareExportData(salesData = [], format = EXPORT_FORMATS.CSV) {
  if (!Array.isArray(salesData) || salesData.length === 0) {
    return {
      headers: [],
      rows: [],
      filename: `sales_export_${Date.now()}.${format}`,
    };
  }

  const headers = [
    "Order Number",
    "Product Title",
    "Category",
    "Quantity",
    "Unit Price",
    "Total Revenue",
    "Payment Mode",
    "Delivery Status",
    "Region",
    "Customer ID",
    "Ordered Date",
    "Delivered Date",
    "Sale Status",
    "Return Status",
    "Refund Status",
  ];

  const rows = salesData.map((record) => [
    record.order_number || "",
    record.product_title || "",
    record.product_category || "",
    record.quantity || 0,
    record.unit_price || 0,
    record.total_revenue || 0,
    record.payment_mode || "",
    record.delivery_status || "",
    record.delivery_region || "",
    record.customer_id || "",
    formatDateForExport(record.ordered_at),
    formatDateForExport(record.delivered_at),
    record.sale_status || "",
    record.is_returned ? "Yes" : "No",
    record.is_refunded ? "Yes" : "No",
  ]);

  const timestamp = new Date().toISOString().split("T")[0];
  const filename = `sales_analytics_${timestamp}.${format}`;

  return {
    headers,
    rows,
    filename,
  };
}

/**
 * Formats date for export
 * @param {string|Date} date - Date to format
 * @returns {string} Formatted date string
 */
function formatDateForExport(date) {
  if (!date) return "";

  try {
    return new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (error) {
    return "";
  }
}

/**
 * Generates sales analytics query parameters
 * @param {Object} filters - Filter parameters
 * @returns {Object} Query parameters
 */
export function buildSalesQuery(filters = {}) {
  const query = {};

  // Date range and date type
  if (filters.dateRange && filters.dateRange !== SALES_DATE_RANGES.CUSTOM) {
    const { startDate, endDate } = getDateRangeFromPreset(filters.dateRange);
    query.start_date = startDate;
    query.end_date = endDate;
  } else if (filters.startDate && filters.endDate) {
    query.start_date = filters.startDate;
    query.end_date = filters.endDate;
  }

  // Date type for filtering (ordered_at vs delivered_at)
  query.date_type = filters.dateType || "delivered_at";

  // Filters
  if (filters.saleStatus && filters.saleStatus !== "all")
    query.sale_status = filters.saleStatus;
  if (filters.paymentMode && filters.paymentMode !== "all")
    query.payment_mode = filters.paymentMode;
  if (filters.deliveryStatus && filters.deliveryStatus !== "all")
    query.delivery_status = filters.deliveryStatus;
  if (filters.region && filters.region.trim())
    query.delivery_region = filters.region.trim();
  if (filters.category) query.product_category = filters.category;
  if (filters.isReturned !== undefined) query.is_returned = filters.isReturned;
  if (filters.isRefunded !== undefined) query.is_refunded = filters.isRefunded;

  // Search
  if (filters.searchTerm) query.search_term = filters.searchTerm;

  // Pagination
  query.page = filters.page || 1;
  query.limit = filters.limit || 20;

  // Sorting
  query.sort_by = filters.sortBy || "delivered_at";
  query.sort_order = filters.sortOrder || "desc";

  return query;
}

/**
 * Calculates growth percentage between two values
 * @param {number} current - Current value
 * @param {number} previous - Previous value
 * @returns {number} Growth percentage
 */
export function calculateGrowthPercentage(current, previous) {
  if (!previous || previous === 0) {
    return current > 0 ? 100 : 0;
  }

  return ((current - previous) / previous) * 100;
}

/**
 * Groups sales data by time period
 * @param {Array} salesData - Sales data array
 * @param {string} groupBy - Group by period (day, week, month, year)
 * @returns {Object} Grouped sales data
 */
export function groupSalesByPeriod(salesData = [], groupBy = "day") {
  if (!Array.isArray(salesData)) return {};

  const grouped = salesData.reduce((acc, record) => {
    if (!record.delivered_at) return acc;

    let key;
    const date = new Date(record.delivered_at);

    switch (groupBy) {
      case "day":
        key = date.toISOString().split("T")[0];
        break;
      case "week":
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split("T")[0];
        break;
      case "month":
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
          2,
          "0"
        )}`;
        break;
      case "year":
        key = String(date.getFullYear());
        break;
      default:
        key = date.toISOString().split("T")[0];
    }

    if (!acc[key]) {
      acc[key] = {
        period: key,
        totalOrders: 0,
        totalRevenue: 0,
        totalUnits: 0,
        returns: 0,
        refunds: 0,
      };
    }

    acc[key].totalOrders += 1;
    acc[key].totalRevenue += Number(record.total_revenue || 0);
    acc[key].totalUnits += Number(record.quantity || 0);
    if (record.is_returned) acc[key].returns += 1;
    if (record.is_refunded) acc[key].refunds += 1;

    return acc;
  }, {});

  return grouped;
}
