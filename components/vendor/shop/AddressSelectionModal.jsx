import { useState } from "react";
import { MapPin, X, Check, AlertCircle, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import AddressForm from "@/components/address/AddressForm";
import {
  ADDRESS_TYPES,
  getAddressTypeLabel,
  getAddressTypeIcon,
  sortAddressesByPriority,
} from "@/lib/utils/address-utils";

// Business address types that are allowed for shops
const BUSINESS_ADDRESS_TYPES = [
  ADDRESS_TYPES.business.toLowerCase(),
  ADDRESS_TYPES.work.toLowerCase(),
  'office',
  'commercial'
];

export default function AddressSelectionModal({
  isOpen,
  onClose,
  onSelectAddress,
  addresses = [],
  currentAddressId,
  isLoading = false,
  onAddressesUpdate, // New prop to refresh addresses after adding new one
}) {
  const { toast } = useToast();
  const [showAddressForm, setShowAddressForm] = useState(false);

  if (!isOpen) return null;

  const handleAddressSelection = (address) => {
    if (isLoading) return;

    const addressType = address.address_type?.toLowerCase();
    
    if (!BUSINESS_ADDRESS_TYPES.includes(addressType)) {
      const allowedTypes = BUSINESS_ADDRESS_TYPES
        .map(type => getAddressTypeLabel(type))
        .join(', ');
        
      toast({
        title: "Invalid Address Type",
        description: `Please select a business address. Only ${allowedTypes} addresses can be used for shops.`,
        variant: "destructive",
      });
      return;
    }

    onSelectAddress(address);
  };

  const isBusinessAddress = (addressType) => {
    return BUSINESS_ADDRESS_TYPES.includes(addressType?.toLowerCase());
  };

  const getAddressTypeVariant = (addressType) => {
    return isBusinessAddress(addressType) ? "default" : "destructive";
  };

  // Handle successful address creation
  const handleAddressFormSuccess = (message) => {
    toast({
      title: "Success",
      description: message,
      variant: "default",
    });
    
    setShowAddressForm(false);
    
    // Refresh the addresses list
    if (onAddressesUpdate) {
      onAddressesUpdate();
    }
  };

  // Handle opening the add address form
  const handleAddNewAddress = () => {
    setShowAddressForm(true);
  };

  // Sort addresses with business addresses first
  const sortedAddresses = sortAddressesByPriority(addresses);
  const businessAddresses = sortedAddresses.filter(address => 
    isBusinessAddress(address.address_type)
  );
  const nonBusinessAddresses = sortedAddresses.filter(address => 
    !isBusinessAddress(address.address_type)
  );

  const renderAddressCard = (address, isClickable = true) => {
    const AddressIcon = getAddressTypeIcon(address.address_type);
    
    return (
      <div
        key={address.id}
        className={`
          relative p-4 border-2 rounded-lg transition-all group
          ${isLoading ? "opacity-50 cursor-not-allowed" : ""}
          ${address.id === currentAddressId 
            ? "border-blue-500 bg-blue-50 shadow-md" 
            : isClickable 
              ? "border-gray-200 hover:border-blue-300 hover:shadow-sm cursor-pointer" 
              : "border-red-200 bg-red-50 opacity-60 cursor-not-allowed"
          }
        `}
        onClick={() => isClickable && handleAddressSelection(address)}
        role="button"
        tabIndex={isClickable ? 0 : -1}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && isClickable) {
            e.preventDefault();
            handleAddressSelection(address);
          }
        }}
      >
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <div className="flex items-center gap-2">
                <AddressIcon className="w-4 h-4 text-gray-500" />
                <h3 className="font-medium text-gray-900 truncate">
                  {address.address_label || getAddressTypeLabel(address.address_type)}
                </h3>
              </div>
              
              {address.id === currentAddressId && (
                <Badge variant="default" className="text-xs">
                  Current Shop Address
                </Badge>
              )}
              
              {address.is_default && (
                <Badge variant="secondary" className="text-xs">
                  Default
                </Badge>
              )}
              
              <Badge 
                variant={getAddressTypeVariant(address.address_type)} 
                className="text-xs capitalize"
              >
                {getAddressTypeLabel(address.address_type)}
              </Badge>
            </div>
            
            <div className="space-y-1">
              <p className="text-sm text-gray-600 line-clamp-2">
                {address.address_line_1}
                {address.address_line_2 && `, ${address.address_line_2}`}
              </p>
              <p className="text-sm text-gray-600">
                {address.city}, {address.state} {address.postal_code}
              </p>
              {address.country && address.country !== "India" && (
                <p className="text-sm text-gray-600">{address.country}</p>
              )}
            </div>
            
            {!isBusinessAddress(address.address_type) && (
              <div className="flex items-center gap-1 mt-3 text-red-600 bg-red-50 px-2 py-1 rounded-md">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span className="text-xs font-medium">Not eligible for shop address</span>
              </div>
            )}
          </div>
          
          <div className="flex flex-col items-end gap-2 ml-4">
            {address.id === currentAddressId && (
              <Check className="w-5 h-5 text-blue-600 flex-shrink-0" />
            )}
            {isBusinessAddress(address.address_type) && address.id !== currentAddressId && (
              <div className="w-5 h-5 rounded-full border-2 border-gray-300 group-hover:border-blue-400 transition-colors" />
            )}
          </div>
        </div>
      </div>
    );
  };

  const hasBusinessAddresses = businessAddresses.length > 0;
  const hasNonBusinessAddresses = nonBusinessAddresses.length > 0;

  return (
    <>
      <div 
        className="fixed inset-0 z-50 overflow-auto bg-black bg-opacity-50 flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && !isLoading && onClose()}
      >
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b p-6 z-10">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  Select Shop Address
                </h2>
                <p className="text-gray-600 mt-1">
                  Choose a business address for your shop
                </p>
              </div>
              <button
                onClick={onClose}
                disabled={isLoading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 p-1 rounded-md hover:bg-gray-100"
                aria-label="Close modal"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            {/* Requirements Notice */}
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="text-blue-800 font-medium">Address Requirements:</p>
                  <p className="text-blue-700 mt-1">
                    Only Business, Work, Office, or Commercial addresses can be selected for shop locations.
                  </p>
                </div>
              </div>
            </div>

            {/* Add New Address Button */}
            <div className="mt-4">
              <Button
                onClick={handleAddNewAddress}
                disabled={isLoading}
                variant="outline"
                className="w-full flex items-center justify-center gap-2 border-dashed border-2 hover:border-blue-400 hover:bg-blue-50"
              >
                <Plus className="w-4 h-4" />
                Add New Business Address
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="overflow-auto max-h-[calc(80vh-260px)]">
            <div className="p-6">
              {addresses.length === 0 ? (
                <div className="text-center py-12">
                  <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No addresses found
                  </h3>
                  <p className="text-gray-500 mb-4">
                    Add a business address to continue
                  </p>
                  <Button 
                    onClick={handleAddNewAddress}
                    className="flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Your First Business Address
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Business Addresses */}
                  {hasBusinessAddresses && (
                    <div>
                      <h3 className="text-sm font-medium text-green-700 mb-3 flex items-center gap-2">
                        <Check className="w-4 h-4" />
                        Eligible Business Addresses ({businessAddresses.length})
                      </h3>
                      <div className="space-y-3">
                        {businessAddresses.map((address) => renderAddressCard(address, true))}
                      </div>
                    </div>
                  )}

                  {/* Non-Business Addresses */}
                  {hasNonBusinessAddresses && (
                    <div>
                      <h3 className="text-sm font-medium text-red-700 mb-3 flex items-center gap-2">
                        <X className="w-4 h-4" />
                        Non-Business Addresses ({nonBusinessAddresses.length})
                      </h3>
                      <div className="space-y-3">
                        {nonBusinessAddresses.map((address) => renderAddressCard(address, false))}
                      </div>
                    </div>
                  )}

                  {/* No Business Addresses Warning */}
                  {!hasBusinessAddresses && hasNonBusinessAddresses && (
                    <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-md">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-medium text-amber-800">No business addresses available</h4>
                          <p className="text-sm text-amber-700 mt-1 mb-3">
                            Please add a business address to continue with shop setup. 
                            Personal addresses cannot be used for commercial purposes.
                          </p>
                          <Button 
                            onClick={handleAddNewAddress}
                            size="sm"
                            className="bg-amber-600 hover:bg-amber-700 text-white"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Business Address
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Loading Overlay */}
          {isLoading && (
            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-20">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-3"></div>
                <p className="text-sm text-gray-600 font-medium">Updating shop address...</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Address Form Modal */}
      <AddressForm
        address={null} // null for creating new address
        open={showAddressForm}
        onClose={() => setShowAddressForm(false)}
        onSuccess={handleAddressFormSuccess}
      />
    </>
  );
}
