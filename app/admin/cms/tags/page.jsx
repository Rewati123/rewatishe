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
import { Plus, MoreVertical, Pencil, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

import TagFormModal from "../../components/cms/TagFormModal";
import DeleteConfirmDialog from "../../components/cms/DeleteConfirmDialog";
import useCmsStore from "@/stores/cms-store";

export default function CmsTagsPage() {
  const {
    tags,
    isFetching: isFetchingTags,
    isCreating: isCreatingTag,
    isDeleting: isDeletingTag,
    fetchTags,
    createTag,
    updateTag,
    deleteTag,
  } = useCmsStore();

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => { fetchTags(); }, []);

  const filtered = tags.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (payload) => {
    const { error } = await createTag(payload);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Tag created"); setFormOpen(false); }
  };

  const handleEdit = async (payload) => {
    const { error } = await updateTag(editTarget.id, payload);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Updated"); setEditTarget(null); }
  };

  const handleDelete = async () => {
    const { error } = await deleteTag(deleteTarget.id);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Deleted"); setDeleteTarget(null); }
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tags</h1>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Tag
        </Button>
      </div>

      <div className="relative max-w-xs">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tags…"
          className="pl-8"
        />
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isFetchingTags ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {[1,2,3].map((j) => (
                    <TableCell key={j}><div className="h-4 bg-muted animate-pulse rounded w-3/4" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground h-24">
                  No tags found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((tag) => (
                <TableRow key={tag.id}>
                  <TableCell className="font-medium">{tag.name}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{tag.slug}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditTarget(tag)}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(tag)}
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

      <TagFormModal
        open={formOpen || !!editTarget}
        onOpenChange={(o) => { if (!o) { setFormOpen(false); setEditTarget(null); } }}
        tag={editTarget}
        onSubmit={editTarget ? handleEdit : handleCreate}
        isLoading={isCreatingTag}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete tag?"
        description={`"${deleteTarget?.name}" will be removed from all content.`}
        onConfirm={handleDelete}
        isLoading={isDeletingTag}
        destructive
      />
    </div>
  );
}
