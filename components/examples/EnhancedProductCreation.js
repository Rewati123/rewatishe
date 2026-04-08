/**
 * =====================================================================================
 * ENHANCED PRODUCT CREATION WITH CONTENT MODERATION
 * =====================================================================================
 * Example integration of content moderation into product creation workflow
 * Shows real-time validation and user guidance
 * =====================================================================================
 */

'use client';

import React, { useState, useCallback } from 'react';
import { useContentModeration } from '@/hooks/useContentModeration';
import { 
  ModerationIndicator, 
  ModeratedTextInput, 
  ModeratedTextArea,
  ProhibitedCategoriesGuide,
  ModerationSummary 
} from '@/components/content-moderation/ModerationComponents';
import { toast } from 'sonner';
import { AlertTriangle, CheckCircle, Info, Shield } from 'lucide-react';

const EnhancedProductCreation = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    tags: [],
    specifications: {},
    price: '',
    location: ''
  });

  const [showGuidelines, setShowGuidelines] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Content moderation for the entire product
  const { 
    checkContent, 
    isChecking, 
    isAllowed, 
    violations, 
    canPublish, 
    getViolationGuidance,
    reset: resetModeration 
  } = useContentModeration({
    autoCheck: false,
    showToasts: true,
    strictMode: true
  });

  // Handle form field changes
  const handleFieldChange = useCallback((field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }, []);

  // Handle tag input
  const handleTagsChange = useCallback((tagsString) => {
    const tags = tagsString.split(',').map(tag => tag.trim()).filter(Boolean);
    setFormData(prev => ({
      ...prev,
      tags
    }));
  }, []);

  // Validate entire product before submission
  const validateProduct = useCallback(async () => {
    const productData = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      tags: formData.tags,
      specifications: formData.specifications
    };

    const result = await checkContent(productData, 'product');
    return result;
  }, [formData, checkContent]);

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate content first
      const moderationResult = await validateProduct();
      
      if (!moderationResult.isAllowed) {
        toast.error('Cannot publish product due to policy violations');
        setIsSubmitting(false);
        return;
      }

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success('Product created successfully!');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        category: '',
        tags: [],
        specifications: {},
        price: '',
        location: ''
      });
      resetModeration();
      
    } catch (error) {
      console.error('Product creation error:', error);
      toast.error('Failed to create product');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Check if form can be submitted
  const canSubmit = formData.title && formData.description && formData.category && canPublish && !isSubmitting;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Create New Product</h1>
          <p className="text-gray-600">All content is automatically screened for compliance with platform guidelines.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Product Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Product Title *
            </label>
            <ModeratedTextInput
              value={formData.title}
              onChange={(e) => handleFieldChange('title', e.target.value)}
              contentType="product"
              placeholder="Enter a clear, descriptive product title"
              className="text-lg"
              required
            />
          </div>

          {/* Product Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Product Description *
            </label>
            <ModeratedTextArea
              value={formData.description}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              contentType="product"
              placeholder="Describe your product in detail, including features, benefits, and specifications"
              rows={6}
              required
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <select
              value={formData.category}
              onChange={(e) => handleFieldChange('category', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select a category</option>
              <option value="fashion">Fashion & Accessories</option>
              <option value="beauty">Beauty & Personal Care</option>
              <option value="home">Home & Garden</option>
              <option value="electronics">Electronics</option>
              <option value="books">Books & Media</option>
              <option value="crafts">Arts & Crafts</option>
              <option value="food">Food & Beverages</option>
              <option value="services">Professional Services</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tags
            </label>
            <ModeratedTextInput
              value={formData.tags.join(', ')}
              onChange={(e) => handleTagsChange(e.target.value)}
              contentType="product"
              placeholder="Enter tags separated by commas (e.g., handmade, organic, vintage)"
            />
            <p className="mt-1 text-xs text-gray-500">
              Tags help customers find your product. Use relevant keywords.
            </p>
          </div>

          {/* Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Price *
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => handleFieldChange('price', e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
                required
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => handleFieldChange('location', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="City, State/Province, Country"
            />
          </div>

          {/* Content Guidelines Toggle */}
          <div className="border-t border-gray-200 pt-6">
            <button
              type="button"
              onClick={() => setShowGuidelines(!showGuidelines)}
              className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
            >
              <Info className="w-4 h-4" />
              {showGuidelines ? 'Hide' : 'Show'} Content Guidelines
            </button>
          </div>

          {/* Guidelines */}
          {showGuidelines && (
            <ProhibitedCategoriesGuide 
              searchable={true}
              collapsible={false}
              className="mt-4"
            />
          )}

          {/* Content Validation Status */}
          {(formData.title || formData.description) && (
            <div className="bg-gray-50 p-4 rounded-md">
              <h3 className="text-sm font-medium text-gray-900 mb-2 flex items-center gap-2">
                <Shield className="w-4 h-4" />
                Content Validation Status
              </h3>
              
              {isChecking && (
                <div className="flex items-center gap-2 text-blue-600">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm">Checking content for compliance...</span>
                </div>
              )}
              
              {!isChecking && isAllowed && (
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-sm">Content approved for publication</span>
                </div>
              )}
              
              {!isChecking && !isAllowed && violations.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-sm font-medium">Content requires attention</span>
                  </div>
                  {getViolationGuidance()?.map((guidance, index) => (
                    <div key={index} className="text-sm text-red-700 bg-red-50 p-2 rounded border-l-4 border-red-400">
                      <strong>{guidance.category}:</strong> {guidance.guidance}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => {
                setFormData({
                  title: '',
                  description: '',
                  category: '',
                  tags: [],
                  specifications: {},
                  price: '',
                  location: ''
                });
                resetModeration();
              }}
              className="px-6 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
            >
              Reset
            </button>
            
            <button
              type="button"
              onClick={validateProduct}
              disabled={!formData.title || !formData.description || isChecking}
              className="px-6 py-2 text-blue-700 bg-blue-100 rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isChecking ? 'Checking...' : 'Validate Content'}
            </button>
            
            <button
              type="submit"
              disabled={!canSubmit}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSubmitting && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
              {isSubmitting ? 'Creating...' : 'Create Product'}
            </button>
          </div>
        </form>
      </div>

      {/* Help Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-blue-900 mb-2">Tips for Success</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Use clear, descriptive titles that accurately represent your product</li>
          <li>• Provide detailed descriptions to help customers make informed decisions</li>
          <li>• Choose appropriate categories and tags for better discoverability</li>
          <li>• Ensure all content complies with platform guidelines</li>
          <li>• High-quality images and honest descriptions build trust with customers</li>
        </ul>
      </div>
    </div>
  );
};

export default EnhancedProductCreation;