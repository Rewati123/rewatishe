import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
  MoreVertical,
  CheckCircle2,
  Clock,
  Truck,
  Package2,
  DollarSign,
  AlertCircle,
  Download
} from "lucide-react"
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/utils/orders/constants"

export const OrderActionsDropdown = ({
  order,
  onStatusUpdate
}) => {
  const canConfirm = order.order_status === ORDER_STATUS.PENDING
  const canProcess = order.order_status === ORDER_STATUS.CONFIRMED
  const canShip = order.order_status === ORDER_STATUS.PROCESSING
  const canDeliver = order.order_status === ORDER_STATUS.SHIPPED
  const canCancel = [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED].includes(order.order_status)
  const canRefund = order.payment_status === PAYMENT_STATUS.COMPLETED

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <MoreVertical className="w-4 h-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {canConfirm && (
          <DropdownMenuItem onClick={() => onStatusUpdate(order.id, ORDER_STATUS.CONFIRMED)}>
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Confirm Order
          </DropdownMenuItem>
        )}
        
        {canProcess && (
          <DropdownMenuItem onClick={() => onStatusUpdate(order.id, ORDER_STATUS.PROCESSING)}>
            <Clock className="w-4 h-4 mr-2" />
            Start Processing
          </DropdownMenuItem>
        )}
        
        {canShip && (
          <DropdownMenuItem onClick={() => onStatusUpdate(order.id, ORDER_STATUS.SHIPPED)}>
            <Truck className="w-4 h-4 mr-2" />
            Mark as Shipped
          </DropdownMenuItem>
        )}
        
        {canDeliver && (
          <DropdownMenuItem onClick={() => onStatusUpdate(order.id, ORDER_STATUS.DELIVERED)}>
            <Package2 className="w-4 h-4 mr-2" />
            Mark as Delivered
          </DropdownMenuItem>
        )}
        
        <DropdownMenuSeparator />
        
        {canRefund && (
          <DropdownMenuItem 
            onClick={() => onStatusUpdate(order.id, ORDER_STATUS.REFUNDED)}
            className="text-orange-600"
          >
            <DollarSign className="w-4 h-4 mr-2" />
            Process Refund
          </DropdownMenuItem>
        )}
        
        {canCancel && (
          <DropdownMenuItem 
            onClick={() => onStatusUpdate(order.id, ORDER_STATUS.CANCELLED)}
            className="text-red-600"
          >
            <AlertCircle className="w-4 h-4 mr-2" />
            Cancel Order
          </DropdownMenuItem>
        )}
        
        <DropdownMenuSeparator />
        
        <DropdownMenuItem>
          <Download className="w-4 h-4 mr-2" />
          Download Invoice
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}