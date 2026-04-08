'use client';

import { useState } from 'react';
import { MoreHorizontal, Edit, Trash2, Star, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

import { useAddressActions } from '@/stores/addressStore';
import { 
  formatAddressString, 
  getAddressTypeLabel,
  getAddressTypeIcon,
  createAddressSummary 
} from '@/lib/utils/address-utils';

import AddressDeleteDialog from './AddressDeleteDialog';

const AddressList = ({ 
  addresses = [], 
  loading = false, 
  onEdit = () => {},
  emptyMessage = 'No addresses found' 
}) => {
  const [deleteAddress, setDeleteAddress] = useState(null);
  const { setDefaultAddress } = useAddressActions();
  const { toast } = useToast();

  const handleSetDefault = async (addressId) => {
    const response = await setDefaultAddress(addressId);
    
    if (response.success) {
      toast({
        title: 'Success',
        description: 'Default address updated successfully',
      });
    } else {
      toast({
        title: 'Error',
        description: response.error || 'Failed to set default address',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteClick = (address) => {
    setDeleteAddress(address);
  };

  const handleDeleteClose = () => {
    setDeleteAddress(null);
  };

  const handleDeleteSuccess = () => {
    toast({
      title: 'Success',
      description: 'Address deleted successfully',
    });
    setDeleteAddress(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <div className="animate-pulse space-y-3">
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 bg-gray-300 rounded"></div>
                  <div className="h-4 w-20 bg-gray-300 rounded"></div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-full bg-gray-300 rounded"></div>
                  <div className="h-4 w-3/4 bg-gray-300 rounded"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (addresses.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <MapPin className="mx-auto h-12 w-12 mb-4 opacity-50" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {addresses.map((address) => {
          const IconComponent = getAddressTypeIcon(address.address_type);
          
          return (
            <Card key={address.id} className="relative">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 space-y-2">
                    {/* Address Header */}
                    <div className="flex items-center space-x-2">
                      <IconComponent className="h-5 w-5 text-muted-foreground" />
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">
                          {address.address_label || getAddressTypeLabel(address.address_type)}
                        </span>
                        {address.is_default && (
                          <Badge variant="secondary" className="text-xs">
                            <Star className="w-3 h-3 mr-1" />
                            Default
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Address Details */}
                    <div className="text-sm text-muted-foreground">
                      <p className="font-medium text-foreground">
                        {address.address_line_1}
                      </p>
                      {address.address_line_2 && (
                        <p>{address.address_line_2}</p>
                      )}
                      <p>
                        {address.city}, {address.state} {address.postal_code}
                      </p>
                      {address.country !== 'India' && (
                        <p>{address.country}</p>
                      )}
                    </div>

                    {/* Address Summary */}
                    <div className="text-xs text-muted-foreground">
                      {createAddressSummary(address)}
                    </div>
                  </div>

                  {/* Actions Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(address)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Address
                      </DropdownMenuItem>
                      {!address.is_default && (
                        <DropdownMenuItem onClick={() => handleSetDefault(address.id)}>
                          <Star className="mr-2 h-4 w-4" />
                          Set as Default
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => handleDeleteClick(address)}
                        className="text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete Address
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteAddress && (
        <AddressDeleteDialog
          address={deleteAddress}
          onClose={handleDeleteClose}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </>
  );
};

export default AddressList;
