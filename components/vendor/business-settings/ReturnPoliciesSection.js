/**
 * Return Policies Section Component
 * Manages return policies for a shop
 */

"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
  Plus,
  Edit,
  Trash2,
  RotateCcw,
  Clock,
  DollarSign,
  Shield,
} from "lucide-react";
import { useBusinessMarketplaceStore } from "@/stores/listingProfileStore";
import {
  validateReturnPolicy,
  formatReturnPolicy,
  sortReturnPolicies,
  getDefaultReturnPolicy,
} from "@/lib/utils/businessMarketplaceUtils";
import ReturnPolicyForm from "./ReturnPolicyForm";

export default function ReturnPoliciesSection({ shopId }) {
  const [dialogStates, setDialogStates] = useState({
    create: false,
    edit: false,
  });
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [formData, setFormData] = useState(getDefaultReturnPolicy());
  const [formErrors, setFormErrors] = useState([]);

  const {
    returnPolicies,
    createReturnPolicy,
    updateReturnPolicy,
    deleteReturnPolicy,
    isLoading,
  } = useBusinessMarketplaceStore();

  const sortedPolicies = sortReturnPolicies(returnPolicies);

  // Dialog management
  const openDialog = useCallback((type, policy = null) => {
    if (type === "edit" && policy) {
      setEditingPolicy(policy);
      setFormData({
        policy_name: policy.policy_name,
        return_window_days: policy.return_window_days,
        accepts_returns: policy.accepts_returns,
        accepts_exchanges: policy.accepts_exchanges,
        accepts_refunds: policy.accepts_refunds,
        return_shipping_paid_by: policy.return_shipping_paid_by,
        condition_description: policy.condition_description || "",
        policy_details: policy.policy_details || "",
        is_default: policy.is_default,
        is_active: policy.is_active !== undefined ? policy.is_active : true,
      });
    } else {
      resetForm();
    }
    setDialogStates((prev) => ({ ...prev, [type]: true }));
  }, []);

  const closeDialog = useCallback((type) => {
    setDialogStates((prev) => ({ ...prev, [type]: false }));
    if (type === "edit") {
      setEditingPolicy(null);
    }
    setFormErrors([]);
  }, []);

  const resetForm = useCallback(() => {
    setFormData(getDefaultReturnPolicy());
    setFormErrors([]);
    setEditingPolicy(null);
  }, []);

  // Form handling
  const handleInputChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setFormErrors([]);
  }, []);

  const handleSubmit = useCallback(async () => {
    const validation = validateReturnPolicy(formData);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }

    const result = editingPolicy
      ? await updateReturnPolicy(editingPolicy.id, formData)
      : await createReturnPolicy(shopId, formData);

    if (result.success) {
      closeDialog(editingPolicy ? "edit" : "create");
      resetForm();
    } else {
      setFormErrors([result.error || "An error occurred"]);
    }
  }, [
    formData,
    editingPolicy,
    shopId,
    updateReturnPolicy,
    createReturnPolicy,
    closeDialog,
    resetForm,
  ]);

  const handleDelete = useCallback(
    async (policyId) => {
      const result = await deleteReturnPolicy(policyId);
      if (!result.success) {
        // Handle error if needed
        console.error("Failed to delete policy:", result.error);
      }
    },
    [deleteReturnPolicy]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Return Policies</h2>
          <p className="text-gray-600">
            Manage return, exchange, and refund policies for your products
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
              Add Policy
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Return Policy</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-[75vh] p-4">
              <ReturnPolicyForm
                formData={formData}
                onInputChange={handleInputChange}
                onSubmit={handleSubmit}
                onCancel={() => closeDialog("create")}
                isLoading={isLoading}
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
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Return Policy</DialogTitle>
          </DialogHeader>
          <ScrollArea className="h-[75vh] p-4">
            <ReturnPolicyForm
              formData={formData}
              onInputChange={handleInputChange}
              onSubmit={handleSubmit}
              onCancel={() => closeDialog("edit")}
              isLoading={isLoading}
              isEditing={true}
              errors={formErrors}
            />
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Policies List */}
      <div className="space-y-4">
        {sortedPolicies.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <RotateCcw className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No return policies yet
              </h3>
              <p className="text-gray-600 mb-4">
                Create your first return policy to set return terms and
                conditions for your products.
              </p>
              <Button onClick={() => openDialog("create")}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Policy
              </Button>
            </CardContent>
          </Card>
        ) : (
          sortedPolicies.map((policy) => {
            const formatted = formatReturnPolicy(policy);
            return (
              <PolicyCard
                key={policy.id}
                policy={policy}
                formatted={formatted}
                onEdit={() => openDialog("edit", policy)}
                onDelete={() => handleDelete(policy.id)}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

// Separate component for policy cards
function PolicyCard({ policy, formatted, onEdit, onDelete }) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-3">
              <h3 className="font-semibold text-lg">{policy.policy_name}</h3>
              {policy.is_default && (
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-800"
                >
                  Default
                </Badge>
              )}
              {!policy.is_active && (
                <Badge variant="destructive">Inactive</Badge>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm mb-4">
              <div className="flex items-center space-x-2 text-gray-600">
                <Clock className="w-4 h-4 text-blue-500" />
                <span className="font-medium">{formatted.window_display}</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <Shield className="w-4 h-4 text-green-500" />
                <span className="font-medium">
                  {formatted.services_display}
                </span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <DollarSign className="w-4 h-4 text-orange-500" />
                <span className="font-medium">
                  {formatted.shipping_display}
                </span>
              </div>
            </div>

            {policy.condition_description && (
              <div className="bg-gray-50 rounded-lg p-3 mb-2">
                <p className="text-sm text-gray-700">
                  <strong>Condition:</strong> {policy.condition_description}
                </p>
              </div>
            )}

            {policy.policy_details && (
              <div className="bg-blue-50 rounded-lg p-3">
                <p className="text-sm text-gray-700">
                  <strong>Details:</strong> {policy.policy_details}
                </p>
              </div>
            )}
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
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Return Policy</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{policy.policy_name}"? This
                    action cannot be undone and will affect any products using
                    this policy.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete Policy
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
