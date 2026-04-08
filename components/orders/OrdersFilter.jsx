"use client";

import { useState } from "react";
import { Search, Filter } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const STATUS_OPTIONS = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function OrdersFilter({ filters, onFilterChange, loading }) {
  const [searchQuery, setSearchQuery] = useState(filters.search_query || "");
  const [selectedStatus, setSelectedStatus] = useState(filters.status || "all");

  const handleSearch = (e) => {
    e.preventDefault();
    onFilterChange({ ...filters, search_query: searchQuery, page: 1 });
  };

  const handleStatusChange = (status) => {
    setSelectedStatus(status);
    onFilterChange({ ...filters, status: status === "all" ? null : status, page: 1 });
  };

  return (
    <div className="bg-white rounded-lg p-6 mb-6 border border-gray-200">
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-5 h-5 text-gray-600" />
        <h3 className="font-semibold text-gray-900">Filter Orders</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1">
        {/* Search */}
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order number..."
            className="pl-10"
            disabled={loading}
          />
        </form>

        {/* Status Filter */}
        <Select
          value={selectedStatus}
          onValueChange={handleStatusChange}
          disabled={loading}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
