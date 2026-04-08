// components/shop/sections/ShopSectionsTable.jsx
import React, { useState, useCallback, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useBusinessMarketplaceStore } from '@/stores/listingProfileStore';
import { useListingsStore } from '@/stores/listingsStore';
import { useToast } from '@/hooks/use-toast';
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';
import {
  MoreHorizontal,
  Trash2,
  GripVertical,
  ChevronDown,
  ChevronRight,
  Package,
  Star,
  DollarSign,
  Clock,
  Eye,
  Edit,
  Plus,
  Minus,
} from 'lucide-react';

// Configuration constants
const LISTING_TYPE_CONFIG = {
  physical: {
    icon: Package,
    color: 'bg-blue-100 text-blue-800',
    label: 'Physical'
  },
  digital: {
    icon: Clock,
    color: 'bg-green-100 text-green-800',
    label: 'Digital'
  },
  service: {
    icon: Star,
    color: 'bg-purple-100 text-purple-800',
    label: 'Service'
  }
};

const DATE_FORMAT_OPTIONS = {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
};

// Memoized components for better performance
const SectionCard = React.memo(({ 
  section, 
  isExpanded, 
  onToggleExpansion, 
  onAddListing, 
  onDeleteSection, 
  onRemoveListing,
  currencyInfo,
  locale = 'en-US'
}) => {
  const formatPrice = useCallback((price) => {
    if (!price || isNaN(price)) return currencyInfo.formatAmount(0);
    return currencyInfo.formatAmount(price);
  }, [currencyInfo]);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString(locale, DATE_FORMAT_OPTIONS);
  }, [locale]);

  const getListingTypeIcon = useCallback((type) => {
    const config = LISTING_TYPE_CONFIG[type] || LISTING_TYPE_CONFIG.physical;
    const IconComponent = config.icon;
    return <IconComponent className="h-3 w-3" />;
  }, []);

  const getListingTypeBadge = useCallback((type) => {
    const config = LISTING_TYPE_CONFIG[type] || LISTING_TYPE_CONFIG.physical;
    return config.color;
  }, []);

  const getListingTypeLabel = useCallback((type) => {
    const config = LISTING_TYPE_CONFIG[type] || LISTING_TYPE_CONFIG.physical;
    return config.label;
  }, []);

  // Memoized statistics display
  const statisticsBadges = useMemo(() => [
    {
      key: 'total',
      icon: Package,
      value: section.listing_count || 0,
      tooltip: 'Total Products',
      variant: 'outline'
    },
    {
      key: 'active',
      icon: Eye,
      value: section.active_listing_count || 0,
      tooltip: 'Active Products',
      variant: 'default'
    },
    ...(section.featured_listing_count > 0 ? [{
      key: 'featured',
      icon: Star,
      value: section.featured_listing_count,
      tooltip: formatHeading('Featured Products'),
      variant: 'secondary'
    }] : []),
    ...(section.total_value > 0 ? [{
      key: 'value',
      icon: DollarSign,
      value: formatPrice(section.total_value),
      tooltip: 'Total Section Value',
      variant: 'outline'
    }] : [])
  ], [section, formatPrice]);

  // Memoized section stats
  const sectionStatsData = useMemo(() => {
    if (!section.section_stats) return [];
    
    const stats = [];
    
    if (section.section_stats.avg_price > 0) {
      stats.push({
        label: 'Avg Price',
        value: formatPrice(section.section_stats.avg_price)
      });
    }
    
    if (section.section_stats.total_stock > 0) {
      stats.push({
        label: 'Total Stock',
        value: section.section_stats.total_stock.toLocaleString(locale)
      });
    }
    
    if (section.section_stats.listing_types?.length > 0) {
      stats.push({
        label: 'Types',
        value: section.section_stats.listing_types,
        isArray: true
      });
    }
    
    if (section.section_stats.last_updated) {
      stats.push({
        label: 'Last Updated',
        value: formatDate(section.section_stats.last_updated)
      });
    }
    
    return stats;
  }, [section.section_stats, formatPrice, formatDate, locale]);

  return (
    <Card className="overflow-hidden">
      <Collapsible>
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
              
              <CollapsibleTrigger
                onClick={() => onToggleExpansion(section.id)}
                className="flex items-center space-x-2 hover:bg-accent rounded p-1"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </CollapsibleTrigger>

              <div>
                <h3 className="font-semibold text-lg">{section.section_name}</h3>
                <p className="text-sm text-muted-foreground">
                  {section.description || 'No description'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              {/* Statistics Badges */}
              <div className="flex space-x-2">
                {statisticsBadges.map(({ key, icon: IconComponent, value, tooltip, variant }) => (
                  <Tooltip key={key}>
                    <TooltipTrigger>
                      <Badge variant={variant} className="flex items-center gap-1">
                        <IconComponent className="h-3 w-3" />
                        {value}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent>{tooltip}</TooltipContent>
                  </Tooltip>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onAddListing(section)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Product
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => onDeleteSection(section)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete Section
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* Section Stats Summary */}
          {sectionStatsData.length > 0 && (
            <div className="mt-3 pt-3 border-t">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                {sectionStatsData.map(({ label, value, isArray }) => (
                  <div key={label}>
                    <span className="text-muted-foreground">{label}:</span>
                    {isArray ? (
                      <div className="ml-1 flex gap-1 flex-wrap">
                        {value.map((type) => (
                          <Badge 
                            key={type} 
                            variant="outline" 
                            className={`text-xs ${getListingTypeBadge(type)}`}
                          >
                            {getListingTypeLabel(type)}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="ml-1 font-medium">{value}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <CollapsibleContent>
          <div className="p-4 bg-muted/20">
            {/* Active Listings */}
            {section.active_listings && section.active_listings.length > 0 && (
              <div className="mb-6">
                <h4 className="font-medium text-green-700 mb-3 flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  Active Products ({section.active_listings.length})
                </h4>
                <div className="grid gap-3">
                  {section.active_listings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      sectionId={section.id}
                      sectionName={section.section_name}
                      isActive={true}
                      onRemove={onRemoveListing}
                      formatPrice={formatPrice}
                      getListingTypeIcon={getListingTypeIcon}
                      getListingTypeBadge={getListingTypeBadge}
                      getListingTypeLabel={getListingTypeLabel}
                      locale={locale}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Draft Listings */}
            {section.draft_listings && section.draft_listings.length > 0 && (
              <div>
                <h4 className="font-medium text-orange-700 mb-3 flex items-center gap-2">
                  <Edit className="h-4 w-4" />
                  Draft Products ({section.draft_listings.length})
                </h4>
                <div className="grid gap-3">
                  {section.draft_listings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      sectionId={section.id}
                      sectionName={section.section_name}
                      isActive={false}
                      onRemove={onRemoveListing}
                      formatPrice={formatPrice}
                      formatDate={formatDate}
                      getListingTypeIcon={getListingTypeIcon}
                      getListingTypeBadge={getListingTypeBadge}
                      getListingTypeLabel={getListingTypeLabel}
                      locale={locale}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* No Listings Message */}
            {(!section.active_listings || section.active_listings.length === 0) &&
             (!section.draft_listings || section.draft_listings.length === 0) && (
              <div className="text-center py-8 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No products in this section yet</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                  onClick={() => onAddListing(section)}
                >
                  Add First Product
                </Button>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
});

const ListingCard = React.memo(({
  listing,
  sectionId,
  sectionName,
  isActive,
  onRemove,
  formatPrice,
  formatDate,
  getListingTypeIcon,
  getListingTypeBadge,
  getListingTypeLabel,
  locale
}) => {
  const cardClass = isActive 
    ? "bg-white p-3 rounded-lg border shadow-sm" 
    : "bg-orange-50 p-3 rounded-lg border border-orange-200";

  // Memoized listing details
  const listingDetails = useMemo(() => {
    const details = [formatPrice(listing.price)];
    
    if (listing.sku) {
      details.push(`SKU: ${listing.sku}`);
    }
    
    if (listing.stock !== null && listing.stock !== undefined) {
      details.push(`Stock: ${listing.stock.toLocaleString(locale)}`);
    }
    
    if (!isActive && formatDate && listing.created_at) {
      details.push(`Created: ${formatDate(listing.created_at)}`);
    }
    
    return details;
  }, [listing, formatPrice, formatDate, isActive, locale]);

  return (
    <div className={cardClass}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`p-1 rounded ${getListingTypeBadge(listing.listing_type)}`}>
            {getListingTypeIcon(listing.listing_type)}
          </div>
          <div>
            <h5 className="font-medium">{listing.title}</h5>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {listingDetails.map((detail, index) => (
                <React.Fragment key={index}>
                  <span>{detail}</span>
                  {index < listingDetails.length - 1 && <span>•</span>}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {listing.is_featured && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Star className="h-3 w-3" />
              Featured
            </Badge>
          )}
          {!isActive && <Badge variant="secondary">Draft</Badge>}
          <Badge 
            variant="outline" 
            className={getListingTypeBadge(listing.listing_type)}
          >
            {getListingTypeLabel(listing.listing_type)}
          </Badge>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onRemove({
              listingId: listing.id,
              sectionId,
              listingTitle: listing.title,
              sectionName
            })}
            aria-label={`Remove ${listing.title} from ${sectionName}`}
          >
            <Minus className="h-3 w-3" />
          </Button>
        </div>
      </div>
    </div>
  );
});

const ShopSectionsTable = ({ 
  sections = [], 
  shopId, 
  isLoading = false, 
  onRefreshSections,
  currencyInfo,
  shopUtils,
  locale = 'en-US'
}) => {
  const { toast } = useToast();
  const {
    deleteShopSection,
    addListingToSection,
    removeListingFromSection,
    isLoading: storeLoading,
  } = useBusinessMarketplaceStore();

  // Get listings for adding to sections
  const { listings, fetchShopListings } = useListingsStore();

  const [deletingSection, setDeletingSection] = useState(null);
  const [expandedSections, setExpandedSections] = useState(new Set());
  const [addingToSection, setAddingToSection] = useState(null);
  const [removingFromSection, setRemovingFromSection] = useState(null);
  const [selectedListing, setSelectedListing] = useState('');
  const [availableListings, setAvailableListings] = useState([]);

  // Memoized callbacks to prevent unnecessary re-renders
  const toggleSectionExpansion = useCallback((sectionId) => {
    setExpandedSections(prev => {
      const newExpanded = new Set(prev);
      if (newExpanded.has(sectionId)) {
        newExpanded.delete(sectionId);
      } else {
        newExpanded.add(sectionId);
      }
      return newExpanded;
    });
  }, []);

  const handleDeleteSection = useCallback(async () => {
    if (!deletingSection) return;

    try {
      const result = await deleteShopSection(deletingSection.id);

      if (result.success) {
        toast({
          title: "Success",
          description: "Section deleted successfully",
        });
        setDeletingSection(null);
        
        if (onRefreshSections) {
          onRefreshSections();
        }
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to delete section",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    }
  }, [deletingSection, deleteShopSection, toast, onRefreshSections]);

  const handleAddListingToSection = useCallback(async () => {
    if (!selectedListing || !addingToSection) {
      toast({
        title: "Error",
        description: "Please select a listing to add",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await addListingToSection(selectedListing, addingToSection.id);

      if (result.success) {
        toast({
          title: "Success",
          description: "Listing added to section successfully",
        });
        setAddingToSection(null);
        setSelectedListing('');
        
        if (onRefreshSections) {
          onRefreshSections();
        }
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to add listing to section",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    }
  }, [selectedListing, addingToSection, addListingToSection, toast, onRefreshSections]);

  const handleRemoveListingFromSection = useCallback(async () => {
    if (!removingFromSection) return;

    try {
      const result = await removeListingFromSection(
        removingFromSection.listingId,
        removingFromSection.sectionId
      );

      if (result.success) {
        toast({
          title: "Success",
          description: "Listing removed from section successfully",
        });
        setRemovingFromSection(null);
        
        if (onRefreshSections) {
          onRefreshSections();
        }
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to remove listing from section",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    }
  }, [removingFromSection, removeListingFromSection, toast, onRefreshSections]);

  const loadAvailableListings = useCallback(async (sectionId) => {
    try {
      const result = await fetchShopListings(shopId, {
        limit: 100,
        offset: 0,
        isActive: true,
      });

      if (result.success) {
        const currentSection = sections.find(s => s.id === sectionId);
        const currentListingIds = currentSection?.active_listings?.map(l => l.id) || [];
        const currentDraftIds = currentSection?.draft_listings?.map(l => l.id) || [];
        const allCurrentIds = [...currentListingIds, ...currentDraftIds];

        const available = listings.filter(listing => 
          !allCurrentIds.includes(listing.id)
        );
        
        setAvailableListings(available);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load available listings",
        variant: "destructive",
      });
    }
  }, [shopId, sections, listings, fetchShopListings, toast]);

  const handleAddListing = useCallback((section) => {
    setAddingToSection(section);
    loadAvailableListings(section.id);
  }, [loadAvailableListings]);

  const handleDeleteSectionClick = useCallback((section) => {
    setDeletingSection(section);
  }, []);

  const handleRemoveListing = useCallback((removeData) => {
    setRemovingFromSection(removeData);
  }, []);

  // Memoized sections rendering to prevent unnecessary re-renders
  const sectionsContent = useMemo(() => {
    if (sections.length === 0) {
      return (
        <div className="text-center py-8">
          <div className="text-muted-foreground mb-2">No sections created yet</div>
          <p className="text-sm text-muted-foreground">
            Create sections to organize your products better
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {sections.map((section) => (
          <SectionCard
            key={section.id}
            section={section}
            isExpanded={expandedSections.has(section.id)}
            onToggleExpansion={toggleSectionExpansion}
            onAddListing={handleAddListing}
            onDeleteSection={handleDeleteSectionClick}
            onRemoveListing={handleRemoveListing}
            currencyInfo={currencyInfo}
            locale={locale}
          />
        ))}
      </div>
    );
  }, [
    sections, 
    expandedSections, 
    toggleSectionExpansion, 
    handleAddListing, 
    handleDeleteSectionClick, 
    handleRemoveListing,
    currencyInfo,
    locale
  ]);

  // Loading skeleton
  const loadingSkeleton = useMemo(() => (
    <Card>
      <CardHeader>
        <div className="h-6 bg-gray-200 rounded w-1/4 animate-pulse"></div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
          ))}
        </div>
      </CardContent>
    </Card>
  ), []);

  if (isLoading) {
    return loadingSkeleton;
  }

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle>Shop Sections & Products</CardTitle>
        </CardHeader>
        <CardContent>
          {sectionsContent}
        </CardContent>
      </Card>

      {/* Add Listing to Section Dialog */}
      <Dialog open={!!addingToSection} onOpenChange={() => setAddingToSection(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Product to "{addingToSection?.section_name}"</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Select Product</label>
              <Select value={selectedListing} onValueChange={setSelectedListing}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a product to add" />
                </SelectTrigger>
                <SelectContent>
                  {availableListings.map((listing) => (
                    <SelectItem key={listing.id} value={listing.id}>
                      <div className="flex items-center space-x-2">
                        <span>{listing.title}</span>
                        <Badge variant="outline" className="text-xs">
                          {currencyInfo ? currencyInfo.formatAmount(listing.price) : listing.price}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {availableListings.length === 0 && (
                <p className="text-sm text-muted-foreground mt-2">
                  No available products. All products are already in this section.
                </p>
              )}
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setAddingToSection(null);
                  setSelectedListing('');
                }}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleAddListingToSection} 
                disabled={!selectedListing || storeLoading}
              >
                Add to Section
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove Listing Confirmation Dialog */}
      <AlertDialog open={!!removingFromSection} onOpenChange={() => setRemovingFromSection(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Product from Section</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{removingFromSection?.listingTitle}" from 
              "{removingFromSection?.sectionName}"? The product will not be deleted, 
              just removed from this section.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveListingFromSection}
              className="bg-red-600 hover:bg-red-700"
            >
              Remove from Section
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Section Confirmation Dialog */}
      <AlertDialog open={!!deletingSection} onOpenChange={() => setDeletingSection(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Section</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingSection?.section_name}"? 
              This action cannot be undone. Products in this section will not be deleted 
              but will be removed from this section.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSection}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Section
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
};

// Add display names for better debugging
SectionCard.displayName = 'SectionCard';
ListingCard.displayName = 'ListingCard';

export default React.memo(ShopSectionsTable);
