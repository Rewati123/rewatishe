/**
 * DiscountManager Component
 * Main wrapper component that manages discount operations
 * Handles routing between list, create, edit, and detail views
 */

import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import DiscountList from './DiscountList'
import DiscountForm from './DiscountForm'
import DiscountDetails from './DiscountDetails'

export default function DiscountManager({ shopId }) {
  const [view, setView] = useState('list') // 'list' | 'create' | 'edit' | 'details'
  const [selectedDiscount, setSelectedDiscount] = useState(null)

  const handleCreate = () => {
    setSelectedDiscount(null)
    setView('create')
  }

  const handleEdit = (discount) => {
    setSelectedDiscount(discount)
    setView('edit')
  }

  const handleViewDetails = (discount) => {
    setSelectedDiscount(discount)
    setView('details')
  }

  const handleBack = () => {
    setSelectedDiscount(null)
    setView('list')
  }

  const handleSuccess = () => {
    setView('list')
    setSelectedDiscount(null)
  }

  return (
    <div className="min-h-screen ">
      <div className="mx-auto p-4">
        {/* Back Button (shown when not on list view) */}
        {view !== 'list' && (
          <button
            onClick={handleBack}
            className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Discounts
          </button>
        )}

        {/* Render appropriate view */}
        {view === 'list' && (
          <DiscountList
            shopId={shopId}
            onCreate={handleCreate}
            onEdit={handleEdit}
            onViewDetails={handleViewDetails}
          />
        )}

        {view === 'create' && (
          <DiscountForm
            shopId={shopId}
            mode="create"
            onSuccess={handleSuccess}
            onCancel={handleBack}
          />
        )}

        {view === 'edit' && selectedDiscount && (
          <DiscountForm
            shopId={shopId}
            discount={selectedDiscount}
            mode="edit"
            onSuccess={handleSuccess}
            onCancel={handleBack}
          />
        )}

        {view === 'details' && selectedDiscount && (
          <DiscountDetails
            discount={selectedDiscount}
            shopId={shopId}
            onEdit={() => handleEdit(selectedDiscount)}
            onBack={handleBack}
          />
        )}
      </div>
    </div>
  )
}