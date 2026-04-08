'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';

import { 
  useAddresses, 
  useAddressActions, 
  useAddressLoading,
  useAddressError,
  useAddressSelectors 
} from '@/stores/addressStore';
import { ADDRESS_TYPES } from '@/lib/services/shared/address-service';
import { getAddressTypeLabel } from '@/lib/utils/address-utils';

import AddressList from './AddressList';
import AddressForm from './AddressForm';
import AddressStats from './AddressStats';

const AddressManager = ({ className = '' }) => {
  const [activeTab, setActiveTab] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addressesLoaded, setAddressesLoaded] = useState(false);

  const addresses = useAddresses();
  const loading = useAddressLoading();
  const error = useAddressError();
  const { fetchAddresses, clearError } = useAddressActions();
  const { getAddressesByType, getGroupedAddresses } = useAddressSelectors();
  const { toast } = useToast();

  // Memoize grouped addresses to prevent recalculation
  const groupedAddresses = useMemo(() => getGroupedAddresses(), [addresses]);
  const hasAddresses = useMemo(() => addresses.length > 0, [addresses.length]);

  // Fetch addresses on component mount - only once
  useEffect(() => {
    if (addressesLoaded) return;

    const loadAddresses = async () => {
      const response = await fetchAddresses();
      if (!response.success) {
        toast({
          title: 'Error',
          description: response.error || 'Failed to load addresses',
          variant: 'destructive',
        });
      }
      setAddressesLoaded(true);
    };

    loadAddresses();
  }, [addressesLoaded, fetchAddresses, toast]);

  // Show error toast when error occurs
  useEffect(() => {
    if (error) {
      toast({
        title: 'Error',
        description: error,
        variant: 'destructive',
      });
      clearError();
    }
  }, [error, toast, clearError]);

  // Memoize event handlers to prevent child re-renders
  const handleAddNew = useCallback(() => {
    setEditingAddress(null);
    setShowForm(true);
  }, []);

  const handleEdit = useCallback((address) => {
    setEditingAddress(address);
    setShowForm(true);
  }, []);

  const handleFormClose = useCallback(() => {
    setShowForm(false);
    setEditingAddress(null);
  }, []);

  const handleFormSuccess = useCallback((message) => {
    toast({
      title: 'Success',
      description: message,
      variant: 'default',
    });
    handleFormClose();
  }, [toast, handleFormClose]);

  // Memoize tab addresses calculation
  const getTabAddresses = useCallback((tabType) => {
    if (tabType === 'all') return addresses;
    return getAddressesByType(tabType);
  }, [addresses, getAddressesByType]);

  // Memoize the tab data to prevent recalculation
  const tabsData = useMemo(() => {
    return Object.values(ADDRESS_TYPES).map((type) => ({
      type,
      label: getAddressTypeLabel(type),
      count: groupedAddresses[type]?.length || 0,
      addresses: getTabAddresses(type)
    }));
  }, [groupedAddresses, getTabAddresses]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Address Management</h2>
          <p className="text-muted-foreground">
            Manage your shipping, billing, and other addresses
          </p>
        </div>
        <Button onClick={handleAddNew} disabled={loading}>
          <Plus className="mr-2 h-4 w-4" />
          Add Address
        </Button>
      </div>

      {/* Statistics */}
      <AddressStats />

      {/* Address Form Modal */}
      <AddressForm
        address={editingAddress}
        open={showForm}
        onClose={handleFormClose}
        onSuccess={handleFormSuccess}
      />

      {/* Main Content */}
      {!hasAddresses && !loading ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                <Plus className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">No addresses found</h3>
                <p className="text-muted-foreground">
                  Add your first address to get started with shipping and billing
                </p>
              </div>
              <Button onClick={handleAddNew}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Address
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Your Addresses</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-6">
                <TabsTrigger value="all">
                  All ({addresses.length})
                </TabsTrigger>
                {tabsData.map(({ type, label, count }) => (
                  <TabsTrigger key={type} value={type}>
                    {label} ({count})
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="all" className="mt-6">
                <AddressList
                  addresses={addresses}
                  loading={loading}
                  onEdit={handleEdit}
                />
              </TabsContent>

              {tabsData.map(({ type, label, addresses: tabAddresses }) => (
                <TabsContent key={type} value={type} className="mt-6">
                  <AddressList
                    addresses={tabAddresses}
                    loading={loading}
                    onEdit={handleEdit}
                    emptyMessage={`No ${label.toLowerCase()} addresses found`}
                  />
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AddressManager;
