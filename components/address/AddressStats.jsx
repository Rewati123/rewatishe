'use client';

import { useEffect } from 'react';
import { MapPin, Star, Calendar, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { 
  useAddresses, 
  useAddressActions, 
  useAddressStore 
} from '@/stores/addressStore';
import { getAddressTypeLabel } from '@/lib/utils/address-utils';

const AddressStats = () => {
  const addresses = useAddresses();
  const { fetchStats } = useAddressActions();
  const stats = useAddressStore(state => state.stats);

  useEffect(() => {
    fetchStats();
  }, [addresses.length]);

  if (!stats || addresses.length === 0) return null;

  const statCards = [
    {
      title: 'Total Addresses',
      value: stats.total,
      icon: MapPin,
      description: 'Across all types',
    },
    {
      title: 'Default Addresses',
      value: stats.defaultAddresses,
      icon: Star,
      description: 'Set as default',
    },
    {
      title: 'Most Used Type',
      value: Object.keys(stats.byType).length > 0 
        ? getAddressTypeLabel(
            Object.keys(stats.byType).reduce((a, b) => 
              stats.byType[a] > stats.byType[b] ? a : b
            )
          )
        : 'None',
      icon: BarChart3,
      description: 'Address type',
    },
    {
      title: 'Recently Added',
      value: addresses.filter(addr => {
        const createdAt = new Date(addr.created_at);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return createdAt > weekAgo;
      }).length,
      icon: Calendar,
      description: 'This week',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {statCards.map((stat, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {stat.title}
            </CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground">
              {stat.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default AddressStats;
