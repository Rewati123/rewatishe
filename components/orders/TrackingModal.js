'use client';

import React from 'react';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Package, AlertCircle, CheckCircle, Info, Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { createTracking } from '@/lib/services/client/orders/tracking-service';
import { 
  COURIER_SLUGS, 
  validateTrackingNumber, 
  validateWithSuggestions,
  getTrackingFormat
} from '@/lib/utils/orders/trackingValidation';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

const DELIVERY_MODES = [
  { value: 'standard', label: 'Standard' },
  { value: 'express', label: 'Express' },
  { value: 'overnight', label: 'Overnight' },
  { value: 'same_day', label: 'Same Day' },
];

// Memoized Backdrop component to prevent unnecessary re-renders
const Backdrop = ({ onClick, children }) => {
  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 overflow-y-auto"
      onClick={onClick}
    >
      {children}
    </div>
  );
};

const MemoizedBackdrop = React.memo(Backdrop);

// OrderInfo component to separate this logic
const OrderInfo = ({ orderData }) => {
  if (!orderData) return null;

  return (
    <div className="mb-6 p-4 bg-muted rounded-lg">
      <h3 className="font-medium text-foreground mb-2">Order Information</h3>
      <div className="grid grid-cols-1 gap-2 text-sm text-muted-foreground">
        <div>
          <p className="font-medium">Order Number:</p>
          <p>{orderData.order_number || orderData.id}</p>
        </div>
        <div>
          <p className="font-medium">Date:</p>
          <p>{new Date(orderData.created_at).toLocaleDateString()}</p>
        </div>
        {orderData.customer_name && (
          <div>
            <p className="font-medium">Customer:</p>
            <p>{orderData.customer_name}</p>
            {orderData.customer_email && <p>{orderData.customer_email}</p>}
            {orderData.customer_phone && <p>{orderData.customer_phone}</p>}
          </div>
        )}
        {orderData.items?.length > 0 && (
          <div>
            <p className="font-medium">Items ({orderData.items.length}):</p>
            <ul className="list-disc pl-5">
              {orderData.items.map((item, index) => (
                <li key={index}>
                  {item.quantity} × {item.name} 
                  {item.sku && ` (SKU: ${item.sku})`}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

// FormatInfo component
const FormatInfo = ({ courierSlug }) => {
  const formatInfo = useMemo(() => getTrackingFormat(courierSlug), [courierSlug]);

  if (!formatInfo) return null;

  return (
    <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm">
      <div className="font-medium text-blue-800 mb-2 flex items-center">
        <Info className="h-4 w-4 mr-2" />
        {formatInfo.name} Tracking Number Format
      </div>
      <div className="mb-2">
        <span className="font-medium">Valid formats:</span>
        <ul className="list-disc pl-5 mt-1">
          {formatInfo.formats.map((format, index) => (
            <li key={index}>{format}</li>
          ))}
        </ul>
      </div>
      {formatInfo.examples && (
        <div>
          <span className="font-medium">Examples:</span>
          <ul className="list-disc pl-5 mt-1">
            {formatInfo.examples.map((example, index) => (
              <li key={index} className="font-mono">{example}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default function TrackingModal({ 
  isOpen, 
  onClose, 
  orderData, 
  onTrackingAdded, // Changed from onSuccess to onTrackingAdded to match the error
  onSuccess // Keep both for backward compatibility
}) {
  const [formData, setFormData] = useState({
    tracking_number: '',
    courier_slug: '',
    delivery_mode: 'standard',
    estimated_delivery_date: '',
    shipping_date: '',
    note: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Memoized derived state
  const validationInfo = useMemo(() => {
    if (formData.tracking_number && formData.courier_slug) {
      return validateWithSuggestions(formData.tracking_number, formData.courier_slug);
    }
    return null;
  }, [formData.tracking_number, formData.courier_slug]);

  // Log orderData only when it changes
  useEffect(() => {
    if (isOpen && orderData) {
      console.log("TrackingModal orderData:", orderData);
    }
  }, [isOpen, orderData]);

  // Scroll lock effect
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (isOpen) {
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
    } else {
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.width = '';
      }
    };
  }, [isOpen]);

  // Handlers with useCallback
  const handleInputChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (error) setError('');
  }, [error]);

  const handleCourierChange = useCallback((value) => {
    setFormData(prev => ({ ...prev, courier_slug: value }));
  }, []);

  const handleDeliveryModeChange = useCallback((value) => {
    setFormData(prev => ({ ...prev, delivery_mode: value }));
  }, []);

  const handleDateChange = useCallback((date, field) => {
    setFormData(prev => ({
      ...prev,
      [field]: date ? date.toISOString() : ""
    }));
  }, []);

  const validateForm = useCallback(() => {
    if (!formData.tracking_number.trim()) {
      setError('Tracking number is required');
      return false;
    }

    if (!formData.courier_slug) {
      setError('Please select a courier');
      return false;
    }

    if (!formData.shipping_date) {
      setError('Shipping date is required');
      return false;
    }

    if (!formData.estimated_delivery_date) {
      setError('Estimated delivery date is required');
      return false;
    }

    const validation = validateTrackingNumber(formData.tracking_number, formData.courier_slug);
    if (!validation.isValid) {
      setError(validation.message);
      return false;
    }

    return true;
  }, [formData]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const trackingData = {
        tracking_number: formData.tracking_number.trim(),
        courier_slug: formData.courier_slug,
        delivery_mode: formData.delivery_mode,
        estimated_delivery_date: formData.estimated_delivery_date,
        shipping_date: formData.shipping_date,
        note: formData.note,
        order_id: orderData?.order_id,
        order_number: orderData?.order_number,
        order_data: {
          id: orderData?.id,
          order_number: orderData?.order_number,
          customer: {
            name: orderData?.customer_name,
            email: orderData?.customer_email,
            phone: orderData?.customer_phone
          },
          shipping_address: orderData?.shipping_address || {},
          items: orderData?.items || [],
          total_amount: orderData?.total_amount,
          currency: orderData?.currency,
          created_at: orderData?.created_at,
          status: orderData?.status,
          customer_notes: orderData?.customer_notes,
          variation_details: orderData?.variation_details || {}
        }
      };

      const result = await createTracking(trackingData);

      if (result.success) {
        setSuccess('Tracking added successfully!');
        
        // Call both callbacks if they exist
        if (typeof onTrackingAdded === 'function') {
          onTrackingAdded(result.data);
        }
        if (typeof onSuccess === 'function') {
          onSuccess(result.data);
        }
        
        setTimeout(() => {
          handleClose();
        }, 2000);
      } else {
        setError(result.error || 'Failed to add tracking');
      }
    } catch (error) {
      console.error('Submit error:', error);
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [formData, orderData, validateForm, onTrackingAdded, onSuccess]);

  const handleClose = useCallback(() => {
    if (isLoading) return;
    
    setFormData({
      tracking_number: '',
      courier_slug: '',
      delivery_mode: 'standard',
      estimated_delivery_date: '',
      shipping_date: '',
      note: ''
    });
    setError('');
    setSuccess('');
    onClose();
  }, [isLoading, onClose]);

  const handleBackdropClick = useCallback((e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  }, [handleClose]);

  if (!isOpen) return null;

  return (
    <MemoizedBackdrop onClick={handleBackdropClick}>
      <div className="bg-card text-card-foreground rounded-lg shadow-xl w-full max-w-4xl max-h-[calc(100vh-4rem)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-300 flex-shrink-0">
          <div className="flex items-center space-x-3">
            <Package className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">
              Add Tracking Information
            </h2>
          </div>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Scrollable Form Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Order Info */}
              <div className="lg:col-span-1">
                <OrderInfo orderData={orderData} />
                <FormatInfo courierSlug={formData.courier_slug} />
              </div>

              {/* Right Column - Form Fields */}
              <div className="lg:col-span-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Courier Selection */}
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Courier Service *
                    </label>
                    <Select
                      value={formData.courier_slug}
                      onValueChange={handleCourierChange}
                      disabled={isLoading}
                      required
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a courier" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(COURIER_SLUGS).map(([key, value]) => (
                          <SelectItem key={key} value={value}>
                            {key.replace(/_/g, ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Delivery Mode */}
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Delivery Mode *
                    </label>
                    <Select
                      value={formData.delivery_mode}
                      onValueChange={handleDeliveryModeChange}
                      disabled={isLoading}
                      required
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select delivery mode" />
                      </SelectTrigger>
                      <SelectContent>
                        {DELIVERY_MODES.map((mode) => (
                          <SelectItem key={mode.value} value={mode.value}>
                            {mode.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Tracking Number */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Tracking Number *
                  </label>
                  <Input
                    type="text"
                    name="tracking_number"
                    value={formData.tracking_number}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    placeholder="Enter tracking number"
                    required
                  />
                  
                  {validationInfo && !validationInfo.isValid && (
                    <div className="mt-2 text-sm text-destructive">
                      {validationInfo.message}
                      {validationInfo.suggestions?.length > 0 && (
                        <ul className="mt-1 pl-5 list-disc">
                          {validationInfo.suggestions.map((suggestion, index) => (
                            <li key={index}>{suggestion}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  
                  {validationInfo?.isValid && (
                    <div className="mt-2 text-sm text-green-600 flex items-center">
                      <CheckCircle className="h-4 w-4 mr-1" />
                      {validationInfo.message}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Shipping Date */}
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Shipping Date *
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                          disabled={isLoading}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.shipping_date ? format(new Date(formData.shipping_date), 'PPP') : 'Select a date'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={formData.shipping_date ? new Date(formData.shipping_date) : undefined}
                          onSelect={(date) => handleDateChange(date, 'shipping_date')}
                          initialFocus
                          disabled={isLoading}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Estimated Delivery Date */}
                  <div className="md:col-span-1">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Estimated Delivery Date *
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                          disabled={isLoading}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {formData.estimated_delivery_date ? format(new Date(formData.estimated_delivery_date), 'PPP') : 'Select a date'}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={formData.estimated_delivery_date ? new Date(formData.estimated_delivery_date) : undefined}
                          onSelect={(date) => handleDateChange(date, 'estimated_delivery_date')}
                          initialFocus
                          disabled={isLoading}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                {/* Note */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Note
                  </label>
                  <Textarea
                    name="note"
                    value={formData.note}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    placeholder="Additional notes about the shipment"
                    className="min-h-[150px] w-full"
                  />
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center space-x-2">
                    <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                    <span className="text-sm text-red-700">{error}</span>
                  </div>
                )}

                {/* Success Message */}
                {success && (
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md flex items-center space-x-2">
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-sm text-green-700">{success}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex space-x-3 pt-4 border-t border-border">
                  <Button
                    type="button"
                    onClick={handleClose}
                    disabled={isLoading}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1"
                  >
                    {isLoading ? 'Adding...' : 'Add Tracking'}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </MemoizedBackdrop>
  );
}
