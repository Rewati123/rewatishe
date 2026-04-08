// components/ReadyToShipButton.js
'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Truck, Package } from 'lucide-react';
import TrackingModal from './TrackingModal';

/**
 * Button component that triggers the tracking modal
 * @param {Object} props - Component props
 * @param {Object} props.orderData - Order data to associate with tracking
 * @param {Function} props.onTrackingAdded - Callback when tracking is added
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.disabled - Whether the button is disabled
 */
export default function ReadyToShipButton({ 
  orderData, 
  onTrackingAdded, 
  className = '', 
  disabled = false 
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  /**
   * Handles opening the tracking modal
   */
  const handleOpenModal = () => {
    if (disabled) return;
    setIsModalOpen(true);
  };

  /**
   * Handles closing the tracking modal
   */
  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  /**
   * Handles successful tracking addition
   * @param {Object} trackingData - The created tracking data
   */
  const handleTrackingSuccess = (trackingData) => {
    onTrackingAdded?.(trackingData);
    setIsModalOpen(false);
  };

  return (
    <>
      <button
        onClick={handleOpenModal}
        disabled={disabled}
        className={`
          inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md
          text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 
          focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors
          ${className}
        `}
      >
        <Truck className="h-4 w-4 mr-2" />
        Ready to Ship
      </button>

      {/* Render modal in a portal to avoid dropdown positioning issues */}
      {isModalOpen && typeof document !== 'undefined' && 
        createPortal(
          <TrackingModal
            isOpen={isModalOpen}
            onClose={handleCloseModal}
            orderData={orderData}
           onTrackingAdded={handleTrackingSuccess}
          />,
          document.body
        )
      }
    </>
  );
}