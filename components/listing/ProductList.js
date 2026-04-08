"use client";

import { useState, useCallback, memo, useEffect } from "react";
import PropTypes from "prop-types";
import {
  PenLine,
  Trash2,
  Eye,
  MoreVertical,
  Globe,
  Home,
  RotateCcw,
  AlertTriangle,
  Package,
  Tag,
  Percent,
  Link2,
  Edit3,
  ChevronRight,
  CheckCircle2,
  PauseCircle,
  Archive,
  FileEdit,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import {
  getListingStatusInfo,
  LISTING_TYPES,
  LISTING_STATUS,
  SERVICE_TYPE,
  getServiceTypeInfo,
} from "@/lib/utils/listing-utils";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import CreateOfferForm from "@/components/offers/DiscountForm";
import DiscountLinkModal from "@/components/offers/DiscountLinkModal";
import useDiscountStore from "@/stores/orders/discountStore";
import { getCurrencySymbol } from "@/lib/utils/price-utils";

// Memoize the row component to prevent unnecessary re-renders
const ProductRow = memo(
  ({
    listing,
    handleViewDetails,
    onEdit,
    onDelete,
    onStatusChange,
    formatPrice,
    getTypeInfo,
    statusInfo,
    onManageReturns,
    onManageDelivery,
    onCreateOffer,
    onLinkDiscount,
    listingReturnPolicies = [],
    listingDeliveryProfiles = [],
    listingDiscount = null,
    currencyInfo = {},
  }) => {
    const typeInfo = getTypeInfo(listing.listing_type);
    const isService = listing.listing_type === LISTING_TYPES.SERVICE;
    const serviceTypeInfo = isService
      ? getServiceTypeInfo(
          listing.is_online ? SERVICE_TYPE.ONLINE : SERVICE_TYPE.HOME,
        )
      : null;

    // Check return policy assignment status
    const hasReturnPolicy = listingReturnPolicies.length > 0;
    const needsReturnPolicy = !hasReturnPolicy;

    // Check delivery profile assignment status
    const hasDeliveryProfile = listingDeliveryProfiles.length > 0;
    const needsDeliveryProfile = !hasDeliveryProfile;

    // Format discount display
    const { formatDiscountDisplay } = useDiscountStore();
    const currencySymbol = getCurrencySymbol(currencyInfo.code) || '₹';
    const discountDisplay = listingDiscount
      ? formatDiscountDisplay(listingDiscount, listing.price, currencySymbol)
      : null;

    // Return policy status indicator for product column
    const getReturnPolicyIndicator = () => {
      if (hasReturnPolicy) return null;

      return (
        <div className="flex items-center gap-1 mt-1">
          <div className="flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-1 py-0.5 rounded">
            <AlertTriangle className="h-3 w-3" />
            <span>No return policy</span>
          </div>
        </div>
      );
    };

    const handleEditClick = useCallback(() => {
      onEdit(listing);
    }, [listing, onEdit]);

    const handleDeleteClick = useCallback(() => {
      if (
        window.confirm(`Are you sure you want to delete "${listing.title}"?`)
      ) {
        onDelete(listing.id);
      }
    }, [listing.id, listing.title, onDelete]);

    const handleManageReturnsClick = useCallback(() => {
      onManageReturns(listing);
    }, [onManageReturns, listing]);

    const handleManageDeliveryClick = useCallback(() => {
      if (onManageDelivery) onManageDelivery(listing);
    }, [onManageDelivery, listing]);

    const handleCreateOfferClick = useCallback(() => {
      onCreateOffer(listing);
    }, [onCreateOffer, listing]);

    const handleLinkDiscountClick = useCallback(() => {
      onLinkDiscount(listing);
    }, [onLinkDiscount, listing]);

    // Status transition options — exclude the current status
    const STATUS_ACTIONS = [
      {
        value: LISTING_STATUS.ACTIVE,
        label: "Publish",
        icon: <CheckCircle2 className="h-4 w-4 text-green-600" />,
        className: "text-green-700 focus:text-green-700",
      },
      {
        value: LISTING_STATUS.DRAFT,
        label: "Set to Draft",
        icon: <FileEdit className="h-4 w-4 text-slate-500" />,
        className: "",
      },
      {
        value: LISTING_STATUS.PAUSED,
        label: "Pause",
        icon: <PauseCircle className="h-4 w-4 text-yellow-600" />,
        className: "text-yellow-700 focus:text-yellow-700",
      },
      {
        value: LISTING_STATUS.SOLD_OUT,
        label: "Mark Sold Out",
        icon: <ShoppingBag className="h-4 w-4 text-orange-600" />,
        className: "text-orange-700 focus:text-orange-700",
      },
      {
        value: LISTING_STATUS.ARCHIVED,
        label: "Archive",
        icon: <Archive className="h-4 w-4 text-red-500" />,
        className: "text-red-600 focus:text-red-600",
      },
    ].filter((s) => s.value !== listing.listing_status);

    return (
      <tr
        key={listing.id}
        className={`transition-colors ${
          needsReturnPolicy
            ? "bg-orange-50/20 hover:bg-orange-50/30"
            : "hover:bg-muted/20"
        }`}
      >
        {/* Product Name Column - WITH return policy indicator */}
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center">
            <div className="flex-shrink-0 h-10 w-10 relative">
              {listing.primary_image_url ? (
                <Image
                  src={listing.primary_image_url}
                  alt={listing.title}
                  fill
                  className="rounded-md object-cover"
                  sizes="40px"
                />
              ) : (
                <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center">
                  <Package className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              {/* Return Policy Status Indicator on Image */}
              {needsReturnPolicy && (
                <div className="absolute -top-1 -right-1 h-3 w-3 bg-orange-500 rounded-full border border-white flex items-center justify-center">
                  <AlertTriangle className="h-2 w-2 text-white" />
                </div>
              )}
            </div>
            <div className="ml-4 min-w-0 flex-1">
              <div
                className="text-sm font-medium text-foreground hover:text-primary cursor-pointer"
                title={listing.title}
                onClick={() => handleViewDetails(listing.id)}
              >
                {listing.title.length > 28
                  ? `${listing.title.slice(0, 25)}...`
                  : listing.title}
              </div>
              <div className="text-sm text-muted-foreground capitalize">
                {listing.listing_type.replace("_", " ")}
              </div>
              {/* Discount Badge */}
              {listingDiscount && (
                <div className="flex items-center gap-1 mt-1">
                  <Badge
                    variant="secondary"
                    className="text-xs bg-green-100 text-green-700 border-green-300"
                  >
                    <Percent className="h-3 w-3 mr-1" />
                    {discountDisplay?.display}
                  </Badge>
                </div>
              )}
              {/* Return Policy Status Indicator */}
              {getReturnPolicyIndicator()}
            </div>
          </div>
        </td>

        {/* Type Column */}
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex flex-col gap-1">
            <span
              className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${typeInfo.bgColor} ${typeInfo.textColor}`}
            >
              {typeInfo.label}
            </span>
            {isService && serviceTypeInfo && (
              <span
                className={`px-2 inline-flex items-center gap-1 text-xs leading-5 font-semibold rounded-full bg-${serviceTypeInfo.color}-100 text-${serviceTypeInfo.color}-800`}
              >
                {serviceTypeInfo.icon === "Globe" ? (
                  <Globe className="h-3 w-3" />
                ) : (
                  <Home className="h-3 w-3" />
                )}
                {serviceTypeInfo.label}
              </span>
            )}
          </div>
        </td>

        {/* Price Column */}
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex flex-col">
            {listingDiscount ? (
              <>
                <div className="text-sm line-through text-muted-foreground">
                  {formatPrice(listing.price)}
                </div>
                <div className="text-sm font-semibold text-green-600">
                  {formatPrice(listing.price - (discountDisplay?.amount || 0))}
                </div>
              </>
            ) : (
              <div className="text-sm text-foreground">
                {formatPrice(listing.price)}
              </div>
            )}
          </div>
        </td>

        {/* Quantity Column */}
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="text-sm text-foreground">{listing.quantity}</div>
        </td>

        {/* Status Column */}
        <td className="px-6 py-4 whitespace-nowrap">
          <span
            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusInfo.bgColor} ${statusInfo.textColor}`}
          >
            {statusInfo.label}
          </span>
        </td>

        {/* Actions Column - WITH return policy management AND offer creation */}
        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className={`relative ${
                  needsReturnPolicy ? "bg-orange-100 hover:bg-orange-200" : ""
                }`}
              >
                <MoreVertical
                  className={`h-4 w-4 ${
                    needsReturnPolicy ? "text-orange-700" : ""
                  }`}
                />
                {needsReturnPolicy && (
                  <div className="absolute -top-1 -right-1 h-2 w-2 bg-orange-500 rounded-full animate-pulse"></div>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {/* View and Edit Actions */}
              <DropdownMenuItem
                onClick={() => handleViewDetails(listing.id)}
                className="flex items-center gap-2"
              >
                <Eye className="h-4 w-4" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleEditClick}
                className="flex items-center gap-2"
              >
                <PenLine className="h-4 w-4" />
                Edit
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Create Offer Action */}
              <DropdownMenuItem
                onClick={handleCreateOfferClick}
                className="flex items-center gap-2 text-green-600 focus:text-green-600"
              >
                <Tag className="h-4 w-4" />
                Create Offer
              </DropdownMenuItem>

              {/* Link Discount Action */}
              <DropdownMenuItem
                onClick={handleLinkDiscountClick}
                className="flex items-center gap-2 text-blue-600 focus:text-blue-600"
              >
                {listingDiscount ? (
                  <>
                    <Edit3 className="h-4 w-4" />
                    Update Discount
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4" />
                    Link Discount
                  </>
                )}
              </DropdownMenuItem>

              {/* Delivery Profiles Management Action */}
              <DropdownMenuItem
                onClick={handleManageDeliveryClick}
                className="flex items-center gap-2"
              >
                <Package
                  className={`h-4 w-4 ${
                    hasDeliveryProfile ? "text-green-600" : "text-blue-600"
                  }`}
                />
                <span className="flex-1">Delivery Profiles</span>
                {!hasDeliveryProfile && (
                  <AlertTriangle className="h-3 w-3 text-orange-500" />
                )}
              </DropdownMenuItem>

              {/* Return Policy Management Action */}
              <DropdownMenuItem
                onClick={handleManageReturnsClick}
                className="flex items-center gap-2"
              >
                <RotateCcw
                  className={`h-4 w-4 ${
                    hasReturnPolicy ? "text-green-600" : "text-red-500"
                  }`}
                />
                <span className="flex-1">Return Policies</span>
                {!hasReturnPolicy && (
                  <AlertTriangle className="h-3 w-3 text-orange-500" />
                )}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Status Change Submenu */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="flex-1">Change Status</span>
                  <ChevronRight className="h-3.5 w-3.5 ml-auto opacity-50" />
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuLabel className="text-xs text-muted-foreground px-2 py-1">
                    Current:{" "}
                    <span className="font-semibold capitalize">
                      {listing.listing_status?.replace("_", " ")}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {STATUS_ACTIONS.map((action) => (
                    <DropdownMenuItem
                      key={action.value}
                      onClick={() => onStatusChange(listing.id, action.value)}
                      className={`flex items-center gap-2 ${action.className}`}
                    >
                      {action.icon}
                      {action.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator />

              {/* Delete Action */}
              <DropdownMenuItem
                onClick={handleDeleteClick}
                className="flex items-center gap-2 text-destructive focus:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </td>
      </tr>
    );
  },
);
ProductRow.displayName = "ProductRow";

// Loading skeleton component
const SkeletonRow = memo(() => (
  <tr>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="flex items-center">
        <div className="flex-shrink-0 h-10 w-10 bg-gray-200 rounded-md animate-pulse"></div>
        <div className="ml-4 space-y-2">
          <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
          <div className="h-3 bg-gray-200 rounded animate-pulse w-20"></div>
        </div>
      </div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="h-6 bg-gray-200 rounded animate-pulse w-16"></div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="h-4 bg-gray-200 rounded animate-pulse w-20"></div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="h-4 bg-gray-200 rounded animate-pulse w-12"></div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap">
      <div className="h-6 bg-gray-200 rounded animate-pulse w-16"></div>
    </td>
    <td className="px-6 py-4 whitespace-nowrap text-right">
      <div className="h-8 w-8 bg-gray-200 rounded animate-pulse ml-auto"></div>
    </td>
  </tr>
));
SkeletonRow.displayName = "SkeletonRow";

// Empty state component
const EmptyState = memo(({ isFiltered, showContent }) => {
  if (!showContent) {
    return (
      <div className="text-center py-16">
        <div className="mx-auto h-16 w-16 text-muted-foreground mb-4">
          <Package className="h-16 w-16" />
        </div>
        <div className="h-6 bg-gray-200 rounded animate-pulse w-48 mx-auto mb-2"></div>
        <div className="h-4 bg-gray-200 rounded animate-pulse w-64 mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="text-center py-16">
      <div className="mx-auto h-16 w-16 text-muted-foreground mb-4">
        <Package className="h-16 w-16" />
      </div>
      <h3 className="text-lg font-medium text-foreground mb-2">
        {isFiltered ? "No products match your filters" : "No products found"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-sm mx-auto">
        {isFiltered
          ? "Try adjusting your search criteria or clearing filters to see more products."
          : "Get started by creating your first product listing. Add products to showcase your business."}
      </p>
    </div>
  );
});
EmptyState.displayName = "EmptyState";

// Create Offer Modal Component
const CreateOfferModal = memo(
  ({ isOpen, onClose, listing, vendorId, shopId }) => {
    const handleSuccess = useCallback(() => {
      toast.success("Offer created successfully!");
      onClose();
    }, [onClose]);

    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Offer for {listing?.title}</DialogTitle>
            <DialogDescription>
              Create a special offer or discount for this product. Customers
              will see this offer when viewing the product.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <CreateOfferForm
              vendorId={vendorId}
              shopId={shopId}
              onSuccess={handleSuccess}
            />
          </div>
        </DialogContent>
      </Dialog>
    );
  },
);
CreateOfferModal.displayName = "CreateOfferModal";

// Main ProductList component
export const ProductList = ({
  listings = [],
  isLoading = false,
  onEdit = () => {},
  onDelete = () => {},
  formatPrice = (price) => `$${price.toFixed(2)}`,
  getTypeInfo = (type) => ({
    label: type.charAt(0).toUpperCase() + type.slice(1),
    bgColor: "bg-primary/10",
    textColor: "text-primary",
  }),
  onStatusChange = () => {},
  onManageReturns = () => {},
  onManageDelivery = () => {},
  currencyInfo = {},
  isFiltered = false,
  listingReturnPolicies = {}, // { listingId: [...policies] }
  listingDeliveryProfiles = {},
  listingDiscounts = {}, // { listingId: discountObject }
  vendorId,
  shopId,
}) => {
  const router = useRouter();
  const [selectedListing, setSelectedListing] = useState(null);
  const [isCreateOfferModalOpen, setIsCreateOfferModalOpen] = useState(false);
  const [isLinkDiscountModalOpen, setIsLinkDiscountModalOpen] = useState(false);
  const [showContent, setShowContent] = useState(false);

  const { getListingDiscounts } = useDiscountStore();

  // Add delay before showing content
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowContent(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const handleViewDetails = useCallback(
    (listingId) => {
      router.push(`/vendor/products/${listingId}`);
    },
    [router],
  );

  const handleCreateOffer = useCallback((listing) => {
    setSelectedListing(listing);
    setIsCreateOfferModalOpen(true);
  }, []);

  const handleCloseCreateOfferModal = useCallback(() => {
    setIsCreateOfferModalOpen(false);
    setSelectedListing(null);
  }, []);

  const handleLinkDiscount = useCallback((listing) => {
    setSelectedListing(listing);
    setIsLinkDiscountModalOpen(true);
  }, []);

  const handleCloseLinkDiscountModal = useCallback(() => {
    setIsLinkDiscountModalOpen(false);
    setSelectedListing(null);
  }, []);

  const handleDiscountLinked = useCallback(() => {
    // Refresh discount data for the listing
    if (selectedListing?.id) {
      getListingDiscounts(selectedListing.id, true);
    }
    handleCloseLinkDiscountModal();
  }, [selectedListing, getListingDiscounts, handleCloseLinkDiscountModal]);

  // Calculate summary stats for header
  const summaryStats = {
    total: listings.length,
    withoutReturn: listings.filter((l) => {
      const policies = listingReturnPolicies[l.id] || [];
      return !policies.length;
    }).length,
  };

  // Show loading skeleton
  if (isLoading && listings.length === 0) {
    return (
      <div className="bg-card shadow overflow-hidden sm:rounded-lg border">
        <div className="px-6 py-4 border-b border-border bg-muted/50">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="h-5 bg-gray-200 rounded animate-pulse w-32"></div>
              <div className="h-4 bg-gray-200 rounded animate-pulse w-48"></div>
            </div>
            <Spinner size="sm" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {Array.from({ length: 5 }).map((_, index) => (
                <SkeletonRow key={index} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Show empty state with delayed content
  if (!isLoading && listings.length === 0) {
    return (
      <div className="bg-card shadow overflow-hidden sm:rounded-lg border">
        <EmptyState isFiltered={isFiltered} showContent={showContent} />
      </div>
    );
  }

  return (
    <>
      <div className="bg-card shadow overflow-hidden sm:rounded-lg border">
        {/* Enhanced Table Header with Summary */}
        <div className="px-6 py-4 border-b border-border bg-muted/50">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                {showContent ? (
                  <>
                    Products ({summaryStats.total})
                    {summaryStats.withoutReturn > 0 && (
                      <AlertTriangle className="h-5 w-5 text-orange-500" />
                    )}
                  </>
                ) : (
                  <div className="h-6 bg-gray-200 rounded animate-pulse w-32"></div>
                )}
              </h3>
              {showContent ? (
                <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                  <span>Manage your product listings and return policies</span>
                  {summaryStats.withoutReturn > 0 && (
                    <span className="text-orange-600 font-medium">
                      {summaryStats.withoutReturn} missing return policies
                    </span>
                  )}
                </div>
              ) : (
                <div className="h-4 bg-gray-200 rounded animate-pulse w-48 mt-1"></div>
              )}
            </div>
            {isLoading && listings.length > 0 && <Spinner size="sm" />}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Price ({currencyInfo.code || "USD"})
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Stock
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-card divide-y divide-border">
              {listings.map((listing) => {
                const policies = listingReturnPolicies[listing.id] || [];
                const discount = listingDiscounts[listing.id] || null;
                return (
                  <ProductRow
                    key={listing.id}
                    listing={listing}
                    handleViewDetails={handleViewDetails}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onStatusChange={onStatusChange}
                    formatPrice={formatPrice}
                    getTypeInfo={getTypeInfo}
                    statusInfo={getListingStatusInfo(listing.listing_status)}
                    onManageReturns={onManageReturns}
                    onManageDelivery={onManageDelivery}
                    onCreateOffer={handleCreateOffer}
                    onLinkDiscount={handleLinkDiscount}
                    listingReturnPolicies={policies}
                    listingDeliveryProfiles={
                      listingDeliveryProfiles[listing.id] || []
                    }
                    listingDiscount={discount}
                    currencyInfo={currencyInfo}
                  />
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Enhanced Table Footer */}
        <div className="px-6 py-3 bg-muted/30 border-t border-border">
          <div className="flex items-center justify-between text-sm">
            {showContent ? (
              <>
                <span className="text-muted-foreground">
                  Total: {summaryStats.total} product
                  {summaryStats.total !== 1 ? "s" : ""}
                </span>
                {summaryStats.withoutReturn > 0 && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    <span>
                      Orange highlights indicate listings missing return
                      policies
                    </span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-32"></div>
                <div className="h-4 bg-gray-200 rounded animate-pulse w-48"></div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Create Offer Modal */}
      <CreateOfferModal
        isOpen={isCreateOfferModalOpen}
        onClose={handleCloseCreateOfferModal}
        listing={selectedListing}
        vendorId={vendorId}
        shopId={shopId}
      />

      {/* Link Discount Modal */}
      <DiscountLinkModal
        isOpen={isLinkDiscountModalOpen}
        onClose={handleCloseLinkDiscountModal}
        listing={selectedListing}
        shopId={shopId}
        onSuccess={handleDiscountLinked}
        currentLinkedDiscountId={
          selectedListing ? listingDiscounts[selectedListing.id]?.id : null
        }
      />
    </>
  );
};

// PropTypes definition
ProductList.propTypes = {
  listings: PropTypes.array,
  isLoading: PropTypes.bool,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  formatPrice: PropTypes.func,
  getTypeInfo: PropTypes.func,
  onManageReturns: PropTypes.func,
  currencyInfo: PropTypes.object,
  isFiltered: PropTypes.bool,
  listingReturnPolicies: PropTypes.object,
  listingDeliveryProfiles: PropTypes.object,
  onManageDelivery: PropTypes.func,
  listingDiscounts: PropTypes.object,
  vendorId: PropTypes.string,
  shopId: PropTypes.string,
};

export default ProductList;
