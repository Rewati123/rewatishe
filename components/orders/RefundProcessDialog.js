/**
 * Refund Process Dialog Component
 * Dialog for processing partial or full refunds
 */

"use client"

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { AlertTriangle, DollarSign } from 'lucide-react'
import { formatOrderAmount } from '@/lib/utils/orders/formatters'

export function RefundProcessDialog({
  open,
  onOpenChange,
  order,
  onConfirm,
  isLoading = false
}) {
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')

  const handleConfirm = () => {
    const amount = parseFloat(refundAmount)
    if (amount > 0 && amount <= order?.total_amount) {
      onConfirm(order.id, amount, refundReason)
      setRefundAmount('')
      setRefundReason('')
      onOpenChange(false)
    }
  }

  const isValidAmount = () => {
    const amount = parseFloat(refundAmount)
    return amount > 0 && amount <= (order?.total_amount || 0)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Process Refund
          </DialogTitle>
          <DialogDescription>
            {order && (
              <>
                Process a refund for Order #{order.order_number}
                <br />
                Maximum refundable amount: {formatOrderAmount(order.total_amount)}
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="refund-amount">Refund Amount</Label>
            <Input
              id="refund-amount"
              type="number"
              placeholder="0.00"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
              max={order?.total_amount}
              step="0.01"
            />
            {refundAmount && !isValidAmount() && (
              <p className="text-sm text-red-600">
                Amount must be between 0 and {formatOrderAmount(order?.total_amount || 0)}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="refund-reason">Reason for Refund</Label>
            <Textarea
              id="refund-reason"
              placeholder="Enter the reason for this refund..."
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="resize-none"
              required
            />
          </div>

          <div className="flex items-start gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <AlertTriangle className="w-4 h-4 text-orange-600 mt-0.5" />
            <div className="text-sm text-orange-800">
              <p className="font-medium">Important:</p>
              <p>This refund will be processed immediately and cannot be undone. Make sure all details are correct.</p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isLoading || !isValidAmount() || !refundReason.trim()}
            className="bg-orange-600 hover:bg-orange-700"
          >
            {isLoading ? 'Processing...' : 'Process Refund'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
