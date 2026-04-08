import { Button } from "@/components/ui/button"
import { AlertCircle, RefreshCw } from "lucide-react"

export const VendorOrdersError = ({ error, onRetry }) => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center">
    <div className="text-center">
      <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
      <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Orders</h2>
      <p className="text-gray-600 mb-4">{error}</p>
      <Button onClick={onRetry} className="bg-pink-600 hover:bg-pink-700">
        <RefreshCw className="w-4 h-4 mr-2" />
        Try Again
      </Button>
    </div>
  </div>
)