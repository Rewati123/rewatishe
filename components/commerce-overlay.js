"use client";

import { useState, useEffect } from "react";
import { Filter, X } from "lucide-react";
import PhysicalProductList from "@/components/Commerce/PhyicalProduct/PhysicalProductList";
import DigitalProductList from "@/components/Commerce/DegitalProduct/DigitalProductList";
import ServiceProductList from "@/components/Commerce/Service/ServiceProductList";

const tabs = [
  "All",
  "Physical",
  "Digital",
  "Services",
  "Treading",
  "Best Seller",
];

export default function CommerceOverlay() {
  const [activeTab, setActiveTab] = useState("All");
  const [isLoading, setIsLoading] = useState(true);
  const [showFilter, setShowFilter] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => setIsLoading(false), 500);
    return () => clearTimeout(timer);
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-gray-50 w-full px-2 lg:px-4 pt-10 pb-16 flex flex-col items-center">
      {/* Tabs + Filter */}
      <div className="w-full mt-14 bg-white rounded-lg shadow-sm border border-gray-200 p-4 lg:p-6 mb-6">
        <div className="flex flex-wrap lg:flex-nowrap justify-start lg:justify-center gap-2 lg:gap-4 w-full">
          {/* Filter Button (First Item) */}
          <button
            onClick={() => setShowFilter(true)}
            className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-medium bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200 transition-colors duration-200 flex-shrink-0"
          >
            <Filter className="w-4 h-4" />
            Filter
          </button>

          {/* Tabs */}
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 rounded-full text-sm font-medium transition-all duration-200 flex-grow lg:flex-grow-0 min-w-fit ${
                activeTab === tab
                  ? "bg-pink-600 text-white shadow-lg hover:bg-pink-700"
                  : "bg-white text-gray-600 border border-gray-300 hover:bg-gray-100 hover:border-gray-400"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Product Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-3 lg:gap-4 w-full">
        {isLoading ? (
          <div className="col-span-full text-center text-gray-400 animate-pulse">
            Loading products...
          </div>
        ) : (
          <>
            {(activeTab === "All" || activeTab === "Physical") && <PhysicalProductList />}
            {(activeTab === "All" || activeTab === "Digital") && <DigitalProductList />}
            {(activeTab === "All" || activeTab === "Services") && <ServiceProductList />}
          </>
        )}
      </div>

      {/* Left Side Filter Sidebar */}
      {showFilter && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex justify-start">
          <div className="w-full sm:w-96 bg-white h-full shadow-xl p-6 relative animate-slide-in-left">
            <button
              onClick={() => setShowFilter(false)}
              className="absolute top-4 right-4 text-gray-600 hover:text-gray-800"
            >
              <X className="w-6 h-6" />
            </button>
            <h2 className="text-xl font-semibold mb-4">Filters</h2>
            {/* Filter Contents */}
            <div className="space-y-4">
              <div>
                <label className="block font-medium mb-1">Category</label>
                <select className="w-full border border-gray-300 rounded px-3 py-2">
                  <option>All</option>
                  <option>Physical</option>
                  <option>Digital</option>
                  <option>Service</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Price Range</label>
                <input
                  type="range"
                  className="w-full"
                  min={0}
                  max={10000}
                  step={100}
                />
              </div>
              <button className="mt-4 w-full bg-pink-600 text-white py-2 rounded hover:bg-pink-700">
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Animation */}
      <style jsx>{`
        @keyframes slideInLeft {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(0);
          }
        }
        .animate-slide-in-left {
          animation: slideInLeft 0.3s ease-out forwards;
        }
      `}</style>
    </div>
  );
}
