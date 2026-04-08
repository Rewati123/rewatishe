/**
 * Sales Export Panel Component
 * Handles export functionality for sales data
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useSalesAnalyticsStore } from "@/stores/salesAnalyticsStore";
import {
  Download,
  FileText,
  FileSpreadsheet,
  CheckCircle,
  AlertCircle,
  Clock,
  ExternalLink,
} from "lucide-react";
import {
  EXPORT_PANEL_CONFIG,
  handleExportAction,
  createConfigChangeHandler,
  getFilteredExportHistory,
  shouldShowCustomDateRange,
  getExportHelpText,
  getFormatIconIdentifier,
  getExportStatusConfig,
} from "@/lib/utils/sales-analytics-utils";

// Icon mapping
const ICON_MAP = {
  FileSpreadsheet,
  FileText,
  CheckCircle,
  AlertCircle,
  Clock,
};

export default function SalesExportPanel({ shopId }) {
  const [isOpen, setIsOpen] = useState(false);
  const [exportConfig, setExportConfig] = useState(
    EXPORT_PANEL_CONFIG.DEFAULT_CONFIG
  );

  const { loading, exportSalesData, getExportHistory, clearExportHistory } =
    useSalesAnalyticsStore();

  const exportHistory = getExportHistory();
  const handleConfigChange = createConfigChangeHandler(setExportConfig);

  const handleExport = async () => {
    try {
      const result = await handleExportAction(
        shopId,
        exportConfig,
        exportSalesData
      );
      setIsOpen(false);
      alert(result.message);
    } catch (error) {
      alert(error.message);
    }
  };

  const getIcon = (iconIdentifier) => {
    const IconComponent = ICON_MAP[iconIdentifier] || FileText;
    return <IconComponent className="h-4 w-4" />;
  };

  const renderFormatSelect = () => (
    <div className="space-y-2">
      <Label>Export Format</Label>
      <Select
        value={exportConfig.format}
        onValueChange={(value) => handleConfigChange("format", value)}
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {EXPORT_PANEL_CONFIG.FORMAT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <div className="flex items-center space-x-2">
                {getIcon(option.icon)}
                <span>{option.label}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderDateRangeSelect = () => (
    <div className="space-y-2">
      <Label>Date Range</Label>
      <Select
        value={exportConfig.dateRange}
        onValueChange={(value) => handleConfigChange("dateRange", value)}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select date range" />
        </SelectTrigger>
        <SelectContent>
          {EXPORT_PANEL_CONFIG.DATE_RANGE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const renderCustomDateRange = () => {
    if (!shouldShowCustomDateRange(exportConfig.dateRange)) return null;

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Start Date</Label>
          <Input
            type="date"
            value={exportConfig.startDate}
            onChange={(e) => handleConfigChange("startDate", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label>End Date</Label>
          <Input
            type="date"
            value={exportConfig.endDate}
            onChange={(e) => handleConfigChange("endDate", e.target.value)}
          />
        </div>
      </div>
    );
  };

  const renderFilters = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="space-y-2">
        <Label>Sale Status</Label>
        <Select
          value={exportConfig.saleStatus}
          onValueChange={(value) => handleConfigChange("saleStatus", value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            {EXPORT_PANEL_CONFIG.SALE_STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Payment Mode</Label>
        <Select
          value={exportConfig.paymentMode}
          onValueChange={(value) => handleConfigChange("paymentMode", value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="All modes" />
          </SelectTrigger>
          <SelectContent>
            {EXPORT_PANEL_CONFIG.PAYMENT_MODE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2 sm:col-span-2 lg:col-span-1">
        <Label>Region</Label>
        <Input
          placeholder="Enter region"
          value={exportConfig.region}
          onChange={(e) => handleConfigChange("region", e.target.value)}
        />
      </div>
    </div>
  );

  const renderIncludeOptions = () => (
    <div className="space-y-3">
      <Label>Include in Export</Label>
      <div className="space-y-2">
        {EXPORT_PANEL_CONFIG.INCLUDE_OPTIONS.map((option) => (
          <div key={option.id} className="flex items-center space-x-2">
            <Checkbox
              id={option.id}
              checked={exportConfig[option.key]}
              onCheckedChange={(checked) =>
                handleConfigChange(option.key, checked)
              }
            />
            <Label htmlFor={option.id} className="text-sm font-normal">
              {option.label}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );

  const renderExportHistory = () => {
    const filteredHistory = getFilteredExportHistory(exportHistory);

    if (!filteredHistory.length) return null;

    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Recent Exports</CardTitle>
            <Button variant="ghost" size="sm" onClick={clearExportHistory}>
              Clear History
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-40 overflow-y-auto">
            {filteredHistory.map((export_, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  {getIcon(export_.iconIdentifier)}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {export_.filename}
                    </p>
                    <p className="text-xs text-gray-500">
                      {export_.formattedDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 flex-shrink-0">
                  {getIcon(export_.statusConfig.icon)}
                  <span
                    className={`text-xs font-medium ${export_.statusConfig.color}`}
                  >
                    {export_.status}
                  </span>

                  {export_.status === "completed" && export_.downloadUrl && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(export_.downloadUrl, "_blank")}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderActionButtons = () => (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t">
      <div className="text-sm text-gray-500">
        {getExportHelpText(exportConfig.format)}
      </div>

      <div className="flex space-x-3 w-full sm:w-auto">
        <Button
          variant="outline"
          onClick={() => setIsOpen(false)}
          disabled={loading.exporting}
          className="flex-1 sm:flex-none"
        >
          Cancel
        </Button>

        <Button
          onClick={handleExport}
          disabled={loading.exporting || !shopId}
          className="flex-1 sm:flex-none"
        >
          {loading.exporting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Exporting...
            </>
          ) : (
            <>
              <Download className="mr-2 h-4 w-4" />
              Export Data
            </>
          )}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="flex items-center space-x-2">
          <Download className="h-4 w-4" />
          <span>Export</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Download className="h-5 w-5" />
            <span>Export Sales Data</span>
          </DialogTitle>
          <DialogDescription>
            Configure and download your sales analytics data in various formats.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Export Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {renderFormatSelect()}
              {renderDateRangeSelect()}
              {renderCustomDateRange()}
              {renderFilters()}
              {renderIncludeOptions()}
            </CardContent>
          </Card>

          {renderExportHistory()}
          {renderActionButtons()}
        </div>
      </DialogContent>
    </Dialog>
  );
}
