/**
 * Vendor Order Status Updater Component
 * Provides status update functionality for vendor orders
 */

import { useState } from 'react'
import { 
  ORDER_STATUS, 
  getStatusDisplay, 
  isValidStatusTransition,
  getNextPossibleStatuses,
  USER_ROLES 
} from '@/lib/utils/orders'

// UI Components
import { Button } from '@/components/ui/button'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'

// Icons
import { Package, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

export function VendorOrderStatusUpdater({ 
  orderItem, 
  open, 
  onOpenChange, 
  onStatusUpdate,
  shopId 
}) {
  const [selectedStatus, setSelectedStatus] = useState('')
  const [note, setNote] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState(null)

  if (!orderItem) return null

  const currentStatus = orderItem.item_status || orderItem.order_status
  const nextStatuses = getNextPossibleStatuses(currentStatus, USER_ROLES.VENDOR)
  
  const handleStatusUpdate = async () => {
    if (!selectedStatus) return

    setIsUpdating(true)
    setError(null)

    try {
      const result = await onStatusUpdate(orderItem.id, selectedStatus, note)
      
      if (result?.success !== false) {
        onOpenChange(false)
        setSelectedStatus('')
        setNote('')
      } else {
        setError(result?.error || 'Failed to update status')
      }
    } catch (error) {
      console.error('❌ Error updating status:', error)
      setError(error.message || 'An unexpected error occurred')
    } finally {
      setIsUpdating(false)
    }
  }

  const getStatusIcon = (status) => {
    const statusDisplay = getStatusDisplay(status, 'order')
    
    switch (statusDisplay.variant) {
      case 'default':
        return <Clock className="h-4 w-4" />
      case 'success':
        return <CheckCircle className="h-4 w-4" />
      case 'destructive':
        return <XCircle className="h-4 w-4" />
      case 'warning':
        return <AlertTriangle className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Update Order Status
          </DialogTitle>
          <DialogDescription>
            Update the status for order item #{orderItem.id?.slice(-8)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Current Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {getStatusIcon(currentStatus)}
                <Badge variant={getStatusDisplay(currentStatus, 'order').variant}>
                  {getStatusDisplay(currentStatus, 'order').label}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* New Status Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">New Status</label>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                {nextStatuses.map((status) => {
                  const statusDisplay = getStatusDisplay(status, 'order')
                  return (
                    <SelectItem key={status} value={status}>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(status)}
                        <span>{statusDisplay.label}</span>
                      </div>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Note */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Note (Optional)</label>
            <Textarea
              placeholder="Add a note about this status change..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          </div>

          {/* Error Display */}
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Status Transition Validation */}
          {selectedStatus && !isValidStatusTransition(currentStatus, selectedStatus, USER_ROLES.VENDOR) && (
            <Alert variant="warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                This status transition may not be allowed. Please verify before proceeding.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            disabled={isUpdating}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleStatusUpdate}
            disabled={!selectedStatus || isUpdating}
            className="min-w-[100px]"
          >
            {isUpdating ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Updating...
              </div>
            ) : (
              'Update Status'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default VendorOrderStatusUpdater
