"use client";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ShopHoursEditor({ shopHours, onHourChange, isLoading }) {
  const daysOfWeek = [
    { key: "monday", label: "Monday" },
    { key: "tuesday", label: "Tuesday" },
    { key: "wednesday", label: "Wednesday" },
    { key: "thursday", label: "Thursday" },
    { key: "friday", label: "Friday" },
    { key: "saturday", label: "Saturday" },
    { key: "sunday", label: "Sunday" },
  ];

  const isValidTimeFormat = (time) => {
    if (time.toLowerCase() === "closed") return true;
    return /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]-([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time);
  };

  const getStatusBadge = (hours) => {
    if (hours.toLowerCase() === "closed") {
      return <Badge variant="secondary">Closed</Badge>;
    }
    return <Badge variant="default">Open</Badge>;
  };

  return (
    <div className="space-y-4">
      {daysOfWeek.map(({ key, label }) => {
        const currentValue = shopHours[key] || "";
        const isValid = isValidTimeFormat(currentValue);

        return (
          <div
            key={key}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
          >
            <div className="flex items-center justify-between md:justify-start">
              <Label htmlFor={key} className="font-medium text-gray-900">
                {label}
              </Label>
              <div className="md:hidden">
                {getStatusBadge(currentValue)}
              </div>
            </div>

            <div className="relative">
              <Input
                id={key}
                type="text"
                value={currentValue}
                onChange={(e) => onHourChange(key, e.target.value)}
                disabled={isLoading}
                className={`transition-colors ${
                  !isValid && currentValue
                    ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                    : "border-gray-300 focus:border-blue-500 focus:ring-blue-200"
                }`}
                placeholder="09:00-17:00 or Closed"
              />
              {!isValid && currentValue && (
                <p className="text-xs text-red-600 mt-1">
                  Invalid format. Use HH:MM-HH:MM or "Closed"
                </p>
              )}
            </div>

            <div className="hidden md:flex justify-end">
              {getStatusBadge(currentValue)}
            </div>
          </div>
        );
      })}

      {/* Helper Text */}
      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
        <p className="text-xs text-blue-800">
          <strong>Tip:</strong> Use 24-hour format (e.g., 09:00-17:00 for 9 AM
          to 5 PM). Type "Closed" for days when your shop is not open.
        </p>
      </div>
    </div>
  );
}
