"use client"

import { useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";

const TopHeader = () => {
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("Faridabad 121002");

  const toggleDropdown = () => setShowLocationDropdown(!showLocationDropdown);

  const handleLocationSelect = (location) => {
    setSelectedLocation(location);
    setShowLocationDropdown(false);
  };
 
  return (
    <div className="w-full bg-gray-100 shadow px-3 py-1.5 flex justify-between items-center text-sm h-14 sticky top-0 z-50">
      {/* Location Dropdown */}
      <div className="relative">
        <button
          className="flex items-center gap-1 text-gray-600 font-medium"
          onClick={toggleDropdown}
        >
          <MapPin className="w-4 h-4 text-pink-600" /> {/* Location icon */}
          <span>Deliver to</span>
          <span className="text-black font-semibold">{selectedLocation}</span>
          <ChevronDown className="w-4 h-4" />
        </button>

        {showLocationDropdown && (
          <div className="absolute z-50 top-10 left-0 bg-white border shadow-lg rounded-md w-72">
            <div className="p-3 border-b text-sm font-semibold text-gray-700">Choose your location</div>
            <div className="p-3 text-xs text-gray-500 border-b">
              Select a delivery location to see product availability and delivery options
            </div>

            <div
              onClick={() => handleLocationSelect("Faridabad 121002")}
              className="p-3 hover:bg-gray-100 cursor-pointer"
            >
              <div className="font-medium">Sanjeev</div>
              <div className="text-xs text-gray-500">Faridabad, Haryana 121002</div>
              <div className="text-xs text-blue-500">Default address</div>
            </div>

            <div
              onClick={() => handleLocationSelect("Gurugram 122001")}
              className="p-3 hover:bg-gray-100 cursor-pointer"
            >
              <div className="font-medium">Office</div>
              <div className="text-xs text-gray-500">Gurugram, Haryana 122001</div>
            </div>

            <div className="p-3">
              <button className="bg-pink-600 text-white w-full py-2 rounded text-sm hover:bg-pink-700">
                Add a new address
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Language Switcher */}
      <div className="relative">
        <select className="text-gray-700 border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400">
          <option>English</option>
          <option>हिन्दी</option>
          <option>বাংলা</option>
          <option>தமிழ்</option>
        </select>
      </div>
    </div>
  );
};

export default TopHeader;
