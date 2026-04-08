/**
 * Shop Sections Section Component
 * Manages shop sections for organizing products
 */

"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  FolderOpen,
  Plus,
  Edit,
  Trash2,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Package,
} from "lucide-react";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import {
  validateShopSection,
  formatShopSection,
  generateSectionSlug,
  sortShopSections,
  getErrorMessage,
} from "@/lib/utils/businessMarketplaceUtils";
import ShopSectionForm from "./ShopSectionForm";
import {
  formatProductTitle,
  formatButtonText,
  formatLabel,
  formatHeading,
  formatDescription,
  formatStatus,
  formatError,
  formatSuccess,
} from "@/lib/utils/case-converter";

const getDefaultSectionData = (sectionsLength = 0) => ({
  section_name: "",
  description: "",
  display_order: sectionsLength,
  is_active: true,
  section_metadata: {},
});

export default function ShopSectionsSection({ shopId }) {
  const [dialogStates, setDialogStates] = useState({
    create: false,
    edit: false,
  });
  const [editingSection, setEditingSection] = useState(null);
  const [formData, setFormData] = useState(getDefaultSectionData());
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    shopSections,
    createShopSection,
    updateShopSection,
    deleteShopSection,
    isLoading,
    error,
  } = useBusinessMarketplaceStore();

  const sortedSections = sortShopSections(shopSections);

  // Dialog management
  const openDialog = useCallback(
    (type, section = null) => {
      if (type === "edit" && section) {
        setEditingSection(section);
        setFormData({
          section_name: section.section_name,
          description: section.description || "",
          display_order: section.display_order,
          is_active: section.is_active !== undefined ? section.is_active : true,
          section_metadata: section.section_metadata || {},
        });
      } else {
        resetForm();
      }
      setDialogStates((prev) => ({ ...prev, [type]: true }));
    },
    [sortedSections.length]
  );

  const closeDialog = useCallback((type) => {
    setDialogStates((prev) => ({ ...prev, [type]: false }));
    if (type === "edit") {
      setEditingSection(null);
    }
    setFormErrors({});
  }, []);

  const resetForm = useCallback(() => {
    setFormData(getDefaultSectionData(sortedSections.length));
    setFormErrors({});
    setEditingSection(null);
  }, [sortedSections.length]);

  // Form handling
  const handleInputChange = useCallback(
    (field, value) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      if (formErrors[field]) {
        setFormErrors((prev) => ({ ...prev, [field]: "" }));
      }
    },
    [formErrors]
  );

  const processValidationErrors = useCallback((errors) => {
    return errors.reduce((acc, error) => {
      const field = error.includes("name")
        ? "section_name"
        : error.includes("description")
        ? "description"
        : error.includes("order")
        ? "display_order"
        : "general";
      acc[field] = error;
      return acc;
    }, {});
  }, []);

  const handleSubmit = useCallback(async () => {
    const validation = validateShopSection(formData);
    if (!validation.isValid) {
      setFormErrors(processValidationErrors(validation.errors));
      return;
    }

    setIsSubmitting(true);
    try {
      const sectionData = {
        ...formData,
        slug: generateSectionSlug(formData.section_name),
      };

      const result = editingSection
        ? await updateShopSection(editingSection.id, sectionData)
        : await createShopSection(shopId, sectionData);

      if (result.success) {
        closeDialog(editingSection ? "edit" : "create");
        resetForm();
      } else {
        setFormErrors({ general: result.error || "An error occurred" });
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [
    formData,
    editingSection,
    shopId,
    updateShopSection,
    createShopSection,
    closeDialog,
    resetForm,
    processValidationErrors,
  ]);

  const handleDelete = useCallback(
    async (sectionId) => {
      const result = await deleteShopSection(sectionId);
      if (!result.success) {
        console.error("Failed to delete section:", result.error);
      }
    },
    [deleteShopSection]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading shop sections...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Shop Sections</h2>
          <p className="text-gray-600">
            Organize your products into sections for better customer navigation
          </p>
        </div>
        <Dialog
          open={dialogStates.create}
          onOpenChange={(open) =>
            open ? openDialog("create") : closeDialog("create")
          }
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Section
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto ">
            <DialogHeader>
              <DialogTitle>Create Shop Section</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-[75vh] p-4">
              <ShopSectionForm
                formData={formData}
                onInputChange={handleInputChange}
                onSubmit={handleSubmit}
                onCancel={() => closeDialog("create")}
                isLoading={isSubmitting}
                errors={formErrors}
              />
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog
        open={dialogStates.edit}
        onOpenChange={(open) => (open ? null : closeDialog("edit"))}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto ">
          <DialogHeader>
            <DialogTitle>Edit Shop Section</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[75vh] p-4">
            <ShopSectionForm
              formData={formData}
              onInputChange={handleInputChange}
              onSubmit={handleSubmit}
              onCancel={() => closeDialog("edit")}
              isLoading={isSubmitting}
              isEditing={true}
              errors={formErrors}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3">
          <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <div>
            <p className="text-red-800 font-medium">Error</p>
            <p className="text-red-700">{getErrorMessage(error) || error}</p>
          </div>
        </div>
      )}

      {/* Sections List */}
      <div className="space-y-4">
        {sortedSections.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No sections yet
              </h3>
              <p className="text-gray-600 mb-6">
                Create your first shop section to organize your products and
                improve customer navigation
              </p>
              <Button onClick={() => openDialog("create")}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Section
              </Button>
            </CardContent>
          </Card>
        ) : (
          sortedSections.map((section) => (
            <SectionCard
              key={section.id}
              section={section}
              onEdit={() => openDialog("edit", section)}
              onDelete={() => handleDelete(section.id)}
            />
          ))
        )}
      </div>

      {/* Help Section */}
      <SectionHelpCard />
    </div>
  );
}

