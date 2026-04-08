"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Plus, MoreVertical, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

import CategoryFormModal from "../../components/cms/CategoryFormModal";
import DeleteConfirmDialog from "../../components/cms/DeleteConfirmDialog";
import useCmsStore from "@/stores/cms-store";

export default function CmsCategoriesPage() {
  const {
    categories,
    isFetching: isFetchingCategories,
    isCreating: isCreatingCategory,
    isDeleting: isDeletingCategory,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
    mediaItems,
    fetchMedia,
  } = useCmsStore();

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    fetchCategories();
    fetchMedia();
  }, []);

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (payload) => {
    const { error } = await createCategory(payload);
    if (error) toast.error(typeof error === "string" ? error : (error?.message ?? "Failed to create category"));
    else { toast.success("Category created"); setFormOpen(false); }
  };

  const handleEdit = async (payload) => {
    const { error } = await updateCategory(editTarget.id, payload);
    if (error) toast.error(typeof error === "string" ? error : (error?.message ?? "Failed to update category"));
    else { toast.success("Updated"); setEditTarget(null); }
  };

  const handleDelete = async () => {
    const { error } = await deleteCategory(deleteTarget.id);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Deleted"); setDeleteTarget(null); }
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Categories</h1>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Category
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search categories…"
          className="pl-8"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead className="hidden sm:table-cell">Parent</TableHead>
              <TableHead className="hidden md:table-cell">Sort</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isFetchingCategories ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  {[1,2,3,4,5,6].map((j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-3/4" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground h-24">
                  No categories found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((cat) => (
                <TableRow key={cat.id}>
                  <TableCell className="font-medium">{cat.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{cat.slug}</TableCell>
                  <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                    {cat.parent_id
                      ? categories.find((c) => c.id === cat.parent_id)?.name ?? "—"
                      : "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm">{cat.sort_order}</TableCell>
                  <TableCell>
                    <Badge className={cat.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}>
                      {cat.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditTarget(cat)}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(cat)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modals */}
      <CategoryFormModal
        open={formOpen || !!editTarget}
        onOpenChange={(o) => { if (!o) { setFormOpen(false); setEditTarget(null); } }}
        category={editTarget}
        categories={categories}
        onSubmit={editTarget ? handleEdit : handleCreate}
        isLoading={isCreatingCategory}
        mediaItems={mediaItems}
        onRefreshMedia={() => fetchMedia()}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete category?"
        description={`"${deleteTarget?.name}" will be removed. Content in this category will become uncategorized.`}
        onConfirm={handleDelete}
        isLoading={isDeletingCategory}
        destructive
      />
    </div>
  );
}
