"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RefreshCw, Search, X } from "lucide-react";
import { toast } from "sonner";

import CommentTable from "../../components/cms/CommentTable";
import CmsPagination from "../../components/cms/CmsPagination";
import DeleteConfirmDialog from "../../components/cms/DeleteConfirmDialog";
import useCmsStore from "@/stores/cms-store";
import { CmsCommentService } from "@/lib/services/cms-service";

export default function CmsCommentsPage() {
  const {
    comments,
    commentMeta,
    isFetching,
    isDeleting,
    fetchComments,
    moderateComment,
    deleteComment,
  } = useCmsStore();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    fetchComments({ page: 1 });
  }, []);

  const handleFilter = () =>
    fetchComments({
      page: 1,
      search: search || undefined,
      is_approved: statusFilter === "approved" ? true : statusFilter === "pending" ? false : undefined,
      is_flagged: statusFilter === "flagged" ? true : undefined,
    });

  const handleApprove = async (comment) => {
    const { error } = await moderateComment(comment.id, { is_approved: !comment.is_approved });
    if (error) toast.error("Failed");
    else toast.success(comment.is_approved ? "Approval removed" : "Approved");
  };

  const handleFlag = async (comment) => {
    const { error } = await moderateComment(comment.id, { is_flagged: !comment.is_flagged });
    if (error) toast.error("Failed");
    else toast.success(comment.is_flagged ? "Unflagged" : "Flagged");
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await deleteComment(deleteTarget.id);
    setDeleteTarget(null);
    if (error) toast.error("Failed"); else toast.success("Deleted");
  };

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Comment Moderation</h1>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleFilter()}
            placeholder="Search comments…"
            className="pl-8 w-56"
          />
          {search && (
            <button className="absolute right-2.5 top-2.5" onClick={() => { setSearch(""); fetchComments({ page: 1 }); }}>
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); }}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="flagged">Flagged</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={handleFilter}>
          Search
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => fetchComments({ page: 1 })}
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      <CommentTable
        comments={comments}
        isLoading={isFetching}
        onApprove={handleApprove}
        onFlag={handleFlag}
        onDelete={setDeleteTarget}
      />

      {commentMeta && (
        <CmsPagination
          meta={commentMeta}
          onPageChange={(page) => fetchComments({ page })}
        />
      )}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete comment?"
        description="This comment will be permanently removed."
        onConfirm={handleDelete}
        isLoading={isDeleting}
        destructive
      />
    </div>
  );
}
