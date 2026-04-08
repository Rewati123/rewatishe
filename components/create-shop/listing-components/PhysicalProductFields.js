"use client";

import { ATTRIBUTE_TYPE_OPTIONS } from "@/lib/utils/listing-utils";
import { Sparkles, Loader2 } from "lucide-react";
import { generateUniqueSku } from "@/lib/utils/sku-utils";
import { supabase } from "@/lib/supabase";
import { useState } from "react";

/**
 * PhysicalProductFields Component
 * Fields specific to physical product listings
 */
const PhysicalProductFields = ({
  formData,
  onFieldChange,
  validationErrors = {},
  isDisabled = false,
}) => {
  const [skuGenerating, setSkuGenerating] = useState(false);
  const [variationSkuGenerating, setVariationSkuGenerating] = useState({});

  const handleChange = (field, value) => {
    onFieldChange(field, value);
  };

  // SKU Generator for main product
  const handleGenerateSku = async () => {
    setSkuGenerating(true);
    try {
      const sku = await generateUniqueSku({
        supabaseClient: supabase,
        table: "listings",
        column: "sku",
      });
      handleChange("sku", sku);
    } catch (error) {
      console.error("Failed to generate SKU:", error);
      alert("Failed to generate SKU. Please try again.");
    } finally {
      setSkuGenerating(false);
    }
  };

  // SKU Generator for variations
  const handleGenerateVariationSku = async (index) => {
    setVariationSkuGenerating((prev) => ({ ...prev, [index]: true }));
    try {
      const sku = await generateUniqueSku({
        supabaseClient: supabase,
        table: "listing_variations",
        column: "sku",
      });
      handleVariationChange(index, "sku", sku);
    } catch (error) {
      console.error("Failed to generate variation SKU:", error);
      alert("Failed to generate SKU. Please try again.");
    } finally {
      setVariationSkuGenerating((prev) => ({ ...prev, [index]: false }));
    }
  };

  const handleDimensionsChange = (dimension, value) => {
    const currentDimensions = formData.dimensions || {};
    onFieldChange("dimensions", {
      ...currentDimensions,
      [dimension]: value,
    });
  };

  // Variations handlers
  const handleVariationChange = (index, field, value) => {
    const updated = (formData.variations || []).map((v, i) =>
      i === index ? { ...v, [field]: value } : v,
    );
    onFieldChange("variations", updated);
  };

  const handleAddVariation = () => {
    const updated = [
      ...(formData.variations || []),
      {
        variation_name: "",
        variation_value: "",
        price_adjustment: 0,
        stock: 0,
        sku: "",
        display_order: (formData.variations?.length || 0) + 1,
        is_available: true,
      },
    ];
    onFieldChange("variations", updated);
  };

  const handleRemoveVariation = (index) => {
    const updated = (formData.variations || []).filter((_, i) => i !== index);
    onFieldChange("variations", updated);
  };

  // Materials handlers
  const handleMaterialFieldChange = (index, field, value) => {
    const updated = (formData.materials || []).map((m, i) =>
      i === index ? { ...m, [field]: value } : m,
    );
    onFieldChange("materials", updated);
  };

  const handleAddMaterial = () => {
    const updated = [
      ...(formData.materials || []),
      {
        material_name: "",
        percentage: 100,
        is_primary: false,
        is_sustainable: false,
        certification: "",
      },
    ];
    onFieldChange("materials", updated);
  };

  const handleRemoveMaterial = (index) => {
    const updated = (formData.materials || []).filter((_, i) => i !== index);
    onFieldChange("materials", updated);
  };

  // Attributes handlers
  const handleAttributeChange = (index, field, value) => {
    const updated = (formData.attributes || []).map((a, i) =>
      i === index ? { ...a, [field]: value } : a,
    );
    onFieldChange("attributes", updated);
  };

  const handleAddAttribute = () => {
    const updated = [
      ...(formData.attributes || []),
      {
        attribute_name: "",
        attribute_value: "",
        attribute_type: "text",
        display_order: (formData.attributes?.length || 0) + 1,
        is_filterable: false,
      },
    ];
    onFieldChange("attributes", updated);
  };

  const handleRemoveAttribute = (index) => {
    const updated = (formData.attributes || []).filter((_, i) => i !== index);
    onFieldChange("attributes", updated);
  };

  return (
    <div className="space-y-6">
      {/* Materials Section */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800">Materials</h3>
          <button
            type="button"
            onClick={handleAddMaterial}
            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
            disabled={isDisabled}
          >
            + Add Material
          </button>
        </div>

        {validationErrors.materials && (
          <p className="text-sm text-red-600 mb-3">
            {validationErrors.materials}
          </p>
        )}

        {(formData.materials || []).length === 0 ? (
          <div className="text-center py-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">No materials added yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(formData.materials || []).map((material, idx) => (
              <div
                key={idx}
                className="border rounded-lg p-4 bg-gray-50 relative"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Material Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Organic Cotton"
                      value={material.material_name ?? ""}
                      onChange={(e) =>
                        handleMaterialFieldChange(
                          idx,
                          "material_name",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Percentage (%)
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 100"
                      value={material.percentage ?? 0}
                      onChange={(e) =>
                        handleMaterialFieldChange(
                          idx,
                          "percentage",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                      min="0"
                      max="100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Certification
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. GOTS Certified"
                      value={material.certification ?? ""}
                      onChange={(e) =>
                        handleMaterialFieldChange(
                          idx,
                          "certification",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div className="flex items-end space-x-4">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={material.is_primary || false}
                        onChange={(e) =>
                          handleMaterialFieldChange(
                            idx,
                            "is_primary",
                            e.target.checked,
                          )
                        }
                        disabled={isDisabled}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                      <label className="ml-2 block text-xs text-gray-700">
                        Primary
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={material.is_sustainable || false}
                        onChange={(e) =>
                          handleMaterialFieldChange(
                            idx,
                            "is_sustainable",
                            e.target.checked,
                          )
                        }
                        disabled={isDisabled}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                      <label className="ml-2 block text-xs text-gray-700">
                        Sustainable
                      </label>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveMaterial(idx)}
                  className="absolute top-3 right-3 text-gray-400 hover:text-red-500"
                  disabled={isDisabled}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-gray-500">
          Add all materials used in this product. Specify name, percentage, and
          certifications.
        </p>
      </div>

      {/* Variations Section */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800">
            Product Variations
          </h3>
          <button
            type="button"
            onClick={handleAddVariation}
            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            disabled={isDisabled}
          >
            + Add Variation
          </button>
        </div>

        {validationErrors.variations && (
          <p className="text-sm text-red-600 mb-3">
            {validationErrors.variations}
          </p>
        )}

        {(formData.variations || []).length === 0 ? (
          <div className="text-center py-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">No variations added yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(formData.variations || []).map((variation, idx) => (
              <div
                key={idx}
                className="border rounded-lg p-4 bg-gray-50 relative"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Variation Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Color, Size"
                      value={variation.variation_name ?? ""}
                      onChange={(e) =>
                        handleVariationChange(
                          idx,
                          "variation_name",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Value
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Red, Large"
                      value={variation.variation_value ?? ""}
                      onChange={(e) =>
                        handleVariationChange(
                          idx,
                          "variation_value",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Price Adjustment
                    </label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={variation.price_adjustment ?? 0}
                      onChange={(e) =>
                        handleVariationChange(
                          idx,
                          "price_adjustment",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Stock
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={variation.stock ?? 0}
                      onChange={(e) =>
                        handleVariationChange(
                          idx,
                          "stock",
                          parseInt(e.target.value) || 0,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      SKU
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        placeholder="Optional"
                        value={variation.sku ?? ""}
                        onChange={(e) =>
                          handleVariationChange(idx, "sku", e.target.value)
                        }
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm disabled:bg-gray-100"
                        disabled={isDisabled}
                      />
                      <button
                        type="button"
                        onClick={() => handleGenerateVariationSku(idx)}
                        disabled={isDisabled || variationSkuGenerating[idx]}
                        className="px-2 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                        title="Generate unique SKU"
                      >
                        {variationSkuGenerating[idx] ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={variation.is_available}
                        onChange={(e) =>
                          handleVariationChange(
                            idx,
                            "is_available",
                            e.target.checked,
                          )
                        }
                        disabled={isDisabled}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label className="ml-2 block text-xs text-gray-700">
                        Available
                      </label>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveVariation(idx)}
                  className="absolute top-3 right-3 text-gray-400 hover:text-red-500"
                  disabled={isDisabled}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-gray-500">
          Add product variants like color, size, etc. Each variant can have its
          own stock and pricing.
        </p>
      </div>

      {/* Attributes Section */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-800">
            Product Attributes
          </h3>
          <button
            type="button"
            onClick={handleAddAttribute}
            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
            disabled={isDisabled}
          >
            + Add Attribute
          </button>
        </div>

        {(formData.attributes || []).length === 0 ? (
          <div className="text-center py-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500">No attributes added yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(formData.attributes || []).map((attribute, idx) => (
              <div
                key={idx}
                className="border rounded-lg p-4 bg-gray-50 relative"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Attribute Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Material, Care"
                      value={attribute.attribute_name ?? ""}
                      onChange={(e) =>
                        handleAttributeChange(
                          idx,
                          "attribute_name",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Value
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 100% Cotton, Hand Wash"
                      value={attribute.attribute_value ?? ""}
                      onChange={(e) =>
                        handleAttributeChange(
                          idx,
                          "attribute_value",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">
                      Type
                    </label>
                    <select
                      value={attribute.attribute_type ?? "text"}
                      onChange={(e) =>
                        handleAttributeChange(
                          idx,
                          "attribute_type",
                          e.target.value,
                        )
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm disabled:bg-gray-100"
                      disabled={isDisabled}
                    >
                      {ATTRIBUTE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end space-x-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Display Order
                      </label>
                      <input
                        type="number"
                        value={attribute.display_order ?? idx + 1}
                        onChange={(e) =>
                          handleAttributeChange(
                            idx,
                            "display_order",
                            parseInt(e.target.value) || idx + 1,
                          )
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-green-500 focus:border-green-500 sm:text-sm disabled:bg-gray-100"
                        disabled={isDisabled}
                      />
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        checked={attribute.is_filterable || false}
                        onChange={(e) =>
                          handleAttributeChange(
                            idx,
                            "is_filterable",
                            e.target.checked,
                          )
                        }
                        disabled={isDisabled}
                        className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                      />
                      <label className="ml-2 block text-xs text-gray-700">
                        Filterable
                      </label>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveAttribute(idx)}
                  className="absolute top-3 right-3 text-gray-400 hover:text-red-500"
                  disabled={isDisabled}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-xs text-gray-500">
          Add product attributes like material, care instructions, etc. These
          help buyers understand your product.
        </p>
      </div>

      {/* SKU */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <label
          htmlFor="sku"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          SKU (Stock Keeping Unit)
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            id="sku"
            value={formData.sku || ""}
            onChange={(e) => handleChange("sku", e.target.value)}
            placeholder="Enter a unique product identifier"
            disabled={isDisabled}
            className={`flex-1 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
              validationErrors.sku
                ? "border-red-300 bg-red-50"
                : "border-gray-300"
            }`}
            maxLength={100}
          />
          <button
            type="button"
            onClick={handleGenerateSku}
            disabled={isDisabled || skuGenerating}
            className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            title="Generate unique SKU"
          >
            {skuGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Generate</span>
          </button>
        </div>
        {validationErrors.sku && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.sku}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Optional unique identifier for inventory management
        </p>
      </div>

      {/* Stock */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <label
          htmlFor="stock"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Stock Quantity
        </label>
        <input
          type="number"
          id="stock"
          value={formData.stock || 0}
          onChange={(e) => handleChange("stock", parseInt(e.target.value) || 0)}
          placeholder="Enter available stock quantity"
          disabled={isDisabled}
          min="0"
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.stock
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
        />
        {validationErrors.stock && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.stock}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Number of units available in inventory
        </p>
      </div>

      {/* Weight */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <label
          htmlFor="weight"
          className="block text-sm font-medium text-gray-700 mb-2"
        >
          Weight (kg)
        </label>
        <input
          type="number"
          id="weight"
          value={formData.weight || ""}
          onChange={(e) =>
            handleChange("weight", parseFloat(e.target.value) || null)
          }
          placeholder="Enter product weight in kilograms"
          disabled={isDisabled}
          min="0"
          step="0.01"
          className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed ${
            validationErrors.weight
              ? "border-red-300 bg-red-50"
              : "border-gray-300"
          }`}
        />
        {validationErrors.weight && (
          <p className="mt-1 text-sm text-red-600">{validationErrors.weight}</p>
        )}
        <p className="mt-1 text-sm text-gray-500">
          Product weight for shipping calculations
        </p>
      </div>

      {/* Dimensions */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Dimensions (cm)
        </label>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="length"
              className="block text-xs text-gray-600 mb-1"
            >
              Length
            </label>
            <input
              type="number"
              id="length"
              value={formData.dimensions?.length || ""}
              onChange={(e) =>
                handleDimensionsChange(
                  "length",
                  parseFloat(e.target.value) || null,
                )
              }
              placeholder="Length"
              disabled={isDisabled}
              min="0"
              step="0.1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label htmlFor="width" className="block text-xs text-gray-600 mb-1">
              Width
            </label>
            <input
              type="number"
              id="width"
              value={formData.dimensions?.width || ""}
              onChange={(e) =>
                handleDimensionsChange(
                  "width",
                  parseFloat(e.target.value) || null,
                )
              }
              placeholder="Width"
              disabled={isDisabled}
              min="0"
              step="0.1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <label
              htmlFor="height"
              className="block text-xs text-gray-600 mb-1"
            >
              Height
            </label>
            <input
              type="number"
              id="height"
              value={formData.dimensions?.height || ""}
              onChange={(e) =>
                handleDimensionsChange(
                  "height",
                  parseFloat(e.target.value) || null,
                )
              }
              placeholder="Height"
              disabled={isDisabled}
              min="0"
              step="0.1"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:cursor-not-allowed"
            />
          </div>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Product dimensions for shipping calculations (optional)
        </p>
      </div>

      {/* Shipping Required */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center">
          <input
            type="checkbox"
            id="shipping_required"
            checked={formData.shipping_required !== false}
            onChange={(e) =>
              handleChange("shipping_required", e.target.checked)
            }
            disabled={isDisabled}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded disabled:cursor-not-allowed"
          />
          <label
            htmlFor="shipping_required"
            className="ml-2 block text-sm text-gray-700"
          >
            This product requires shipping
          </label>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Uncheck if this is a pickup-only item or digital component included
          with physical product
        </p>
      </div>
    </div>
  );
};

export default PhysicalProductFields;
