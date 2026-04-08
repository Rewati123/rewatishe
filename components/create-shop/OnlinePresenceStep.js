/**
 * Online Presence Step Component
 * Step 4 of the Create Shop wizard
 */

export default function OnlinePresenceStep({ formData, updateFormData }) {  const updateSocialMedia = (platform, value) => {
    updateFormData('social_links', {
      ...formData.social_links,
      [platform]: value
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Online Presence</h2>
        <p className="text-gray-600">Share your website and social media (all fields are optional)</p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Website URL
          </label>
          <input
            type="url"
            value={formData.website_url}
            onChange={(e) => updateFormData('website_url', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
            placeholder="https://your-website.com"
          />
          <p className="text-xs text-gray-500 mt-1">If you have an existing website, customers can visit it from your shop</p>
        </div>

        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Social Media Links</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">
                Instagram
              </label>              <input
                type="url"
                value={formData.social_links.instagram}
                onChange={(e) => updateSocialMedia('instagram', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
                placeholder="https://instagram.com/yourprofile"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">
                Facebook
              </label>              <input
                type="url"
                value={formData.social_links.facebook}
                onChange={(e) => updateSocialMedia('facebook', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
                placeholder="https://facebook.com/yourpage"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">
                Twitter
              </label>              <input
                type="url"
                value={formData.social_links.twitter}
                onChange={(e) => updateSocialMedia('twitter', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
                placeholder="https://twitter.com/yourusername"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-2">
                LinkedIn
              </label>              <input
                type="url"
                value={formData.social_links.linkedin}
                onChange={(e) => updateSocialMedia('linkedin', e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-600 focus:border-transparent"
                placeholder="https://linkedin.com/company/yourcompany"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <svg className="w-5 h-5 text-purple-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-purple-700">
              <strong>Marketing Tip:</strong> Having an active social media presence helps build trust with customers and can drive more sales to your shop.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
