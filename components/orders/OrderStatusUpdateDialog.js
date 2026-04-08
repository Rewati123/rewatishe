/**
 * Order Status Update Dialog Component
 * Confirmation dialog for updating order status with reason
 */

"use client"

import { useState } from 'react'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

export function OrderStatusUpdateDialog({
  open,
  onOpenChange,
  order,
  newStatus,
  onConfirm,
  isLoading = false
}) {
  const [reason, setReason] = useState('')

  const handleConfirm = () => {
    onConfirm(order?.id, newStatus, reason)
    setReason('')
    onOpenChange(false)
  }

  const getStatusChangeMessage = () => {
    switch (newStatus) {
      case 'confirmed':
        return 'This will confirm the order and notify the customer.'
      case 'processing':
        return 'This will mark the order as being processed and prepared for shipment.'
      case 'shipped':
        return 'This will mark the order as shipped. Make sure you have the tracking information ready.'
      case 'delivered':
        return 'This will mark the order as delivered and complete the order process.'
      case 'cancelled':
        return 'This will cancel the order. This action cannot be undone.'
      default:
        return `This will update the order status to ${newStatus}.`
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Update Order Status
          </AlertDialogTitle>
          <AlertDialogDescription>
            {order && (
              <>
                Order #{order.order_number} will be updated to "{newStatus}".
                <br />
                {getStatusChangeMessage()}
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="reason">Reason (Optional)</Label>
            <Textarea
              id="reason"
              placeholder="Enter a reason for this status change..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="resize-none"
            />
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isLoading}
            className="bg-pink-600 hover:bg-pink-700"
          >
            {isLoading ? 'Updating...' : 'Update Status'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