// Separate component for section cards
function SectionCard({ section, onEdit, onDelete }) {
  const formatted = formatShopSection(section);

  // Helper function to check if section is active
  const isActive = section.is_active === true || section.is_active === "true";

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4 flex-1">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <FolderOpen className="w-6 h-6 text-purple-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="font-semibold text-lg text-gray-900 truncate">
                  {section.section_name}
                </h3>
                {/* Fixed badge logic - show both active and inactive states */}
                <Badge
                  variant={isActive ? "default" : "destructive"}
                  className={
                    isActive
                      ? "bg-green-100 text-green-800 hover:bg-green-100 border-green-200"
                      : "bg-red-100 text-red-800 hover:bg-red-100 border-red-200"
                  }
                >
                  {isActive ? "Active" : "Inactive"}
                </Badge>
              </div>

              {section.description && (
                <p className="text-gray-600 mb-3 line-clamp-2">
                  {section.description}
                </p>
              )}

              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-1 text-gray-500">
                  <Package className="w-4 h-4" />
                  <span>{formatted.display_order_formatted}</span>
                </div>
                <span className="text-gray-400">•</span>
                <span className="text-gray-500">
                  {formatted.created_display}
                </span>
                {section.slug && (
                  <>
                    <span className="text-gray-400">•</span>
                    <span className="font-mono bg-gray-100 px-2 py-1 rounded text-xs">
                      /{section.slug}
                    </span>
                  </>
                )}
              </div>

              {/* Optional: Show listing count if available */}
              {section.listing_count !== undefined && (
                <div className="mt-2">
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                    {section.listing_count}{" "}
                    {section.listing_count === 1 ? "listing" : "listings"}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-1 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onEdit}
              className="hover:bg-blue-50"
            >
              <Edit className="w-4 h-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="hover:bg-red-50">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Section</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{section.section_name}"?
                    This action cannot be undone and will remove all product
                    associations with this section.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete Section
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Separate help component
function SectionHelpCard() {
  const tips = [
    {
      text: "Use descriptive names like 'Featured Items', {formatHeading('New Arrivals')}, or {formatHeading('Best Sellers')}",
      icon: CheckCircle,
    },
    {
      text: "Set display order to control how sections appear to customers (0 = first)",
      icon: CheckCircle,
    },
    {
      text: "Add descriptions to help customers understand each section's purpose",
      icon: CheckCircle,
    },
    {
      text: "Organize products into sections after creating them to improve navigation",
      icon: CheckCircle,
    },
    {
      text: "Keep section names concise but descriptive for better user experience",
      icon: CheckCircle,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-semibold flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <span>Shop Sections Best Practices</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {tips.map((tip, index) => (
            <li key={index} className="flex items-start space-x-3">
              <tip.icon className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
              <span className="text-sm text-gray-600">{tip.text}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
