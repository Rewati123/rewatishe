'use client'

import React from 'react'
import { CheckCircle, X, ArrowRight, Eye } from 'lucide-react'

/**
 * ListingSuccessModal Component
 * Shows success message with action options after listing creation
 */
const ListingSuccessModal = ({ 
  isOpen, 
  onClose, 
  listing = null,
  shopId = null,
  onViewListing = null,
  onViewShop = null,
  onCreateAnother = null
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Listing Created Successfully!
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="mb-6">
          <p className="text-gray-600 mb-4">
            Your listing "{listing?.title || 'New Listing'}" has been created and is now live on your shop.
          </p>
          
          {listing?.listing_status === 'draft' && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                This listing was saved as a draft. You can publish it later from your shop dashboard.
              </p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-3">
          {listing && onViewListing && (
            <button
              onClick={() => onViewListing(listing)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Eye className="w-4 h-4" />
              <span>View Listing</span>
            </button>
          )}

          {shopId && onViewShop && (
            <button
              onClick={() => onViewShop(shopId)}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>Go to Shop Dashboard</span>
            </button>
          )}

          {onCreateAnother && (
            <button
              onClick={onCreateAnother}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 text-blue-600 hover:text-blue-800 transition-colors"
            >
              <span>Create Another Listing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ListingSuccessModal
