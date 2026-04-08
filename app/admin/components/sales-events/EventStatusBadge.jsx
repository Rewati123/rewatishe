"use client";

import { Badge } from "@/components/ui/badge";
import { SALE_EVENT_STATUS } from "@/lib/schemas/sales.event-validation";

const config = {
  [SALE_EVENT_STATUS.DRAFT]: {
    label: "Draft",
    className: "bg-gray-100 text-gray-700 border-gray-200",
  },
  [SALE_EVENT_STATUS.ACTIVE]: {
    label: "Active",
    className: "bg-green-100 text-green-700 border-green-200",
  },
  [SALE_EVENT_STATUS.EXPIRED]: {
    label: "Expired",
    className: "bg-red-100 text-red-600 border-red-200",
  },
};

export default function EventStatusBadge({ status }) {
  const cfg = config[status] ?? {
    label: status ?? "Unknown",
    className: "bg-gray-100 text-gray-500",
  };
  return (
    <Badge variant="outline" className={`text-xs font-medium ${cfg.className}`}>
      {cfg.label}
    </Badge>
  );
}
