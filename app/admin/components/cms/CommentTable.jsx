"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Flag,
  Trash2,
  ChevronRight,
  MessageSquare,
} from "lucide-react";

function CommentRow({ comment, depth = 0, onApprove, onFlag, onDelete }) {
  const indent = depth * 24;

  return (
    <>
      <TableRow>
        {/* Author + body */}
        <TableCell style={{ paddingLeft: `${16 + indent}px` }}>
          <div className="flex items-start gap-2">
            {depth > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground mt-1 shrink-0" />}
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground mb-0.5">
                {comment.profiles?.full_name ?? "Anonymous user"}
                <span className="ml-2 text-xs font-normal">
                  {new Date(comment.created_at).toLocaleDateString()}
                </span>
              </p>
              <p className="text-sm line-clamp-2">{comment.body}</p>
            </div>
          </div>
        </TableCell>

        {/* Status */}
        <TableCell className="hidden sm:table-cell">
          <div className="flex flex-col gap-1">
            {comment.is_approved ? (
              <Badge className="bg-green-100 text-green-700 text-xs w-fit">
                Approved
              </Badge>
            ) : (
              <Badge className="bg-yellow-100 text-yellow-700 text-xs w-fit">
                Pending
              </Badge>
            )}
            {comment.is_flagged && (
              <Badge className="bg-red-100 text-red-700 text-xs w-fit">
                Flagged
              </Badge>
            )}
          </div>
        </TableCell>

        {/* Actions */}
        <TableCell className="text-right">
          <div className="flex items-center justify-end gap-1">
            {!comment.is_approved && (
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-green-600"
                title="Approve"
                onClick={() => onApprove(comment)}
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              className={`h-7 w-7 ${comment.is_flagged ? "text-red-500" : "text-muted-foreground"}`}
              title={comment.is_flagged ? "Unflag" : "Flag"}
              onClick={() => onFlag(comment)}
            >
              <Flag className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-destructive"
              title="Delete"
              onClick={() => onDelete(comment)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </TableCell>
      </TableRow>

      {/* Replies */}
      {comment.replies?.map((reply) => (
        <CommentRow
          key={reply.id}
          comment={reply}
          depth={depth + 1}
          onApprove={onApprove}
          onFlag={onFlag}
          onDelete={onDelete}
        />
      ))}
    </>
  );
}

export default function CommentTable({
  comments = [],
  isLoading = false,
  onApprove,
  onFlag,
  onDelete,
}) {
  if (isLoading) {
    return (
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Comment</TableHead>
              <TableHead className="hidden sm:table-cell">Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {[1, 2, 3].map((j) => (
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

  if (!comments.length) {
    return (
      <div className="rounded-md border flex items-center justify-center h-32 gap-2 text-muted-foreground text-sm">
        <MessageSquare className="h-5 w-5" /> No comments to moderate.
      </div>
    );
  }

  return (
    <div className="rounded-md border overflow-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Comment</TableHead>
            <TableHead className="hidden sm:table-cell">Status</TableHead>
            <TableHead className="text-right w-28">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {comments.map((comment) => (
            <CommentRow
              key={comment.id}
              comment={comment}
              onApprove={onApprove}
              onFlag={onFlag}
              onDelete={onDelete}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
