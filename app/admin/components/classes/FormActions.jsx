"use client";

import { Loader2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FormActions({
  isEdit,
  loading,
  uploading,
  onCancel,
  onSubmit,
}) {
  const isUploading = Object.values(uploading).some((v) => v);

  return (
    <div className="flex items-center justify-end space-x-4">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        disabled={loading}
      >
        Cancel
      </Button>
      <Button
        type="submit"
        disabled={loading || isUploading}
        className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            {isEdit ? "Updating..." : "Creating..."}
          </>
        ) : (
          <>
            <Check className="w-4 h-4 mr-2" />
            {isEdit ? "Update Program" : "Create Program"}
          </>
        )}
      </Button>
    </div>
  );
}
