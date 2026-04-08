"use client";

import { CheckCircle, Package, Truck, Home } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';

export default function CheckoutSuccessPage() {
  const [orderNumber, setOrderNumber] = useState('ORDER-XXX');

  // Generate order number on client-side to prevent hydration mismatch
  useEffect(() => {
    setOrderNumber(Math.random().toString(36).substr(2, 9).toUpperCase());
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-lg p-8 text-center shadow-lg">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Placed Successfully!</h1>
          <p className="text-gray-600 mb-6">Thank you for your purchase. Your order has been confirmed.</p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-1">Order Number</p>
            <p className="font-mono font-semibold text-lg">{orderNumber}</p>
          </div>
          
          <div className="space-y-3 mb-8">
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Package className="w-4 h-4" />
              <span>Order confirmation sent to your email</span>
            </div>
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <Truck className="w-4 h-4" />
              <span>Estimated delivery: 3-5 business days</span>
            </div>
          </div>
          
          <div className="space-y-3">
            <Link
              href="/"
              className="w-full bg-brand text-white py-3 px-6 rounded-lg hover:bg-brand-600 font-medium block"
            >
              Continue Shopping
            </Link>
            <Link
              href="/"
              className="w-full border border-gray-300 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-50 font-medium flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
