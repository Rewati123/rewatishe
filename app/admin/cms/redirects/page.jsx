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
import { Switch } from "@/components/ui/switch";
import { Plus, MoreVertical, Pencil, Trash2, Search, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import RedirectFormModal from "../../components/cms/RedirectFormModal";
import DeleteConfirmDialog from "../../components/cms/DeleteConfirmDialog";
import useCmsStore from "@/stores/cms-store";

const CODE_COLORS = {
  301: "bg-green-100 text-green-700",
  302: "bg-blue-100 text-blue-700",
  307: "bg-purple-100 text-purple-700",
  308: "bg-indigo-100 text-indigo-700",
  410: "bg-red-100 text-red-700",
};

export default function CmsRedirectsPage() {
  const {
    redirects,
    isFetching: isFetchingRedirects,
    isCreating: isCreatingRedirect,
    isDeleting: isDeletingRedirect,
    fetchRedirects,
    createRedirect,
    updateRedirect,
    toggleRedirectActive,
    deleteRedirect,
  } = useCmsStore();

  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => { fetchRedirects(); }, []);

  const filtered = redirects.filter(
    (r) =>
      r.from_path.toLowerCase().includes(search.toLowerCase()) ||
      r.to_path.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async (payload) => {
    const { error } = await createRedirect(payload);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Redirect created"); setFormOpen(false); }
  };

  const handleEdit = async (payload) => {
    const { error } = await updateRedirect(editTarget.id, payload);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Updated"); setEditTarget(null); }
  };

  const handleDelete = async () => {
    const { error } = await deleteRedirect(deleteTarget.id);
    if (error) toast.error(error.message ?? "Failed");
    else { toast.success("Deleted"); setDeleteTarget(null); }
  };

  return (
    <div className="p-4 md:p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">URL Redirects</h1>
          <p className="text-sm text-muted-foreground">{redirects.length} rules</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> New Redirect
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search paths…"
            className="pl-8 w-64"
          />
        </div>
        <Button variant="outline" size="icon" onClick={fetchRedirects}>
          <RefreshCw className={`h-4 w-4 ${isFetchingRedirects ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
              <TableHead className="hidden sm:table-cell">Code</TableHead>
              <TableHead className="hidden md:table-cell">Hits</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isFetchingRedirects ? (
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
                  No redirects found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-sm max-w-[180px] truncate">{r.from_path}</TableCell>
                  <TableCell className="font-mono text-sm max-w-[180px] truncate text-muted-foreground">{r.to_path}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge className={CODE_COLORS[r.redirect_code] ?? "bg-gray-100 text-gray-600"}>
                      {r.redirect_code}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm">{r.hit_count ?? 0}</TableCell>
                  <TableCell>
                    <Switch
                      checked={r.is_active}
                      onCheckedChange={async (v) => {
                        const { error } = await toggleRedirectActive?.(r.id, v);
                        if (error) toast.error("Failed");
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditTarget(r)}>
                          <Pencil className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(r)}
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
      <RedirectFormModal
        open={formOpen || !!editTarget}
        onOpenChange={(o) => { if (!o) { setFormOpen(false); setEditTarget(null); } }}
        redirect={editTarget}
        onSubmit={editTarget ? handleEdit : handleCreate}
        isLoading={isCreatingRedirect}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete redirect?"
        description={`Rule "${deleteTarget?.from_path}" will be removed.`}
        onConfirm={handleDelete}
        isLoading={isDeletingRedirect}
        destructive
      />
    </div>
  );
}
