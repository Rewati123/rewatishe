"use client";

import React, {
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Search,
  X,
  Users,
  UserCheck,
  UserX,
  Clock,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import UserDetailModal from "../components/profile/UserDetailModal";
import UserActions from "../components/profile/UserActions";
import useProfileStore from "@/stores/profilesStore";
import useSidebarStore from '../../../stores/useSidebarStore';

// ─── How many rows to show per page ──────────────────────────────────────────
const LIMIT = 20;

// ─── Debounce hook — waits for the user to stop typing before firing ─────────
function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function UsersPage() {
  // ── Local UI state ──────────────────────────────────────────────────────────
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { isSidebarCollapsed, setIsSidebarCollapsed, toggleSidebar } = useSidebarStore();

  // Total count from the DB (separate lightweight query)
  const [totalCount, setTotalCount] = useState(null);

  // Debounced search — only fires the store fetch after user stops typing
  const debouncedSearch = useDebounce(searchQuery, 400);

  // ── Profile store ───────────────────────────────────────────────────────────
  const { allProfiles, isLoading, error, loadAllProfiles, searchUsers } =
    useProfileStore();

  // ── Stats derived from the loaded batch ────────────────────────────────────
  const stats = useMemo(() => {
    const active = allProfiles.filter(
      (u) => u.account_status === "active",
    ).length;
    const pending = allProfiles.filter(
      (u) => u.account_status === "pending",
    ).length;
    const inactive = allProfiles.filter(
      (u) =>
        u.account_status === "inactive" || u.account_status === "suspended",
    ).length;
    return { active, pending, inactive };
  }, [allProfiles]);

  // ── Fetch total count once on mount ────────────────────────────────────────
  useEffect(() => {
    loadAllProfiles(null, { page: 0, limit: LIMIT }).then((res) => {
      if (res?.total !== undefined) setTotalCount(res.total);
      else if (res?.count !== undefined) setTotalCount(res.count);
    });
  }, []);

  // ── When search query changes ──────────────────────────────────────────────
  useEffect(() => {
    setPage(1);

    if (debouncedSearch.trim()) {
      searchUsers(debouncedSearch.trim(), {
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
    } else {
      loadAllProfiles(null, {
        page: 0,
        limit: LIMIT,
        status: statusFilter !== "all" ? statusFilter : undefined,
      });
    }
  }, [debouncedSearch, statusFilter]);

  // ── Client-side pagination ─────────────────────────────────────────────────
  const paginated = useMemo(() => {
    return allProfiles.slice((page - 1) * LIMIT, page * LIMIT);
  }, [allProfiles, page]);

  const totalPages = Math.max(1, Math.ceil(allProfiles.length / LIMIT));

  // ── Load next page when user navigates ─────────────────────────────────────
  const handlePageChange = useCallback(
    async (nextPage) => {
      setPage(nextPage);
      if (!debouncedSearch.trim() && nextPage * LIMIT > allProfiles.length) {
        await loadAllProfiles(null, {
          page: nextPage - 1,
          limit: LIMIT,
          status: statusFilter !== "all" ? statusFilter : undefined,
        });
      }
    },
    [debouncedSearch, allProfiles.length, statusFilter],
  );

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all";

  const handleRowClick = (user) => {
    setSelectedUser(user);
    setModalOpen(true);
  };

  const displayTotal = totalCount ?? allProfiles.length;

  return (
    <div className="relative">
      <div className="fixed inset-0 overflow-auto top-14" style={{
        left: !isSidebarCollapsed ? "16rem" : "5rem",
        top: "3.5rem",
      }}>
        <div className="p-4 md:p-6 space-y-5">
          {/* ── Page header ──────────────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight">Users</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Manage and view all registered users
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => loadAllProfiles(null, { page: 0, limit: LIMIT })}
                disabled={isLoading}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </div>

          {/* ── Stats cards ──────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon={<Users className="h-4 w-4" />}
              label="Total Users"
              value={isLoading && displayTotal === 0 ? null : displayTotal}
              color="text-blue-600"
              bg="bg-blue-50 dark:bg-blue-950/30"
            />
            <StatCard
              icon={<UserCheck className="h-4 w-4" />}
              label="Active"
              value={isLoading ? null : stats.active}
              color="text-green-600"
              bg="bg-green-50 dark:bg-green-950/30"
            />
            <StatCard
              icon={<Clock className="h-4 w-4" />}
              label="Pending"
              value={isLoading ? null : stats.pending}
              color="text-yellow-600"
              bg="bg-yellow-50 dark:bg-yellow-950/30"
            />
            <StatCard
              icon={<UserX className="h-4 w-4" />}
              label="Inactive"
              value={isLoading ? null : stats.inactive}
              color="text-red-500"
              bg="bg-red-50 dark:bg-red-950/30"
            />
          </div>

          {/* ── Search + Filter bar ───────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search by name, username, email or phone…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="gap-1.5 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>

          {/* Search note */}
          {debouncedSearch.trim() && (
            <p className="text-xs text-muted-foreground -mt-2">
              Searching across all users in the database…
            </p>
          )}

          {/* ── Error ────────────────────────────────────────────────────── */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>Error loading users: {error}</AlertDescription>
            </Alert>
          )}

          {/* ── Table with responsive overflow ────────────────────────────────────── */}
          <div className="rounded-lg border overflow-x-auto">
            <div className="min-w-[640px] md:min-w-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-[120px] md:w-[140px]">
                      Username
                    </TableHead>
                    <TableHead className="min-w-[150px]">Full Name</TableHead>
                    <TableHead className="min-w-[180px]">Email</TableHead>
                    <TableHead className="min-w-[120px]">Phone</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                    <TableHead className="w-[100px]">Joined</TableHead>
                    <TableHead className="w-[100px] text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {isLoading ? (
                    // Skeleton rows - 7 columns to match header
                    Array.from({ length: 8 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : paginated.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center text-muted-foreground py-12"
                      >
                        {hasActiveFilters
                          ? "No users match your search or filter."
                          : "No users found."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginated.map((user) => (
                      <TableRow
                        key={user.id}
                        className="hover:bg-muted/60 transition-colors group cursor-pointer"
                        onClick={() => handleRowClick(user)}
                      >
                        <TableCell className="font-mono text-xs font-medium">
                          <span className="truncate block max-w-[100px] md:max-w-none">
                            {user.username || "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 shrink-0 rounded-full bg-muted flex items-center justify-center text-xs font-semibold uppercase">
                              {(user.full_name || user.username || "?")[0]}
                            </div>
                            <span className="truncate max-w-[120px] md:max-w-[200px]">
                              {user.full_name || "—"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="truncate block max-w-[160px] md:max-w-[200px]">
                            {user.email || "—"}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="truncate block max-w-[100px] md:max-w-none">
                            {user.phone || "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={user.account_status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                          {user.created_at
                            ? new Date(user.created_at).toLocaleDateString()
                            : "—"}
                        </TableCell>
                        <TableCell
                          className="text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <UserActions user={user} triggerVariant="button" />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* ── Pagination ───────────────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground text-center sm:text-left">
              {allProfiles.length === 0 ? (
                "No results"
              ) : (
                <>
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {(page - 1) * LIMIT + 1}–
                    {Math.min(page * LIMIT, allProfiles.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-medium text-foreground">
                    {debouncedSearch ? allProfiles.length : displayTotal}
                  </span>
                  {!debouncedSearch &&
                    totalCount &&
                    totalCount > allProfiles.length && (
                      <span className="text-xs ml-1 text-muted-foreground">
                        ({allProfiles.length} loaded)
                      </span>
                    )}
                </>
              )}
            </p>

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1 || isLoading}
                onClick={() => handlePageChange(page - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground px-1">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() => handlePageChange(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>

          {/* ── User detail modal ─────────────────────────────────────────── */}
          <UserDetailModal
            user={selectedUser}
            open={modalOpen}
            onClose={() => setModalOpen(false)}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Stat card component ──────────────────────────────────────────────────────
function StatCard({ icon, label, value, color, bg }) {
  return (
    <Card className="border shadow-sm">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <div className={`p-1.5 rounded-md ${bg}`}>
            <span className={color}>{icon}</span>
          </div>
        </div>
        {value === null ? (
          <Skeleton className="h-7 w-16" />
        ) : (
          <p className="text-2xl font-bold">{value.toLocaleString()}</p>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Status badge component ───────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    active: "text-green-700 bg-green-50 border-green-200 dark:bg-green-950/40",
    pending:
      "text-yellow-700 bg-yellow-50 border-yellow-200 dark:bg-yellow-950/40",
    inactive: "text-gray-600 bg-gray-100 border-gray-200 dark:bg-gray-800/40",
    suspended: "text-red-600 bg-red-50 border-red-200 dark:bg-red-950/40",
  };
  const cls = map[status] ?? "text-muted-foreground bg-muted border-border";
  return (
    <Badge variant="outline" className={`text-xs capitalize ${cls}`}>
      {status || "—"}
    </Badge>
  );
}
