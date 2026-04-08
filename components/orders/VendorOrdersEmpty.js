import { Button } from "@/components/ui/button"
import { Package2 } from "lucide-react"

export const VendorOrdersEmpty = ({ onCreateListing }) => (
  <div className="text-center py-12">
    <Package2 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
    <h3 className="text-lg font-semibold text-gray-900 mb-2">No orders found</h3>
    <p className="text-gray-600 mb-4">
      You haven't received any orders yet
    </p>
    <Button onClick={onCreateListing} className="bg-pink-600 hover:bg-pink-700">
      Create Your First Product
    </Button>
  </div>
)