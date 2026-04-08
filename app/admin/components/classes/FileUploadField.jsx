"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export default function FileUploadField({
  label,
  accept,
  icon: Icon,
  file,
  preview,
  onFileChange,
  onRemove,
  fileType = "file",
}) {
  const renderPreview = () => {
    if (fileType === "image" && preview) {
      return (
        <div className="relative">
          <img
            src={preview}
            alt="Preview"
            className="w-full h-48 object-cover rounded"
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="absolute top-2 right-2"
            onClick={onRemove}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      );
    }

    if ((fileType === "audio" || fileType === "video") && (preview || file)) {
      return (
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Icon className={`w-5 h-5 ${fileType === "audio" ? "text-blue-600" : "text-red-600"}`} />
            <span className="text-sm">{file?.name || `${fileType} file uploaded`}</span>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      );
    }

    return null;
  };

  const hasContent = preview || file;

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
        {hasContent ? (
          renderPreview()
        ) : (
          <label className="flex flex-col items-center cursor-pointer">
            <Icon className="w-12 h-12 text-gray-400 mb-2" />
            <span className="text-sm text-gray-600">Click to upload {label.toLowerCase()}</span>
            <input
              type="file"
              accept={accept}
              className="hidden"
              onChange={onFileChange}
            />
          </label>
        )}
      </div>
    </div>
  );
}
