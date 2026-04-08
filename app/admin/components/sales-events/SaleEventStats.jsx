"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarDays, CheckCircle2, Clock, Tag } from "lucide-react";

export default function SaleEventStats({ stats = {} }) {
  const {
    total = 0,
    active = 0,
    draft = 0,
    expired = 0,
    totalEnrollments = 0,
    acceptedEnrollments = 0,
  } = stats;

  const items = [
    { title: "Total Events", value: total, icon: Tag, color: "text-blue-600", bg: "bg-blue-50" },
    { title: "Active", value: active, icon: CheckCircle2, color: "text-green-600", bg: "bg-green-50" },
    { title: "Draft", value: draft, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-50" },
    { title: "Enrollments", value: totalEnrollments, icon: CalendarDays, color: "text-purple-600", bg: "bg-purple-50" },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
              <div className={`${item.bg} p-2 rounded-lg`}>
                <Icon className={`h-4 w-4 ${item.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{item.value}</div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
