"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PageHeader({ onAddNew }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Programs Management
        </h1>
        <p className="text-gray-600 mt-1">
          Manage audio and video programs for your radio feature
        </p>
      </div>
      <Button
        onClick={onAddNew}
        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add New Program
      </Button>
    </div>
  );
}
