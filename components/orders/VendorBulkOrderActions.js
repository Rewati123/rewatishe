/**
 * Vendor Bulk Order Actions Component
 * Provides bulk actions for vendor orders
 */

import { useState } from 'react'
import { 
  ORDER_STATUS, 
  getStatusDisplay, 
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
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'

// Icons
import { 
  Package, 
  CheckSquare, 
  Square, 
  Users, 
  FileText, 
  Download,
  Mail,
  Printer,
  AlertTriangle
} from 'lucide-react'

export function VendorBulkOrderActions({ 
  selectedItems = [], 
  onBulkAction, 
  loading = false 
}) {
  const [bulkStatus, setBulkStatus] = useState('')
  const [bulkNote, setBulkNote] = useState('')
  const [actionType, setActionType] = useState('updateStatus')

  const handleBulkAction = async () => {
    if (selectedItems.length === 0) return

    const actionData = {
      status: bulkStatus,
      note: bulkNote
    }

    await onBulkAction(selectedItems, actionType, actionData)
    
    // Reset form
    setBulkStatus('')
    setBulkNote('')
  }

  const isActionDisabled = () => {
    switch (actionType) {
      case 'updateStatus':
        return !bulkStatus || selectedItems.length === 0
      case 'export':
      case 'print':
      case 'email':
        return selectedItems.length === 0
      default:
        return true
    }
  }

  const getActionButtonText = () => {
    switch (actionType) {
      case 'updateStatus':
        return `Update Status (${selectedItems.length})`
      case 'export':
        return `Export (${selectedItems.length})`
      case 'print':
        return `Print Labels (${selectedItems.length})`
      case 'email':
        return `Send Emails (${selectedItems.length})`
      default:
        return 'Select Action'
    }
  }

  // Get common next statuses for selected items
  const getCommonNextStatuses = () => {
    if (selectedItems.length === 0) return []
    
    // This would need to be implemented based on the current statuses of selected items
    // For now, return all possible statuses
    return Object.values(ORDER_STATUS).filter(status => 
      status !== ORDER_STATUS.PENDING
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5" />
            Bulk Actions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Selection Summary */}
          <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">
                {selectedItems.length} item(s) selected
              </span>
            </div>
            {selectedItems.length > 0 && (
              <Badge variant="secondary">{selectedItems.length}</Badge>
            )}
          </div>

          {selectedItems.length === 0 && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Select order items from the table to perform bulk actions.
              </AlertDescription>
            </Alert>
          )}

          {selectedItems.length > 0 && (
            <>
              {/* Action Type Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Action Type</label>
                <Select value={actionType} onValueChange={setActionType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="updateStatus">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        Update Status
                      </div>
                    </SelectItem>
                    <SelectItem value="export">
                      <div className="flex items-center gap-2">
                        <Download className="h-4 w-4" />
                        Export Data
                      </div>
                    </SelectItem>
                    <SelectItem value="print">
                      <div className="flex items-center gap-2">
                        <Printer className="h-4 w-4" />
                        Print Labels
                      </div>
                    </SelectItem>
                    <SelectItem value="email">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Send Notifications
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              {/* Status Update Form */}
              {actionType === 'updateStatus' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">New Status</label>
                    <Select value={bulkStatus} onValueChange={setBulkStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {getCommonNextStatuses().map((status) => {
                          const statusDisplay = getStatusDisplay(status, 'order')
                          return (
                            <SelectItem key={status} value={status}>
                              <div className="flex items-center gap-2">
                                <Badge variant={statusDisplay.variant} className="text-xs">
                                  {statusDisplay.label}
                                </Badge>
                              </div>
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Bulk Note (Optional)</label>
                    <Textarea
                      placeholder="Add a note for all selected items..."
                      value={bulkNote}
                      onChange={(e) => setBulkNote(e.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
              )}

              {/* Export Options */}
              {actionType === 'export' && (
                <div className="space-y-4">
                  <Alert>
                    <Download className="h-4 w-4" />
                    <AlertDescription>
                      Export selected order items to CSV format for external processing.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Print Options */}
              {actionType === 'print' && (
                <div className="space-y-4">
                  <Alert>
                    <Printer className="h-4 w-4" />
                    <AlertDescription>
                      Generate printable shipping labels for selected order items.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Email Options */}
              {actionType === 'email' && (
                <div className="space-y-4">
                  <Alert>
                    <Mail className="h-4 w-4" />
                    <AlertDescription>
                      Send status update notifications to customers for selected orders.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              <Separator />

              {/* Action Button */}
              <div className="flex justify-end">
                <Button
                  onClick={handleBulkAction}
                  disabled={isActionDisabled() || loading}
                  className="min-w-[150px]"
                >
                  {loading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Processing...
                    </div>
                  ) : (
                    getActionButtonText()
                  )}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      {selectedItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActionType('updateStatus')
                  setBulkStatus(ORDER_STATUS.PROCESSING)
                }}
                disabled={loading}
              >
                Mark Processing
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActionType('updateStatus')
                  setBulkStatus(ORDER_STATUS.SHIPPED)
                }}
                disabled={loading}
              >
                Mark Shipped
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActionType('updateStatus')
                  setBulkStatus(ORDER_STATUS.DELIVERED)
                }}
                disabled={loading}
              >
                Mark Delivered
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActionType('export')}
                disabled={loading}
              >
                Export All
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default VendorBulkOrderActions
