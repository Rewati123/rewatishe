// AddressManagement.jsx
import { MapPin, Plus, Settings, Edit } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AddressManagement({ 
  shop, 
  displayShop, 
  addresses = [], // Receive addresses as prop with default
  onShowAddressForm, 
  onShowAddressList 
}) {
  // Find the current address based on shop_address_id
  const currentAddress = shop.shop_address_id 
    ? addresses.find(addr => addr.id === shop.shop_address_id)
    : null;

  // Show "No Address Set" if no shop_address_id is set
  if (!shop.shop_address_id) {
    return (
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center text-lg">
              <MapPin className="w-5 h-5 mr-2 text-red-600" />
              Address Management
            </CardTitle>
            <Button
              size="sm"
              onClick={onShowAddressForm}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Address
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No Address Set
            </h3>
            <p className="text-gray-600 mb-4">
              {addresses.length > 0 
                ? "Select an existing address or add a new one for your shop"
                : "Add a business address to help customers find your shop"
              }
            </p>
            {addresses.length > 0 ? (
              <div className="flex gap-2 justify-center">
                <Button
                  onClick={onShowAddressList}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  Select Existing
                </Button>
                <Button
                  onClick={onShowAddressForm}
                  className="flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add New
                </Button>
              </div>
            ) : (
              <Button
                onClick={onShowAddressForm}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Your First Address
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <MapPin className="w-5 h-5 mr-2 text-red-600" />
            Address Management
          </CardTitle>
          <Button
            size="sm"
            variant="outline"
            onClick={onShowAddressList}
            className="flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Change Address
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {currentAddress ? (
          <div className="p-4 bg-gray-50 rounded-lg space-y-1">
            <div className="flex items-center justify-between mb-2">
              <Badge variant="secondary" className="text-xs">
                Current Shop Address
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                onClick={onShowAddressList}
                className="flex items-center gap-1 text-xs"
              >
                <Edit className="w-3 h-3" />
                Change
              </Button>
            </div>
            <p className="font-medium text-gray-900">
              {currentAddress.address_line_1}
            </p>
            {currentAddress.address_line_2 && (
              <p className="text-gray-700">{currentAddress.address_line_2}</p>
            )}
            <p className="text-gray-700">
              {currentAddress.city}, {currentAddress.state} {currentAddress.postal_code}
            </p>
            <p className="text-gray-600 font-medium">
              {currentAddress.country}
            </p>
          </div>
        ) : (
          <div className="text-center py-4">
            <MapPin className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500 mb-2">Address not found</p>
            <p className="text-sm text-gray-400 mb-4">
              The selected address may have been deleted
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={onShowAddressList}
              className="mt-2"
            >
              Select Address
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
