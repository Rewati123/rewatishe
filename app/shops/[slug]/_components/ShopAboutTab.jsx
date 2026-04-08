"use client";

import { memo } from "react";
import { Calendar, MapPin, Shield, Package, Award, Clock, Mail, Phone, Globe, ExternalLink } from "lucide-react";

/**
 * Shop About Tab Component - Displays shop story and owner information
 */
const ShopAboutTab = memo(({ shop, products }) => {
  const memberSince = shop?.created_at
    ? new Date(shop.created_at).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "N/A";

  const totalSales = products?.reduce(
    (acc, p) => acc + (p.sold_count || 0),
    0
  ) || 0;

  // Use shop_description as the shop story/about text
  const shopDescription = shop?.shop_description || shop?.story;

  return (
    <div className="max-w-3xl space-y-8">
      {/* Shop Story/Description */}
      {shopDescription && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            About Us
          </h3>
          <p className="text-gray-700 leading-relaxed whitespace-pre-line">
            {shopDescription}
          </p>
        </div>
      )}

      {/* Shop Stats */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Shop Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoItem
            icon={Calendar}
            label="Member Since"
            value={memberSince}
          />
          <InfoItem
            icon={MapPin}
            label="Location"
            value={shop?.location || shop?.city || shop?.shop_address_id ? "View Address" : "Not specified"}
          />
          <InfoItem
            icon={Package}
            label="Total Listings"
            value={products?.length || 0}
          />
          <InfoItem
            icon={Award}
            label="Total Sales"
            value={totalSales}
          />
          {shop?.response_time && (
            <InfoItem
              icon={Clock}
              label="Response Time"
              value={shop.response_time}
            />
          )}
          {shop?.verified && (
            <InfoItem
              icon={Shield}
              label="Verification"
              value="Verified Seller"
              valueClassName="text-green-600"
            />
          )}
        </div>
      </div>

      {/* Shop Categories */}
      {shop?.shop_categories && shop.shop_categories.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Categories
          </h3>
          <div className="flex flex-wrap gap-2">
            {shop.shop_categories.map((category, index) => (
              <span
                key={index}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Shop Owner */}
      {shop?.owner && (
        <OwnerSection owner={shop.owner} />
      )}

      {/* Shop Contact Info */}
      <ShopContactInfo shop={shop} />

      {/* Shop Policies */}
      <ShopPolicies shop={shop} />
    </div>
  );
});

ShopAboutTab.displayName = "ShopAboutTab";

/**
 * Info Item Component
 */
const InfoItem = memo(({ icon: Icon, label, value, valueClassName = "" }) => (
  <div className="flex items-center gap-3">
    <div className="flex-shrink-0 w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
      <Icon className="w-5 h-5 text-gray-600" />
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className={`font-medium text-gray-900 ${valueClassName}`}>{value}</p>
    </div>
  </div>
));

InfoItem.displayName = "InfoItem";

/**
 * Owner Section Component
 */
const OwnerSection = memo(({ owner }) => (
  <div className="bg-white rounded-lg border border-gray-200 p-6">
    <h3 className="text-lg font-semibold text-gray-900 mb-4">
      Meet the Owner
    </h3>
    <div className="flex items-start gap-4">
      <img
        src={owner.avatar_url || owner.profile_image || "/placeholder.svg"}
        alt={owner.display_name || owner.full_name}
        className="w-16 h-16 rounded-full object-cover"
      />
      <div>
        <h4 className="font-medium text-gray-900">
          {owner.display_name || owner.full_name}
        </h4>
        {owner.bio && (
          <p className="text-gray-600 mt-2 leading-relaxed">{owner.bio}</p>
        )}
      </div>
    </div>
  </div>
));

OwnerSection.displayName = "OwnerSection";

/**
 * Shop Policies Component
 */
const ShopPolicies = memo(({ shop }) => {
  const hasAnyPolicy =
    shop?.shipping_policy ||
    shop?.return_policy ||
    shop?.payment_policy ||
    shop?.custom_policies;

  if (!hasAnyPolicy) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Shop Policies
      </h3>
      <div className="space-y-6">
        {shop.shipping_policy && (
          <PolicySection title="Shipping Policy" content={shop.shipping_policy} />
        )}
        {shop.return_policy && (
          <PolicySection title="Return & Exchange Policy" content={shop.return_policy} />
        )}
        {shop.payment_policy && (
          <PolicySection title="Payment Policy" content={shop.payment_policy} />
        )}
        {shop.custom_policies && (
          <PolicySection title="Additional Policies" content={shop.custom_policies} />
        )}
      </div>
    </div>
  );
});

ShopPolicies.displayName = "ShopPolicies";

/**
 * Shop Contact Info Component
 */
const ShopContactInfo = memo(({ shop }) => {
  const hasContactInfo =
    shop?.shop_email ||
    shop?.shop_phone_number ||
    shop?.website_url ||
    (shop?.social_links && Object.keys(shop.social_links).length > 0);

  if (!hasContactInfo) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Contact Information
      </h3>
      <div className="space-y-3">
        {shop.shop_email && (
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-gray-500" />
            <a
              href={`mailto:${shop.shop_email}`}
              className="text-brand hover:underline"
            >
              {shop.shop_email}
            </a>
          </div>
        )}
        {shop.shop_phone_number && (
          <div className="flex items-center gap-3">
            <Phone className="w-5 h-5 text-gray-500" />
            <a
              href={`tel:${shop.shop_phone_number}`}
              className="text-brand hover:underline"
            >
              {shop.shop_phone_number}
            </a>
          </div>
        )}
        {shop.website_url && (
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-gray-500" />
            <a
              href={shop.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand hover:underline flex items-center gap-1"
            >
              {shop.website_url.replace(/^https?:\/\//, '').split('/')[0]}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
        {shop.social_links && Object.keys(shop.social_links).length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-500 mb-3">Social Links</p>
            <div className="flex flex-wrap gap-3">
              {Object.entries(shop.social_links).map(([platform, url]) => (
                url && (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-full text-sm text-gray-700 capitalize transition-colors"
                  >
                    {platform}
                  </a>
                )
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

ShopContactInfo.displayName = "ShopContactInfo";

/**
 * Policy Section Component
 */
const PolicySection = memo(({ title, content }) => (
  <div>
    <h4 className="font-medium text-gray-900 mb-2">{title}</h4>
    <p className="text-gray-600 leading-relaxed whitespace-pre-line">
      {content}
    </p>
  </div>
));

PolicySection.displayName = "PolicySection";

export default ShopAboutTab;
