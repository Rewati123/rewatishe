"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import CmsStatsBar from "../components/cms/CmsStatsBar";
import CmsFilters from "../components/cms/CmsFilters";
import CmsContentTable from "../components/cms/CmsContentTable";
import CmsPagination from "../components/cms/CmsPagination";
import DeleteConfirmDialog from "../components/cms/DeleteConfirmDialog";

import useCmsStore from "@/stores/cms-store";

export default function CmsPage() {
  const router = useRouter();

  const {
    // Content
    items: contentItems,
    contentMeta,
    contentFilters,
    isFetching,
    isDeleting,
    fetchContents,
    publishContent,
    archiveContent,
    softDeleteContent,
    deleteContent,

    // Categories (for filter)
    categories,
    fetchCategories,
  } = useCmsStore();

  // Derive stats from loaded items
  const stats = {
    total: contentMeta?.total ?? 0,
    published: contentItems.filter((i) => i.status === "published").length,
    draft: contentItems.filter((i) => i.status === "draft").length,
    scheduled: contentItems.filter((i) => i.status === "scheduled").length,
    archived: contentItems.filter((i) => i.status === "archived").length,
    totalViews: contentItems.reduce((s, i) => s + (i.view_count ?? 0), 0),
    totalLikes: contentItems.reduce((s, i) => s + (i.like_count ?? 0), 0),
    totalComments: contentItems.reduce((s, i) => s + (i.comment_count ?? 0), 0),
  };

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [softDeleteTarget, setSoftDeleteTarget] = useState(null);
  const [activeTab, setActiveTab] = useState("content");

  // ── initial load ──────────────────────────────────────
  useEffect(() => {
    fetchContents();
    fetchCategories();
  }, []);

  // ── filters ────────────────────────────────────────────
  const handleFilterChange = (key, value) => {
    fetchContents({ [key]: value, page: 1 });
  };

  const handleSearch = () => fetchContents({ page: 1 });
  const handleReset = () => {
    fetchContents({ search: "", type: undefined, status: undefined, category_id: undefined, page: 1 });
  };
  const handleRefresh = () => fetchContents();

  const handlePageChange = (page) => fetchContents({ page });

  // ── row actions ────────────────────────────────────────
  const handlePublish = async (item) => {
    const { error } = await publishContent(item.id);
    if (error) toast.error("Failed to publish");
    else toast.success("Published!");
  };

  const handleArchive = async (item) => {
    const { error } = await archiveContent(item.id);
    if (error) toast.error("Failed to archive");
    else toast.success("Archived");
  };

  const handleSoftDelete = (item) => setSoftDeleteTarget(item);
  const handleDelete = (item) => setDeleteTarget(item);

  const confirmSoftDelete = async () => {
    if (!softDeleteTarget) return;
    const { error } = await softDeleteContent(softDeleteTarget.id);
    setSoftDeleteTarget(null);
    if (error) toast.error("Failed"); else toast.success("Soft-deleted");
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const { error } = await deleteContent(deleteTarget.id);
    setDeleteTarget(null);
    if (error) toast.error("Failed to delete"); else toast.success("Deleted permanently");
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">CMS</h1>
          <p className="text-sm text-muted-foreground">
            Manage blog posts, pages, and announcements
          </p>
        </div>
        <Button onClick={() => router.push("/admin/cms/new")}>
          <Plus className="h-4 w-4 mr-2" /> New Content
        </Button>
      </div>

      {/* Stats */}
      <CmsStatsBar stats={stats} />

      {/* Filters */}
      <CmsFilters
        filters={contentFilters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onReset={handleReset}
        onRefresh={handleRefresh}
        categories={categories}
        isLoading={isFetching}
      />

      {/* Table */}
      <CmsContentTable
        items={contentItems}
        isLoading={isFetching}
        onEdit={(item) => router.push(`/admin/cms/${item.id}/edit`)}
        onPublish={handlePublish}
        onArchive={handleArchive}
        onSoftDelete={handleSoftDelete}
        onDelete={handleDelete}
      />

      {/* Pagination */}
      {contentMeta && (
        <CmsPagination meta={contentMeta} onPageChange={handlePageChange} />
      )}

      {/* Soft-delete confirm */}
      <DeleteConfirmDialog
        open={!!softDeleteTarget}
        onOpenChange={(o) => !o && setSoftDeleteTarget(null)}
        title="Soft delete content?"
        description={`"${softDeleteTarget?.title}" will be hidden from the website but can be recovered.`}
        onConfirm={confirmSoftDelete}
        isLoading={isDeleting}
        destructive={false}
      />

      {/* Hard-delete confirm */}
      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Permanently delete?"
        description={`"${deleteTarget?.title}" will be irreversibly removed including all comments and media links.`}
        onConfirm={confirmDelete}
        isLoading={isDeleting}
        destructive
      />
    </div>
  );
}
