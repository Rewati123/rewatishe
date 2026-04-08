"use client";

import { Badge } from "@/components/ui/badge";
import { ENROLLMENT_STATUS } from "@/lib/schemas/sales.event-validation";

const config = {
  [ENROLLMENT_STATUS.PENDING]: {
    label: "Pending",
    className: "bg-yellow-100 text-yellow-700 border-yellow-200",
  },
  [ENROLLMENT_STATUS.ACCEPTED]: {
    label: "Accepted",
    className: "bg-green-100 text-green-700 border-green-200",
  },
  [ENROLLMENT_STATUS.REJECTED]: {
    label: "Rejected",
    className: "bg-red-100 text-red-600 border-red-200",
  },
};

export default function EnrollmentStatusBadge({ status }) {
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
