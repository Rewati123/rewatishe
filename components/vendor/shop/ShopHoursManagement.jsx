import { useState, useCallback } from "react";
import { Clock, Edit, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import useShopStore from "@/stores/shopStore";
import ShopHoursEditor from "./ShopHoursEditor";
import ShopHoursDisplay from "./ShopHoursDisplay";

export default function ShopHoursManagement({ shop, displayShop }) {
  const [isEditingHours, setIsEditingHours] = useState(false);
  const [shopHours, setShopHours] = useState(displayShop?.hours || {});
  const { updateShop, isUpdatingShop } = useShopStore();
  const { toast } = useToast();
  
  // Fix: Use displayShop.hours directly for display, not formatShopHours
  const formattedHours = displayShop?.hours || {};

  const handleHourChange = useCallback((day, value) => {
    setShopHours((prev) => ({ ...prev, [day]: value }));
  }, []);

  const handleSaveHours = async () => {
    try {
      const result = await updateShop(shop.id, {
        shop_hours: shopHours,
      });

      if (result.success) {
        toast({
          title: "Success",
          description: "Shop hours updated successfully",
          variant: "default",
        });
        setIsEditingHours(false);
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update shop hours",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCancelEditHours = () => {
    setShopHours(displayShop?.hours || {});
    setIsEditingHours(false);
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center text-lg">
            <Clock className="w-5 h-5 mr-2 text-green-600" />
            Shop Hours Management
          </CardTitle>
          {!isEditingHours ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIsEditingHours(true)}
              className="flex items-center gap-2"
            >
              <Edit className="w-4 h-4" />
              Edit Hours
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSaveHours}
                disabled={isUpdatingShop}
                className="flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {isUpdatingShop ? "Saving..." : "Save"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancelEditHours}
                disabled={isUpdatingShop}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isEditingHours ? (
          <ShopHoursEditor
            shopHours={shopHours}
            onHourChange={handleHourChange}
            isLoading={isUpdatingShop}
          />
        ) : (
          <ShopHoursDisplay formattedHours={formattedHours} />
        )}
      </CardContent>
    </Card>
  );
}
