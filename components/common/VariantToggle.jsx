"use client";

import { ShoppingBag, Users } from 'lucide-react';

export default function VariantToggle({ activeVariant, onVariantChange }) {
  return (
    <div className="flex bg-gray-100 rounded-lg p-1 mb-6">
      <button
        onClick={() => onVariantChange('products')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-md transition-colors ${
          activeVariant === 'products'
            ? 'bg-white text-brand shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        <ShoppingBag className="w-4 h-4" />
        Products
      </button>
      <button
        onClick={() => onVariantChange('services')}
        className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-md transition-colors ${
          activeVariant === 'services'
            ? 'bg-white text-brand shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        <Users className="w-4 h-4" />
        Services
      </button>
    </div>
  );
}