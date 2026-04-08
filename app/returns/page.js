"use client";

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  RotateCcw, Package, AlertCircle, CheckCircle, Upload, 
  ArrowLeft, Calendar, CreditCard, Truck, FileText, Camera
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';

export default function ReturnsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [step, setStep] = useState(1);
  const [orderData, setOrderData] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [returnReason, setReturnReason] = useState('');
  const [returnType, setReturnType] = useState('refund');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderInput, setOrderInput] = useState(searchParams?.get('order') || '');

  const returnReasons = [
    { value: 'damaged', label: 'Item arrived damaged', description: 'Product was damaged during shipping' },
    { value: 'defective', label: 'Item is defective', description: 'Product does not work as expected' },
    { value: 'wrong_item', label: 'Wrong item received', description: 'Received a different item than ordered' },
    { value: 'not_as_described', label: 'Not as described', description: 'Item does not match the description' },
    { value: 'size_fit', label: 'Size/fit issues', description: 'Item does not fit as expected' },
    { value: 'changed_mind', label: 'Changed my mind', description: 'No longer need the item' },
    { value: 'late_delivery', label: 'Delivered too late', description: 'Item arrived after needed date' },
    { value: 'other', label: 'Other reason', description: 'Please describe in detail below' }
  ];

  useEffect(() => {
    if (!user) {
      router.push('/auth/login?redirect=/returns');
      return;
    }
    
    if (searchParams?.get('order')) {
      loadOrderData(searchParams.get('order'));
    }
  }, [user, searchParams]);

  const loadOrderData = async (orderNumber) => {
    setLoading(true);
    setError('');
    
    try {
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(
            *,
            listings(title, slug, shop_id, shops(shop_name)),
            refunds(refund_status, refund_amount, created_at)
          ),
          order_delivery(delivery_status, delivered_at)
        `)
        .eq('order_number', orderNumber)
        .eq('user_id', user.id)
        .single();

      if (orderError || !order) {
        setError('Order not found or you do not have access to this order.');
        return;
      }

      // Check if order is eligible for returns
      const deliveredDate = order.order_delivery?.[0]?.delivered_at;
      if (!deliveredDate) {
        setError('This order has not been delivered yet. You can only return delivered items.');
        return;
      }

      const daysSinceDelivery = Math.floor((new Date() - new Date(deliveredDate)) / (1000 * 60 * 60 * 24));
      if (daysSinceDelivery > 30) {
        setError('Return window has expired. Items can only be returned within 30 days of delivery.');
        return;
      }

      setOrderData(order);
      setStep(2);
    } catch (err) {
      console.error('Error loading order:', err);
      setError('An error occurred while loading your order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleItemSelection = (itemId, checked) => {
    if (checked) {
      setSelectedItems([...selectedItems, itemId]);
    } else {
      setSelectedItems(selectedItems.filter(id => id !== itemId));
    }
  };

  const submitReturn = async () => {
    if (!selectedItems.length || !returnReason) {
      setError('Please select items and provide a reason for return.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Create refund records for selected items
      const refundPromises = selectedItems.map(async (itemId) => {
        const item = orderData.order_items.find(i => i.id === itemId);
        
        const { data: refund, error: refundError } = await supabase
          .from('refunds')
          .insert({
            order_item_id: itemId,
            refund_amount: item.total_price,
            refund_reason: returnReason,
            detailed_reason: description,
            initiated_by: user.id,
            refund_status: 'requested',
            item_refund_amount: item.total_price,
            refund_method: returnType === 'refund' ? 'original_payment' : 'store_credit'
          })
          .select()
          .single();

        if (refundError) throw refundError;
        return refund;
      });

      await Promise.all(refundPromises);

      // Update order items status if needed
      await supabase
        .from('order_items')
        .update({ item_status: 'return_requested' })
        .in('id', selectedItems);

      setStep(4); // Success step
    } catch (err) {
      console.error('Error submitting return:', err);
      setError('Failed to submit return request. Please try again or contact support.');
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <RotateCcw className="w-5 h-5 mr-2" />
          Find Your Order
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="order-input">Order Number</Label>
          <Input
            id="order-input"
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="Enter your order number (e.g., SHE-12345)"
            className="mt-1"
          />
        </div>
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          </div>
        )}

        <Button 
          onClick={() => loadOrderData(orderInput)}
          disabled={loading || !orderInput.trim()}
          className="w-full"
        >
          {loading ? 'Loading...' : 'Find Order'}
        </Button>

        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">Need help finding your order?</p>
          <Link href="/orders" className="text-brand-600 hover:underline text-sm">
            View all your orders
          </Link>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      {/* Order Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Order #{orderData.order_number}</CardTitle>
          <div className="text-sm text-gray-600">
            Delivered on {new Date(orderData.order_delivery[0].delivered_at).toLocaleDateString()}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <h3 className="font-semibold">Select items to return:</h3>
            {orderData.order_items.map((item) => {
              const hasExistingRefund = item.refunds && item.refunds.length > 0;
              const isSelected = selectedItems.includes(item.id);
              
              return (
                <div key={item.id} className="border rounded-lg p-4">
                  <div className="flex items-start space-x-4">
                    <Checkbox
                      id={`item-${item.id}`}
                      checked={isSelected}
                      onCheckedChange={(checked) => handleItemSelection(item.id, checked)}
                      disabled={hasExistingRefund}
                    />
                    <div className="flex-1">
                      <h4 className="font-medium">{item.listings?.title || item.product_title}</h4>
                      <p className="text-sm text-gray-600">
                        Sold by: {item.listings?.shops?.shop_name || 'SHEconomy'}
                      </p>
                      <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                      <p className="font-medium">₹{item.total_price}</p>
                      
                      {hasExistingRefund && (
                        <Badge variant="secondary" className="mt-2">
                          Return already requested
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                <span className="text-red-700">{error}</span>
              </div>
            </div>
          )}

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button 
              onClick={() => setStep(3)}
              disabled={selectedItems.length === 0}
            >
              Continue
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      {/* Return Details */}
      <Card>
        <CardHeader>
          <CardTitle>Return Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Return Type */}
          <div>
            <Label className="text-base font-semibold">What would you like to do?</Label>
            <RadioGroup value={returnType} onValueChange={setReturnType} className="mt-3">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="refund" id="refund" />
                <Label htmlFor="refund">Get a refund to original payment method</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="exchange" id="exchange" />
                <Label htmlFor="exchange">Exchange for a different size/color</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="store_credit" id="store_credit" />
                <Label htmlFor="store_credit">Store credit for future purchases</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Return Reason */}
          <div>
            <Label className="text-base font-semibold">Why are you returning this item?</Label>
            <RadioGroup value={returnReason} onValueChange={setReturnReason} className="mt-3">
              {returnReasons.map((reason) => (
                <div key={reason.value} className="flex items-start space-x-2">
                  <RadioGroupItem value={reason.value} id={reason.value} className="mt-1" />
                  <div>
                    <Label htmlFor={reason.value} className="font-medium">
                      {reason.label}
                    </Label>
                    <p className="text-sm text-gray-600">{reason.description}</p>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Additional Details */}
          <div>
            <Label htmlFor="description" className="text-base font-semibold">
              Additional details (optional)
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide any additional details about the return..."
              className="mt-2"
              rows={4}
            />
          </div>

          {/* Upload Photos */}
          <div>
            <Label className="text-base font-semibold">Upload photos (optional)</Label>
            <div className="mt-2 border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <Camera className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-2">
                Photos help us process your return faster
              </p>
              <Button variant="outline" size="sm">
                <Upload className="w-4 h-4 mr-2" />
                Choose Photos
              </Button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                <span className="text-red-700">{error}</span>
              </div>
            </div>
          )}

          <div className="flex justify-between">
            <Button variant="outline" onClick={() => setStep(2)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button 
              onClick={submitReturn}
              disabled={loading || !returnReason}
            >
              {loading ? 'Submitting...' : 'Submit Return Request'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderStep4 = () => (
    <Card>
      <CardContent className="p-8 text-center">
        <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Return Request Submitted</h2>
        <p className="text-gray-600 mb-6">
          Your return request has been successfully submitted. We'll review it and get back to you within 24 hours.
        </p>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-blue-900 mb-2">Next Steps:</h3>
          <ul className="text-sm text-blue-800 text-left space-y-1">
            <li>• We'll email you a return shipping label</li>
            <li>• Pack the items securely in original packaging</li>
            <li>• Drop off at any authorized shipping location</li>
            <li>• Track your return status in your account</li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild>
            <Link href="/orders">View Your Orders</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/support">Contact Support</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-bold mb-4">Login Required</h2>
            <p className="text-gray-600 mb-4">
              Please log in to access returns and refunds.
            </p>
            <Button asChild className="w-full">
              <Link href="/auth/login?redirect=/returns">Login</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Returns & Refunds</h1>
          <p className="text-gray-600">
            Easy returns within 30 days of delivery. We'll guide you through the process.
          </p>
        </div>

        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[1, 2, 3, 4].map((stepNumber) => (
              <div key={stepNumber} className="flex items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  step >= stepNumber ? 'bg-brand-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {stepNumber}
                </div>
                {stepNumber < 4 && (
                  <div className={`w-12 h-0.5 ${
                    step > stepNumber ? 'bg-brand-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-center space-x-8 mt-2">
            <span className="text-xs text-gray-600">Find Order</span>
            <span className="text-xs text-gray-600">Select Items</span>
            <span className="text-xs text-gray-600">Return Details</span>
            <span className="text-xs text-gray-600">Confirmation</span>
          </div>
        </div>

        {/* Step Content */}
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}

        {/* Return Policy */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Return Policy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-gray-600 space-y-2">
              <p>• Items can be returned within 30 days of delivery</p>
              <p>• Items must be in original condition with tags attached</p>
              <p>• Free return shipping for defective or incorrect items</p>
              <p>• Refunds processed within 5-7 business days after we receive the item</p>
              <p>• Some items like personalized products cannot be returned</p>
            </div>
            <div className="mt-4">
              <Link href="/help/returns" className="text-brand-600 hover:underline text-sm">
                Read full return policy
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
