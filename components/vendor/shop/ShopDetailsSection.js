"use client";

import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/use-toast";
import { formatShopForDisplay } from "@/lib/utils/shop-utils";
import { useAddresses, useAddressActions } from "@/stores/addressStore";
import useShopStore from "@/stores/shopStore";

// Import sub-components
import ShopHeader from "./ShopHeader";
import ShopManagementSection from "./shopManagementSection";
import ShopContentGrid from "./ShopContentGrid";
import AddressForm from "@/components/address/AddressForm";
import AddressSelectionModal from "./AddressSelectionModal";
import { Card, CardContent } from "@/components/ui/card";
import { Store } from "lucide-react";

export default function ShopDetailsSection({ shop, onShopUpdate }) {
  const { toast } = useToast();

  // Add shop store for updating
  const { updateShop, isUpdatingShop } = useShopStore();

  // Address management state
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [showAddressList, setShowAddressList] = useState(false);
  const [shopData, setShopData] = useState(shop); // Local shop state for updates

  const addresses = useAddresses();
  const { fetchAddresses } = useAddressActions();

  // Format shop with current addresses
  const displayShop = formatShopForDisplay(shopData, addresses);

  // Load addresses when component mounts
  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // Update local shop data when prop changes
  useEffect(() => {
    setShopData(shop);
  }, [shop]);

  const handleAddressFormSuccess = async (message) => {
    toast({
      title: "Success",
      description: message,
      variant: "default",
    });
    setShowAddressForm(false);
    await fetchAddresses();
  };

  const handleSelectAddress = async (address) => {
    console.log("Selected address:", address);

    try {
      // Update the shop with the selected address
      const result = await updateShop(shopData.id, {
        shop_address_id: address.id,
      });

      if (result.success) {
        // Update local shop state immediately
        const updatedShop = {
          ...shopData,
          shop_address_id: address.id,
        };
        setShopData(updatedShop);

        toast({
          title: "Success",
          description: "Shop address updated successfully",
          variant: "default",
        });
        setShowAddressList(false);

        // Notify parent component of the update if callback is provided
        if (onShopUpdate) {
          onShopUpdate(updatedShop);
        }
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update shop address",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error updating shop address:", error);
      toast({
        title: "Error",
        description: "An unexpected error occurred while updating the address",
        variant: "destructive",
      });
    }
  };

  if (!displayShop) {
    return <ShopNotFound />;
  }

  return (
    <div className="space-y-8">
      <ShopHeader shop={displayShop} />

      <ShopManagementSection
        shop={shopData}
        displayShop={displayShop}
        addresses={addresses} // Pass addresses to management section
        onShowAddressForm={() => setShowAddressForm(true)}
        onShowAddressList={() => setShowAddressList(true)}
      />

      <ShopContentGrid shop={displayShop} />

      <AddressForm
        open={showAddressForm}
        onClose={() => setShowAddressForm(false)}
        onSuccess={handleAddressFormSuccess}
        address={null}
      />

      <AddressSelectionModal
        isOpen={showAddressList}
        onClose={() => setShowAddressList(false)}
        onSelectAddress={handleSelectAddress}
        addresses={addresses}
        currentAddressId={shopData.shop_address_id}
        isLoading={isUpdatingShop}
      />
    </div>
  );
}

const ShopNotFound = () => (
  <Card className="h-96">
    <CardContent className="flex items-center justify-center h-full">
      <div className="text-center">
        <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500 text-lg">No shop information available</p>
      </div>
    </CardContent>
  </Card>
);
