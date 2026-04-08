// ShopManagementSection.jsx
import { Card } from "@/components/ui/card";
import AddressManagement from "./AddressManagement";
import ShopHoursManagement from "./ShopHoursManagement";

export default function ShopManagementSection({ 
  shop, 
  displayShop, 
  addresses, // Add addresses prop
  onShowAddressForm, 
  onShowAddressList 
}) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <AddressManagement
        shop={shop}
        displayShop={displayShop}
        addresses={addresses} // Pass addresses
        onShowAddressForm={onShowAddressForm}
        onShowAddressList={onShowAddressList}
      />
      
      <ShopHoursManagement
        shop={shop}
        displayShop={displayShop}
      />
    </div>
  );
}
