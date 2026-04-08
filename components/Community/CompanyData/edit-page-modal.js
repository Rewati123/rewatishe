"use client";
import React, { useState, useEffect } from "react";
import { 
  X, 
  Building, 
  Crown, 
  Globe, 
  Star, 
  Users, 
  MapPin,
  Briefcase,
  Award,
  Languages,
  Check,
  Plus,
  Trash2,
  Upload,
  Edit3,
  ChevronLeft,
  Menu
} from "lucide-react";

const EditPageModal = ({ isOpen, onClose, company, onUpdate }) => {
  const [activeSection, setActiveSection] = useState("page-info");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    tagline: "",
    linkedin_url: "",
    website: "",
    industry: "",
    company_size: "",
    founded_year: "",
    description: "",
    locations: [],
    commitments: []
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(() => {
    if (company) {
      setFormData({
        name: company.name || "",
        tagline: company.tagline || "",
        linkedin_url: company.linkedin_url || "",
        website: company.website || "",
        industry: company.industry || "",
        company_size: company.company_size || "",
        founded_year: company.founded_year || "",
        description: company.description || "",
        locations: company.locations || [],
        commitments: company.commitments || []
      });
      setLogoPreview(company.logo_url || "");
    }
  }, [company]);

  // Close mobile menu when section changes
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsMobileMenuOpen(false);
    }
  }, [activeSection]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      const previewUrl = URL.createObjectURL(file);
      setLogoPreview(previewUrl);
    }
  };

  const addLocation = () => {
    setFormData(prev => ({
      ...prev,
      locations: [...prev.locations, { city: "", country: "", type: "office" }]
    }));
  };

  const updateLocation = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      locations: prev.locations.map((loc, i) => 
        i === index ? { ...loc, [field]: value } : loc
      )
    }));
  };

  const removeLocation = (index) => {
    setFormData(prev => ({
      ...prev,
      locations: prev.locations.filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    try {
      console.log("Saving company data:", formData);
      
      if (onUpdate) {
        onUpdate(formData);
      }
      
      onClose();
    } catch (error) {
      console.error("Error updating company:", error);
    }
  };

  if (!isOpen) return null;

  const sections = [
    { id: "page-info", label: "Page info", icon: Building },
    { id: "about", label: "About", icon: Users },
    { id: "details", label: "Details", icon: Briefcase },
    { id: "workplace", label: "Workplace", icon: Award },
    { id: "commitments", label: "Commitments", icon: Star },
    { id: "locations", label: "Locations", icon: MapPin },
    { id: "languages", label: "Manage languages", icon: Languages }
  ];

  const currentSection = sections.find(s => s.id === activeSection);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-0 md:p-4">
      <div className="bg-white w-full h-full md:max-w-6xl md:h-[90vh] md:rounded-lg flex flex-col">
        {/* Header - Mobile & Desktop */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center space-x-3">
            {/* Mobile Back Button */}
            <button 
              onClick={() => {
                if (isMobileMenuOpen) {
                  setIsMobileMenuOpen(false);
                } else if (typeof window !== "undefined" && window.innerWidth < 768) {
                  onClose();
                } else {
                  onClose();
                }
              }}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors md:hidden"
            >
              <ChevronLeft className="w-5 h-5 text-gray-500" />
            </button>

            {/* Mobile Menu Button */}
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors md:hidden"
            >
              <Menu className="w-5 h-5 text-gray-500" />
            </button>

            <div>
              <h2 className="text-lg font-semibold text-gray-900">Edit Page</h2>
              <p className="text-sm text-gray-600 hidden md:block">
                Manage your company page information
              </p>
              <p className="text-sm text-gray-600 md:hidden">
                {currentSection?.label}
              </p>
            </div>
          </div>
          
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Mobile Menu Overlay */}
          {isMobileMenuOpen && (
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          {/* Sidebar Navigation - Hidden on mobile when not active */}
          <div className={`
            ${isMobileMenuOpen ? 'fixed inset-y-0 left-0 w-64 z-50' : 'hidden'}
            md:relative md:block w-64 border-r border-gray-200 bg-gray-50 flex-shrink-0 overflow-y-auto
          `}>
            <div className="p-4 border-b border-gray-200 md:hidden">
              <h3 className="text-lg font-semibold text-gray-900">Sections</h3>
            </div>
            <nav className="p-4 space-y-1">
              {sections.map((section) => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full flex items-center px-3 py-3 text-sm rounded-md transition-colors ${
                      activeSection === section.id 
                        ? "bg-white text-blue-700 font-medium shadow-sm border border-gray-200" 
                        : "text-gray-700 hover:bg-white hover:text-gray-900"
                    }`}
                  >
                    <Icon className="w-4 h-4 mr-3 flex-shrink-0" />
                    <span className="text-left">{section.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            {activeSection === "page-info" && (
              <PageInfoSection 
                formData={formData}
                logoPreview={logoPreview}
                onInputChange={handleInputChange}
                onLogoChange={handleLogoChange}
              />
            )}

            {activeSection === "about" && (
              <AboutSection 
                formData={formData}
                onInputChange={handleInputChange}
              />
            )}

            {activeSection === "locations" && (
              <LocationsSection 
                locations={formData.locations}
                onAddLocation={addLocation}
                onUpdateLocation={updateLocation}
                onRemoveLocation={removeLocation}
              />
            )}

            {/* Add other sections as needed */}
            {activeSection !== "page-info" && activeSection !== "about" && activeSection !== "locations" && (
              <div className="text-center py-8 md:py-12">
                <Building className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mx-auto mb-3" />
                <h3 className="text-base md:text-lg font-semibold text-gray-900 mb-2">
                  {sections.find(s => s.id === activeSection)?.label} Section
                </h3>
                <p className="text-gray-600 text-sm">This section is coming soon.</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer - Sticky on mobile */}
        <div className="flex flex-col space-y-3 md:space-y-0 md:flex-row md:justify-between md:items-center p-4 border-t border-gray-200 bg-white sticky bottom-0 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-3 md:py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors text-center"
          >
            Cancel
          </button>
          <div className="flex flex-col space-y-2 md:space-y-0 md:flex-row md:space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-3 md:py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors text-center"
            >
              Save as draft
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-3 md:py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors text-center"
            >
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Page Info Section Component - Mobile Optimized
const PageInfoSection = ({ formData, logoPreview, onInputChange, onLogoChange }) => {
  return (
    <div className="space-y-6">
      <div className="md:hidden">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">Page info</h3>
        <p className="text-sm text-gray-600">* indicates required</p>
      </div>

      <div className="hidden md:block">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Page info</h3>
        <p className="text-sm text-gray-600 mb-4">* indicates required</p>
      </div>

      {/* Logo Upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Logo</label>
        <div className="flex flex-col space-y-4 md:flex-row md:items-center md:space-y-0 md:space-x-4">
          <div className="w-16 h-16 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
            {logoPreview ? (
              <img 
                src={logoPreview} 
                alt="Company logo" 
                className="w-full h-full object-cover"
              />
            ) : (
              <Building className="w-6 h-6 text-gray-400" />
            )}
          </div>
          <div className="flex-1">
            <input
              type="file"
              id="logo-upload"
              accept="image/*"
              onChange={onLogoChange}
              className="hidden"
            />
            <label
              htmlFor="logo-upload"
              className="cursor-pointer px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors inline-flex items-center w-full md:w-auto justify-center"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload logo
            </label>
            <p className="text-xs text-gray-500 mt-1 text-center md:text-left">Recommended: 300x300 pixels</p>
          </div>
        </div>
      </div>

      {/* Name */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => onInputChange("name", e.target.value)}
          maxLength={100}
          className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
          placeholder="Enter company name"
        />
        <div className="flex justify-between mt-1">
          <p className="text-xs text-gray-500">Company name</p>
          <p className="text-xs text-gray-500">{formData.name.length}/100</p>
        </div>
      </div>

      {/* LinkedIn URL */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          LinkedIn public URL <span className="text-red-500">*</span> 😊
        </label>
        <div className="flex items-center">
          <span className="px-3 py-3 md:py-2 bg-gray-100 border border-r-0 border-gray-300 rounded-l-md text-gray-600 text-sm whitespace-nowrap">
            linkedin.com/company/
          </span>
          <input
            type="text"
            value={formData.linkedin_url}
            onChange={(e) => onInputChange("linkedin_url", e.target.value)}
            className="flex-1 px-3 py-3 md:py-2 border border-gray-300 rounded-r-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
            placeholder="your-company"
          />
        </div>
      </div>

      {/* Tagline */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Tagline
        </label>
        <textarea
          value={formData.tagline}
          onChange={(e) => onInputChange("tagline", e.target.value)}
          maxLength={120}
          rows={3}
          className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm resize-none"
          placeholder="Add your slogan or mission statement"
        />
        <div className="flex justify-between mt-1">
          <p className="text-xs text-gray-500">Company tagline</p>
          <p className="text-xs text-gray-500">{formData.tagline.length}/120</p>
        </div>
      </div>

      {/* Premium Banner */}
      <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Crown className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-semibold text-purple-900 text-sm mb-1">PREMIUM</h4>
            <p className="text-purple-700 text-sm mb-2">
              Get 7.5x more Page engagement on average
            </p>
            <p className="text-purple-600 text-xs">
              Showcase client testimonials, convert more clients with a custom call-to-action, 
              and unlock powerful features to grow your business.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// About Section Component - Mobile Optimized
const AboutSection = ({ formData, onInputChange }) => {
  return (
    <div className="space-y-6">
      <div className="md:hidden">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">About</h3>
        <p className="text-sm text-gray-600">Tell people about your company</p>
      </div>

      <div className="hidden md:block">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">About</h3>
        <p className="text-sm text-gray-600">Tell people about your company</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Description
        </label>
        <textarea
          value={formData.description}
          onChange={(e) => onInputChange("description", e.target.value)}
          rows={6}
          className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm resize-none"
          placeholder="Describe your company, mission, values, and what makes you unique..."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Industry
          </label>
          <input
            type="text"
            value={formData.industry}
            onChange={(e) => onInputChange("industry", e.target.value)}
            className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
            placeholder="e.g., Technology, Healthcare"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Company Size
          </label>
          <select
            value={formData.company_size}
            onChange={(e) => onInputChange("company_size", e.target.value)}
            className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
          >
            <option value="">Select size</option>
            <option value="1-10">1-10 employees</option>
            <option value="11-50">11-50 employees</option>
            <option value="51-200">51-200 employees</option>
            <option value="201-500">201-500 employees</option>
            <option value="501-1000">501-1000 employees</option>
            <option value="1001-5000">1001-5000 employees</option>
            <option value="5001+">5001+ employees</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Website
        </label>
        <input
          type="url"
          value={formData.website}
          onChange={(e) => onInputChange("website", e.target.value)}
          className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
          placeholder="https://example.com"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Founded Year
        </label>
        <input
          type="number"
          value={formData.founded_year}
          onChange={(e) => onInputChange("founded_year", e.target.value)}
          min="1900"
          max={new Date().getFullYear()}
          className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
          placeholder="2020"
        />
      </div>
    </div>
  );
};

// Locations Section Component - Mobile Optimized
const LocationsSection = ({ locations, onAddLocation, onUpdateLocation, onRemoveLocation }) => {
  return (
    <div className="space-y-6">
      <div className="md:hidden">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">Locations</h3>
        <p className="text-sm text-gray-600">Add your company offices and locations</p>
      </div>

      <div className="hidden md:block">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Locations</h3>
        <p className="text-sm text-gray-600">Add your company offices and locations</p>
      </div>

      <div className="space-y-4">
        {locations.map((location, index) => (
          <div key={index} className="flex flex-col space-y-4 md:flex-row md:items-start md:space-y-0 md:space-x-4 p-4 border border-gray-200 rounded-lg">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                <input
                  type="text"
                  value={location.city}
                  onChange={(e) => onUpdateLocation(index, "city", e.target.value)}
                  className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
                  placeholder="City name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Country</label>
                <input
                  type="text"
                  value={location.country}
                  onChange={(e) => onUpdateLocation(index, "country", e.target.value)}
                  className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
                  placeholder="Country name"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <select
                  value={location.type}
                  onChange={(e) => onUpdateLocation(index, "type", e.target.value)}
                  className="w-full px-3 py-3 md:py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-base md:text-sm"
                >
                  <option value="office">Office</option>
                  <option value="headquarters">Headquarters</option>
                  <option value="remote">Remote</option>
                </select>
              </div>
            </div>
            <button
              onClick={() => onRemoveLocation(index)}
              className="p-3 md:p-2 text-gray-400 hover:text-red-500 transition-colors self-center md:self-start"
            >
              <Trash2 className="w-5 h-5 md:w-4 md:h-4" />
            </button>
          </div>
        ))}

        <button
          onClick={onAddLocation}
          className="w-full p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors text-gray-600 hover:text-gray-700 flex items-center justify-center text-base md:text-sm"
        >
          <Plus className="w-5 h-5 md:w-4 md:h-4 mr-2" />
          Add Location
        </button>
      </div>
    </div>
  );
};

export default EditPageModal;