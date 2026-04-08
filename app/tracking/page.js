"use client";

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Package, Truck, MapPin, Clock, CheckCircle, AlertCircle, 
  Phone, Mail, RotateCcw, Download, ExternalLink, Calendar
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';

export default function OrderTrackingPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [trackingInput, setTrackingInput] = useState(searchParams?.get('order') || '');
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (searchParams?.get('order')) {
      handleTrackOrder();
    }
  }, [searchParams]);

  const handleTrackOrder = async () => {
    if (!trackingInput.trim()) {
      setError('Please enter an order number or tracking number');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      // Try to find by order number first
      let { data: order } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(
            *,
            listings(title, shop_id, shops(shop_name))
          ),
          order_delivery(
            delivery_status,
            tracking_number,
            carrier_name,
            estimated_delivery_date,
            actual_delivery_date,
            shipped_at,
            delivered_at
          ),
          addresses:shipping_address_id(*)
        `)
        .eq('order_number', trackingInput.trim())
        .single();

      if (!order) {
        // Try to find by tracking number
        const { data: delivery } = await supabase
          .from('order_delivery')
          .select(`
            *,
            orders(
              *,
              order_items(
                *,
                listings(title, shop_id, shops(shop_name))
              ),
              addresses:shipping_address_id(*)
            )
          `)
          .eq('tracking_number', trackingInput.trim())
          .single();

        if (delivery) {
          order = delivery.orders;
          order.order_delivery = [delivery];
        }
      }

      if (!order) {
        setError('Order not found. Please check your order number or tracking number.');
        return;
      }

      // Check if user owns this order (for privacy)
      if (user && order.user_id !== user.id) {
        setError('You can only track your own orders. Please log in or check the order number.');
        return;
      }

      setOrderData(order);
    } catch (err) {
      console.error('Error tracking order:', err);
      setError('An error occurred while tracking your order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'shipped':
      case 'in_transit':
        return <Truck className="w-5 h-5 text-blue-600" />;
      case 'confirmed':
        return <Package className="w-5 h-5 text-orange-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'shipped':
      case 'in_transit':
        return 'bg-blue-100 text-blue-800';
      case 'confirmed':
        return 'bg-orange-100 text-orange-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not available';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Track Your Order</h1>
          <p className="text-gray-600">Enter your order number or tracking number to get real-time updates</p>
        </div>

        {/* Tracking Input */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  placeholder="Enter order number (e.g., SHE-12345) or tracking number"
                  className="text-lg py-3"
                  aiEnabled={false}
                />
              </div>
              <Button 
                onClick={handleTrackOrder}
                disabled={loading}
                className="px-8 py-3"
              >
                {loading ? 'Tracking...' : 'Track Order'}
              </Button>
            </div>
            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                  <span className="text-red-700">{error}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Order Details */}
        {orderData && (
          <div className="space-y-6">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">Order #{orderData.order_number}</CardTitle>
                  <Badge className={getStatusColor(orderData.order_status)}>
                    {orderData.order_status?.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Order Date</h4>
                    <p className="text-gray-600">{formatDate(orderData.created_at)}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Total Amount</h4>
                    <p className="text-gray-600">₹{orderData.total_amount}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-2">Items</h4>
                    <p className="text-gray-600">{orderData.order_items?.length || 0} items</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Delivery Status */}
            {orderData.order_delivery?.[0] && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Truck className="w-5 h-5 mr-2" />
                    Delivery Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        {getStatusIcon(orderData.order_delivery[0].delivery_status)}
                        <span className="ml-2 font-medium">
                          {orderData.order_delivery[0].delivery_status?.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <Badge className={getStatusColor(orderData.order_delivery[0].delivery_status)}>
                        {orderData.order_delivery[0].delivery_status}
                      </Badge>
                    </div>

                    {orderData.order_delivery[0].tracking_number && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Tracking Number</h4>
                        <p className="text-gray-600 font-mono bg-gray-100 p-2 rounded">
                          {orderData.order_delivery[0].tracking_number}
                        </p>
                      </div>
                    )}

                    {orderData.order_delivery[0].carrier_name && (
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Carrier</h4>
                        <p className="text-gray-600">{orderData.order_delivery[0].carrier_name}</p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {orderData.order_delivery[0].shipped_at && (
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">Shipped</h4>
                          <p className="text-gray-600">{formatDate(orderData.order_delivery[0].shipped_at)}</p>
                        </div>
                      )}
                      {orderData.order_delivery[0].estimated_delivery_date && (
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">Estimated Delivery</h4>
                          <p className="text-gray-600">{formatDate(orderData.order_delivery[0].estimated_delivery_date)}</p>
                        </div>
                      )}
                    </div>

                    {orderData.order_delivery[0].delivered_at && (
                      <div className="bg-green-50 p-4 rounded-lg">
                        <div className="flex items-center">
                          <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                          <span className="font-medium text-green-800">
                            Delivered on {formatDate(orderData.order_delivery[0].delivered_at)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Shipping Address */}
            {orderData.addresses && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="w-5 h-5 mr-2" />
                    Shipping Address
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-gray-600">
                    <p>{orderData.addresses.address_line_1}</p>
                    {orderData.addresses.address_line_2 && (
                      <p>{orderData.addresses.address_line_2}</p>
                    )}
                    <p>{orderData.addresses.city}, {orderData.addresses.state} {orderData.addresses.postal_code}</p>
                    <p>{orderData.addresses.country}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Order Items */}
            <Card>
              <CardHeader>
                <CardTitle>Order Items</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {orderData.order_items?.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <h4 className="font-medium">{item.listings?.title || item.product_title}</h4>
                        <p className="text-sm text-gray-600">
                          Sold by: {item.listings?.shops?.shop_name || 'SHEconomy'}
                        </p>
                        <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">₹{item.total_price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button variant="outline" className="flex-1" asChild>
                <Link href="/support">
                  <Phone className="w-4 h-4 mr-2" />
                  Contact Support
                </Link>
              </Button>
              {orderData.order_status === 'delivered' && (
                <Button variant="outline" className="flex-1" asChild>
                  <Link href={`/returns?order=${orderData.order_number}`}>
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Return/Exchange
                  </Link>
                </Button>
              )}
              <Button variant="outline" className="flex-1">
                <Download className="w-4 h-4 mr-2" />
                Download Invoice
              </Button>
            </div>
          </div>
        )}

        {/* Help Section */}
        <Card className="mt-8">
          <CardContent className="p-6 text-center">
            <h3 className="text-lg font-semibold mb-2">Need Help?</h3>
            <p className="text-gray-600 mb-4">
              Can't find your order or need assistance with tracking?
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="outline" asChild>
                <Link href="/support">Contact Support</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/support#contact">Live Chat</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
