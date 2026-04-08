"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Eye,
  Pencil,
  Trash2,
  MoreVertical,
  CheckCircle2,
  Clock,
  Archive,
  FileText,
  Star,
  EyeOff,
} from "lucide-react";

const STATUS_CONFIG = {
  published: { label: "Published", color: "bg-green-100 text-green-700", icon: CheckCircle2 },
  draft: { label: "Draft", color: "bg-yellow-100 text-yellow-700", icon: FileText },
  scheduled: { label: "Scheduled", color: "bg-blue-100 text-blue-700", icon: Clock },
  archived: { label: "Archived", color: "bg-gray-100 text-gray-600", icon: Archive },
  review: { label: "In Review", color: "bg-orange-100 text-orange-700", icon: Eye },
};

const TYPE_COLORS = {
  post: "bg-purple-100 text-purple-700",
  page: "bg-indigo-100 text-indigo-700",
  product: "bg-teal-100 text-teal-700",
  announcement: "bg-red-100 text-red-700",
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${cfg.color}`}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

export default function CmsContentTable({
  items = [],
  onEdit,
  onView,
  onPublish,
  onArchive,
  onSoftDelete,
  onDelete,
  isLoading = false,
}) {
  if (isLoading) {
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {Array.from({ length: 6 }).map((__, j) => (
                  <TableCell key={j}>
                    <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-md border flex items-center justify-center h-40 text-muted-foreground text-sm">
        No content found. Create your first post!
      </div>
    );
  }

  return (
    <div className="rounded-md border overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Title</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden lg:table-cell">Category</TableHead>
            <TableHead className="hidden md:table-cell text-right">Views</TableHead>
            <TableHead className="hidden md:table-cell text-right">Likes</TableHead>
            <TableHead className="hidden sm:table-cell">Date</TableHead>
            <TableHead className="w-12" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id} className="group">
              {/* Title */}
              <TableCell className="max-w-[260px]">
                <div className="flex items-start gap-2">
                  {item.is_featured && (
                    <Star className="h-3.5 w-3.5 text-yellow-500 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <p className="font-medium line-clamp-1">{item.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      /{item.slug}
                    </p>
                  </div>
                </div>
              </TableCell>

              {/* Type */}
              <TableCell>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
                    TYPE_COLORS[item.type] ?? "bg-gray-100 text-gray-600"
                  }`}
                >
                  {item.type}
                </span>
              </TableCell>

              {/* Status */}
              <TableCell>
                <StatusBadge status={item.status} />
              </TableCell>

              {/* Category */}
              <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                {item.cms_categories?.name ?? "—"}
              </TableCell>

              {/* Views */}
              <TableCell className="hidden md:table-cell text-right text-sm">
                {item.view_count?.toLocaleString() ?? 0}
              </TableCell>

              {/* Likes */}
              <TableCell className="hidden md:table-cell text-right text-sm">
                {item.like_count ?? 0}
              </TableCell>

              {/* Date */}
              <TableCell className="hidden sm:table-cell text-xs text-muted-foreground whitespace-nowrap">
                {item.published_at
                  ? new Date(item.published_at).toLocaleDateString()
                  : new Date(item.created_at).toLocaleDateString()}
              </TableCell>

              {/* Actions */}
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onEdit(item)}>
                      <Pencil className="h-4 w-4 mr-2" /> Edit
                    </DropdownMenuItem>
                    {onView && (
                      <DropdownMenuItem onClick={() => onView(item)}>
                        <Eye className="h-4 w-4 mr-2" /> Preview
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    {item.status !== "published" && (
                      <DropdownMenuItem onClick={() => onPublish(item)}>
                        <CheckCircle2 className="h-4 w-4 mr-2 text-green-600" />
                        Publish
                      </DropdownMenuItem>
                    )}
                    {item.status !== "archived" && (
                      <DropdownMenuItem onClick={() => onArchive(item)}>
                        <Archive className="h-4 w-4 mr-2" /> Archive
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => onSoftDelete(item)}
                      className="text-orange-600"
                    >
                      <EyeOff className="h-4 w-4 mr-2" /> Soft Delete
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onDelete(item)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" /> Hard Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
