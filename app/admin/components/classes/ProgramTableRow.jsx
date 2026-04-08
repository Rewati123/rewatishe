"use client";

import {
  Play,
  Video,
  Edit,
  Trash2,
  Eye,
  Heart,
  Star,
  CheckCircle,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TableRow, TableCell } from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function ProgramTableRow({
  program,
  onEdit,
  onDelete,
  onToggleFeatured,
  onTogglePublished,
}) {
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <TableRow>
      {/* Title & Thumbnail */}
      <TableCell>
        <div className="flex items-center space-x-3">
          {program.image_url && (
            <img
              src={program.image_url}
              alt={program.title}
              className="w-12 h-12 rounded object-cover"
            />
          )}
          <div>
            <p className="font-medium truncate" style={{ maxWidth: 150 }}>
              {program.title}
            </p>
            <p className="text-sm text-gray-500">{program.duration}</p>
          </div>
        </div>
      </TableCell>

      {/* Media Type */}
      <TableCell>
        <Badge
          variant={program.media_type === "audio" ? "default" : "destructive"}
        >
          {program.media_type === "audio" ? (
            <Play className="w-3 h-3 mr-1" />
          ) : (
            <Video className="w-3 h-3 mr-1" />
          )}
          {program.media_type}
        </Badge>
      </TableCell>

      {/* Category */}
      <TableCell>
        <span>{program.category}</span>
      </TableCell>

      {/* Language */}
      <TableCell>
        <Badge variant="outline">{program.language}</Badge>
      </TableCell>

      {/* Stats */}
      <TableCell>
        <div className="flex items-center space-x-3 text-sm">
          <span className="flex items-center">
            <Eye className="w-3 h-3 mr-1" />
            {program.view_count || 0}
          </span>
          <span className="flex items-center">
            <Heart className="w-3 h-3 mr-1" />
            {program.like_count || 0}
          </span>
        </div>
      </TableCell>

      {/* Status */}
      <TableCell>
        <div className="flex flex-col space-y-1">
          <Badge
            variant={program.published_at ? "success" : "secondary"}
            className={
              program.published_at ? "bg-green-100 text-green-800" : ""
            }
          >
            {program.published_at ? "Published" : "Draft"}
          </Badge>
          {program.featured && (
            <Badge className="bg-yellow-100 text-yellow-800">
              <Star className="w-3 h-3 mr-1" />
              Featured
            </Badge>
          )}
        </div>
      </TableCell>

      {/* Created Date */}
      <TableCell>
        <span>{formatDate(program.created_at)}</span>
      </TableCell>

      {/* Actions */}
      <TableCell className="text-right">
        <TooltipProvider>
          <div className="flex items-center justify-end space-x-2">
            {/* Featured Toggle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleFeatured(program)}
                >
                  <Star
                    className={`w-4 h-4 ${
                      program.featured ? "fill-yellow-400 text-yellow-400" : ""
                    }`}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{program.featured ? "Remove from featured" : "Add to featured"}</p>
              </TooltipContent>
            </Tooltip>

            {/* Published Toggle */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onTogglePublished(program)}
                >
                  {program.published_at ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{program.published_at ? "Unpublish program" : "Publish program"}</p>
              </TooltipContent>
            </Tooltip>

            {/* Edit Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" onClick={() => onEdit(program.id)}>
                  <Edit className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Edit program details</p>
              </TooltipContent>
            </Tooltip>

            {/* Delete Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(program)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Delete this program</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </TableCell>
    </TableRow>
  );
}