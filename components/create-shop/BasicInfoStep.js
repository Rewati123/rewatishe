/**
 * Basic Information Step Component
 * Step 1 of the Create Shop wizard
 */

import { SUPPORTED_CURRENCIES } from "@/lib/utils/shop-utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export default function BasicInfoStep({ formData, updateFormData }) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Basic Information
        </h2>
        <p className="text-gray-600">
          Let's start with the basics about your shop
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Name *
          </label>
          <Input
            type="text"
            value={formData.shop_name}
            onChange={(e) => updateFormData("shop_name", e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent text-lg"
            placeholder="Enter your Shop name"
            maxLength={100}
          />
          <p className="text-xs text-gray-500 mt-1">
            At least 2 characters required
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Description *
          </label>
          <div className="relative">
            <Textarea
              value={formData.shop_description}
              onChange={(e) =>
                updateFormData("shop_description", e.target.value)
              }
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
              placeholder="What makes your shop unique and different from others?"
              rows={4}
              maxLength={500}
            />
            {formData.shop_description.length < 100 && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800 font-medium mb-2">
                  💡 AI Suggestions:
                </p>
                <div className="space-y-1 text-sm text-blue-700">
                  <p>• Mention your specialty or unique products</p>
                  <p>• Include your target audience or customer type</p>
                  <p>• Highlight what makes you different from competitors</p>
                  <p>• Add your story or passion behind the business</p>
                </div>
              </div>
            )}
            {formData.shop_description.length >= 100 &&
              formData.shop_description.length < 250 && (
                <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-800 font-medium mb-2">
                    ✨ Great start! Consider adding:
                  </p>
                  <div className="space-y-1 text-sm text-green-700">
                    <p>• Your years of experience or expertise</p>
                    <p>• Quality guarantees or customer service promises</p>
                    <p>• Awards, certifications, or achievements</p>
                  </div>
                </div>
              )}
            {formData.shop_description.length >= 250 &&
              formData.shop_description.length < 400 && (
                <div className="mt-2 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                  <p className="text-sm text-purple-800 font-medium mb-2">
                    🎆 Almost there! You could add:
                  </p>
                  <div className="space-y-1 text-sm text-purple-700">
                    <p>• Contact information or location details</p>
                    <p>• Special offers or customer benefits</p>
                    <p>• Your commitment to quality or service</p>
                  </div>
                </div>
              )}
            {formData.shop_description.length >= 400 && (
              <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-800">
                  ⚠️ Consider keeping it concise - you have{" "}
                  {500 - formData.shop_description.length} characters left
                </p>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            At least 10 characters required ({formData.shop_description.length}
            /500)
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Shop Currency *
          </label>
          <select
            value={formData.shop_currency}
            onChange={(e) => updateFormData("shop_currency", e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
          >
            {SUPPORTED_CURRENCIES.map((currency) => (
              <option key={currency.code} value={currency.code}>
                {currency.name} ({currency.symbol})
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            This will be used for all your product pricing
          </p>
        </div>
      </div>
    </div>
  );
}
