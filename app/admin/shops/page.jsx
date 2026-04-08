
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, Plus, RefreshCw, Store } from "lucide-react";
import ShopViewModal from "@/components/admin/shops/ShopViewModal";
import ShopEditModal from "@/components/admin/shops/ShopEditModal";
import ShopProductsModal from "@/components/admin/shops/ShopProductsModal";
import ShopDeleteConfirmDialog from "@/components/admin/shops/ShopDeleteConfirmDialog";
import SearchModal from "../components/SearchModal";
import CreateShopModal from "../components/shop/ShopCreateModal";
import ShopStats from "../components/shop/ShopStats";
import ShopFilters from "../components/shop/ShopFilters";
import ShopTable from "../components/shop/ShopTable";
import ShopPagination from "../components/shop/ShopPagination";
import useSidebarStore from '../../../stores/useSidebarStore';

export default function ShopsPage() {
  const [shops, setShops] = useState([]);
  const [allShops, setAllShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const { isSidebarCollapsed, setIsSidebarCollapsed, toggleSidebar } = useSidebarStore();

  // Filter and search states
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterVerified, setFilterVerified] = useState("all");
  const [filterCurrency, setFilterCurrency] = useState("all");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [productsModalOpen, setProductsModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [searchUserModalOpen, setSearchUserModalOpen] = useState(false);
  const [selectedShop, setSelectedShop] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  

  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    verified: 0,
  });

  const fetchShops = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/shop?page=1&limit=1000`); // Fetch all shops
      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Failed to fetch shops");
      }

      const shopsData = result.data || [];
      setAllShops(shopsData);
      setShops(shopsData);

      // Calculate stats
      setStats({
        total: shopsData.length,
        active: shopsData.filter((s) => s.is_active).length,
        inactive: shopsData.filter((s) => !s.is_active).length,
        verified: shopsData.filter((s) => s.verified).length,
      });

      setCurrentPage(1);
    } catch (err) {
      console.error("Fetch shops error:", err);
      toast.error("Failed to fetch shops");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  const handleView = (shop) => {
    setSelectedShop(shop);
    setViewModalOpen(true);
  };

  const handleEdit = (shop) => {
    setSelectedShop(shop);
    setEditModalOpen(true);
  };

  const handleDelete = (shop) => {
    setSelectedShop(shop);
    setDeleteDialogOpen(true);
  };

  const handleViewProducts = (shop) => {
    setSelectedShop(shop);
    setProductsModalOpen(true);
  };

  const handleSuccess = () => {
    fetchShops();
  };

  const handleRefresh = () => {
    toast.info("Refreshing shops...");
    fetchShops();
  };

  // Filter shops based on search and filters
  useEffect(() => {
    let filtered = [...allShops];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (shop) =>
          shop.shop_name?.toLowerCase().includes(query) ||
          shop.shop_email?.toLowerCase().includes(query) ||
          shop.shop_phone_number?.toLowerCase().includes(query) ||
          shop.shop_description?.toLowerCase().includes(query) ||
          shop.slug?.toLowerCase().includes(query),
      );
    }

    // Status filter
    if (filterStatus !== "all") {
      filtered = filtered.filter((shop) =>
        filterStatus === "active" ? shop.is_active : !shop.is_active,
      );
    }

    // Verified filter
    if (filterVerified !== "all") {
      filtered = filtered.filter((shop) =>
        filterVerified === "verified" ? shop.verified : !shop.verified,
      );
    }

    // Currency filter
    if (filterCurrency !== "all") {
      filtered = filtered.filter(
        (shop) => shop.shop_currency === filterCurrency,
      );
    }

    setShops(filtered);
    setCurrentPage(1); // Reset to first page on filter change
  }, [searchQuery, filterStatus, filterVerified, filterCurrency, allShops]);

  // Pagination
  const totalPages = Math.ceil(shops.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentShops = shops.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle user selection for creating shop
  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setSearchUserModalOpen(false);
    setCreateModalOpen(true);
  };

  // Handle shop creation
  const handleCreateShop = async (formData) => {
    if (!selectedUser) {
      toast.error("No user selected for shop creation");
      return;
    }

    try {
      const payload = { user_id: selectedUser.id, ...formData };
      const res = await fetch("/api/admin/shop/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        if (
          json?.error &&
          json.error.includes("duplicate key value violates unique")
        ) {
          toast.error("This user already has an active shop");
        } else {
          throw new Error(json.error || "Failed to create shop");
        }
        return;
      }

      toast.success("Shop created successfully!");
      setCreateModalOpen(false);
      setSelectedUser(null);
      fetchShops();
    } catch (err) {
      console.error("Create shop error:", err);
      toast.error(err.message || "Failed to create shop");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    );
  }

  return (
    <div class="relative">
      <div
        className="fixed inset-0 overflow-auto top-14"
        style={{
          left: !isSidebarCollapsed ? "16rem" : "5rem",
          top: "3.5rem",
        }}
      >
        <div className="p-6 space-y-6 pt-8 pl-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <Store className="h-8 w-8" />
                Shops Management
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Manage all shops and their settings
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={loading}
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
              <Button size="sm" onClick={() => setSearchUserModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Shop
              </Button>
            </div>
          </div>

          {/* Statistics */}
          <ShopStats stats={stats} />

          {/* Filters */}
          <ShopFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filterStatus={filterStatus}
            onStatusChange={setFilterStatus}
            filterVerified={filterVerified}
            onVerifiedChange={setFilterVerified}
            filterCurrency={filterCurrency}
            onCurrencyChange={setFilterCurrency}
          />

          {/* Shop Table */}
          <ShopTable
            shops={currentShops}
            onView={handleView}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onViewProducts={handleViewProducts}
          />

          {/* Pagination */}
          {shops.length > 0 && (
            <ShopPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={shops.length}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
            />
          )}

          {/* Modals */}
          <ShopViewModal
            open={viewModalOpen}
            onOpenChange={setViewModalOpen}
            shopId={selectedShop?.id}
            onViewProducts={handleViewProducts}
          />

          <ShopEditModal
            open={editModalOpen}
            onOpenChange={setEditModalOpen}
            shopId={selectedShop?.id}
            onSuccess={handleSuccess}
          />

          <ShopProductsModal
            open={productsModalOpen}
            onOpenChange={setProductsModalOpen}
            shop={selectedShop}
          />

          <ShopDeleteConfirmDialog
            open={deleteDialogOpen}
            onOpenChange={setDeleteDialogOpen}
            shop={selectedShop}
            onSuccess={handleSuccess}
          />

          {/* User Search Modal */}
          <SearchModal
            open={searchUserModalOpen}
            onClose={() => setSearchUserModalOpen(false)}
            onSelect={handleUserSelect}
            searchUrl="/api/admin/users/searchByParam"
            placeholder="Search users..."
            labelKey="username"
          />

          {/* Create Shop Modal */}
          <CreateShopModal
            open={createModalOpen}
            onClose={() => setCreateModalOpen(false)}
            selectedUser={selectedUser}
            onSubmit={handleCreateShop}
          />
        </div>
      </div>
    </div>
  );
}
