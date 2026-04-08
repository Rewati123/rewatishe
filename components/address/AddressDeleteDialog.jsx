'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { useAddressActions } from '@/stores/addressStore';
import { formatAddressString, getAddressTypeLabel } from '@/lib/utils/address-utils';

const AddressDeleteDialog = ({ address, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const { deleteAddress } = useAddressActions();

  const handleDelete = async () => {
    setLoading(true);

    try {
      const response = await deleteAddress(address.id);
      
      if (response.success) {
        onSuccess?.();
      }
    } catch (error) {
      console.error('Delete error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={true} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Delete Address
          </AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete this address? This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="my-4 p-4 border rounded-lg bg-muted/50">
          <div className="space-y-1">
            <p className="font-medium">
              {address.address_label || getAddressTypeLabel(address.address_type)}
            </p>
            <p className="text-sm text-muted-foreground">
              {formatAddressString(address)}
            </p>
            {address.is_default && (
              <p className="text-xs text-yellow-600 font-medium">
                ⚠️ This is your default {getAddressTypeLabel(address.address_type).toLowerCase()} address
              </p>
            )}
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={onClose}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading ? 'Deleting...' : 'Delete Address'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default AddressDeleteDialog;
