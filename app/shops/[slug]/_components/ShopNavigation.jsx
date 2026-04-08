"use client";

import { memo } from "react";

/**
 * Shop Navigation Tabs Component
 */
const ShopNavigation = memo(({
  activeTab,
  onTabChange,
  itemsCount,
  reviewsCount,
}) => {
  const tabs = [
    { id: "items", label: `All items (${itemsCount})` },
    { id: "reviews", label: `Reviews (${reviewsCount})` },
    { id: "about", label: "About" },
  ];

  return (
    <div className="bg-white sticky top-0 z-10 border-b">
      <div className="w-full px-4 lg:px-8">
        <nav className="flex">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`py-4 px-6 font-medium capitalize relative transition-colors ${
                activeTab === tab.id
                  ? "text-black border-b-2 border-black"
                  : "text-gray-600 hover:text-black"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
});

ShopNavigation.displayName = "ShopNavigation";

export default ShopNavigation;
