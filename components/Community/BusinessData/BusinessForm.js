"use client";
import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

const BusinessForm = ({ pageCategory = "Company" }) => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: "",
    linkedinAddress: "",
    website: "",
    industry: "",
    size: "",
    type: "",
    logo: null,
    tagline: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [institutions, setInstitutions] = useState([]);
  const [logoPreview, setLogoPreview] = useState(null);
  const [usePlaceholderLogo, setUsePlaceholderLogo] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [nameError, setNameError] = useState("");
  // Dynamic heading based on pageCategory
  const getHeading = () => {
    switch(pageCategory) {
      case "Company":
        return "Create a Company Page";
      case "Educational Institution":
        return "Create an Educational Institution Page";
      case "Showcase":
        return "Create a Showcase Page";
      default:
        return "Create a Community Page";
    }
  };

  // Get current user
  useEffect(() => {
    fetchCurrentUser();
  }, []);

  // Fetch existing pages for current user based on pageCategory
  useEffect(() => {
    if (currentUser) {
      fetchUserInstitutions();
    }
  }, [pageCategory, currentUser]);

  const fetchCurrentUser = async () => {
    try {
      setLoadingUser(true);
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error) {
        console.error("Error fetching user:", error.message);
        setCurrentUser(null);
      } else {
        setCurrentUser(user);
      }
    } catch (error) {
      console.error("Error fetching user:", error.message);
      setCurrentUser(null);
    } finally {
      setLoadingUser(false);
    }
  };

  const fetchUserInstitutions = async () => {
    try {
      if (!currentUser) {
        setInstitutions([]);
        return;
      }

      let query = supabase
        .from("companypages")
        .select("*")
        .eq('created_by', currentUser.id) // Filter by user ID
        .order("created_at", { ascending: false });

      if (pageCategory) {
        query = query.eq('page_category', pageCategory);
      }

      const { data, error } = await query;

      if (error) throw error;
      setInstitutions(data || []);
    } catch (error) {
      console.error("Error fetching user's companypages:", error.message);
      setInstitutions([]);
    }
  };

 const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === "name") {
      // Validate that the first letter is capital
      if (value.length > 0) {
        const firstChar = value.charAt(0);
        if (firstChar !== firstChar.toUpperCase()) {
          setNameError("First letter must be capital");
        } else {
          setNameError("");
        }
      } else {
        setNameError("");
      }
   
      
      // Without auto-capitalization
      setFormData((prev) => ({ ...prev, [name]: value }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
      const maxSize = 5 * 1024 * 1024;

      if (!validTypes.includes(file.type)) {
        setSubmitMessage("❌ Please select a valid image file (JPEG, PNG, GIF, WEBP)");
        return;
      }

      if (file.size > maxSize) {
        setSubmitMessage("❌ File size too large. Maximum size is 5MB");
        return;
      }

      setFormData((prev) => ({ ...prev, logo: file }));
      setUsePlaceholderLogo(false);

      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if user is logged in
    if (!currentUser) {
      setSubmitMessage("❌ Please login to create a page");
      router.push('/login'); // Redirect to login page
      return;
    }
  // Validate name field
    if (formData.name.trim().length > 0) {
      const firstChar = formData.name.trim().charAt(0);
      if (firstChar !== firstChar.toUpperCase()) {
        setNameError("First letter must be capital");
        setSubmitMessage("❌ Please fix the name field: First letter must be capital");
        return;
      }
    }
    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      if (!formData.name.trim()) {
        throw new Error("Institution name is required");
      }
      if (!formData.linkedinAddress.trim()) {
        throw new Error("LinkedIn address is required");
      }

      let logoUrl = null;

      if (formData.logo && !usePlaceholderLogo) {
        const fileExt = formData.logo.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 15)}.${fileExt}`;
        const filePath = `logos/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("companypages-logos")
          .upload(filePath, formData.logo);

        if (uploadError) {
          setSubmitMessage("⚠️ Logo upload failed. Using placeholder logo instead.");
          setUsePlaceholderLogo(true);
          logoUrl = "/placeholder-logo.png";
        } else {
          const { data: urlData } = supabase.storage
            .from("companypages-logos")
            .getPublicUrl(filePath);
          logoUrl = urlData.publicUrl;
        }
      } else if (usePlaceholderLogo || !formData.logo) {
        logoUrl = "/placeholder-logo.png";
      }

      const { data, error } = await supabase
        .from("companypages")
        .insert([
          {
            name: formData.name.trim(),
            linkedin_address: formData.linkedinAddress.trim(),
            website: formData.website.trim() || null,
            industry: formData.industry,
            size: formData.size,
            type: formData.type,
            logo_url: logoUrl,
            tagline: formData.tagline.trim() || null,
            created_at: new Date().toISOString(),
            page_category: pageCategory,
            created_by: currentUser.id, // Add user ID here
            created_by_email: currentUser.email, // Optional: store email too
          },
        ])
        .select();

      if (error) {
        console.error("Database insert error:", error);
        throw new Error("Failed to create company page. Check Supabase table policies.");
      }

      setSubmitMessage(`✅ ${pageCategory} page created successfully!`);

      setFormData({
        name: "",
        linkedinAddress: "",
        website: "",
        industry: "",
        size: "",
        type: "",
        logo: null,
        tagline: "",
      });
      setLogoPreview(null);
      setUsePlaceholderLogo(false);
      setNameError(""); // Clear name error
      await fetchUserInstitutions();

    } catch (error) {
      console.error("Submit error:", error);
      setSubmitMessage(`❌ Error: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getIndustryOptions = () => {
    if (pageCategory === "Educational Institution") {
      return [
        "Higher Education",
        "Primary/Secondary Education",
        "E-Learning",
        "Educational Management",
        "Research",
        "Vocational Training",
        "Other Education",
      ];
    }
    
    return [
      "Information Services",
      "Technology",
      "Healthcare",
      "Finance",
      "Retail",
      "Manufacturing",
      "Consulting",
      "Real Estate",
      "Hospitality",
      "Other",
    ];
  };

  const getTypeOptions = () => {
    if (pageCategory === "Educational Institution") {
      return [
        "Public University",
        "Private University",
        "Community College",
        "Vocational School",
        "High School",
        "Middle School",
        "Elementary School",
        "Online Institution",
        "Non-profit Organization",
        "Other",
      ];
    }
    
    if (pageCategory === "Company") {
      return [
        "Public Company",
        "Private Company",
        "Startup",
        "Non-profit",
        "Government Agency",
        "Partnership",
        "Sole Proprietorship",
        "Other",
      ];
    }
    
    return [
      "Product Showcase",
      "Service Showcase",
      "Project Showcase",
      "Portfolio",
      "Event",
      "Campaign",
      "Other",
    ];
  };

  const sizeOptions = [
    "1-10 employees",
    "11-50 employees",
    "51-200 employees",
    "201-500 employees",
    "501-1000 employees",
    "1001-5000 employees",
    "5001-10,000 employees",
    "10,001+ employees",
  ];

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <h1 className="text-2xl font-bold mb-4">Login Required</h1>
            <p className="text-gray-600 mb-6">
              Please login to create and view your pages
            </p>
            <button
              onClick={() => router.push('/login')}
              className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          {/* Header with user info */}
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold">
              {getHeading()}
            </h1>
            {/* <div className="text-sm text-gray-600">
              <p>Logged in as: <span className="font-semibold">{currentUser.email}</span></p>
            </div> */}
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Form Section */}
            <div className="flex-1">
              {submitMessage && (
                <div
                  className={`mb-4 p-3 rounded-md ${
                    submitMessage.includes("❌")
                      ? "bg-red-100 text-red-700 border border-red-200"
                      : submitMessage.includes("⚠️")
                      ? "bg-yellow-100 text-yellow-700 border border-yellow-200"
                      : "bg-green-100 text-green-700 border border-green-200"
                  }`}
                >
                  {submitMessage}
                  {submitMessage.includes("upload failed") && (
                    <div className="mt-2 text-sm">
                      <p className="font-semibold">To fix logo uploads:</p>
                      <ol className="list-decimal pl-5 mt-1 space-y-1">
                        <li>Go to your Supabase Dashboard</li>
                        <li>Navigate to Storage → Policies</li>
                        <li>Select the "companypages-logos" bucket</li>
                        <li>Create a policy that allows insert operations</li>
                      </ol>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder={
                      pageCategory === "Educational Institution" 
                        ? "Institution name *" 
                        : pageCategory === "Company"
                        ? "Company name *"
                        : "Showcase name *"
                    }
                    required
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  />
                    {nameError && (
                    <p className="text-red-500 text-sm mt-1">{nameError}</p>
                  )}
                </div>

                <div>
                  <input
                    type="text"
                    name="linkedinAddress"
                    value={formData.linkedinAddress}
                    onChange={handleChange}
                    placeholder="Community address *"
                    required
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <input
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="Website url"
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <select
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    required
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  >
                    <option value="">Select industry *</option>
                    {getIndustryOptions().map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    name="size"
                    value={formData.size}
                    onChange={handleChange}
                    required
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  >
                    <option value="">Select size *</option>
                    {sizeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    required
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  >
                    <option value="">Select type *</option>
                    {getTypeOptions().map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Logo {!usePlaceholderLogo ? '*' : '(Upload disabled - using placeholder)'}
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleFileChange}
                    required={!usePlaceholderLogo}
                    disabled={isSubmitting || usePlaceholderLogo}
                    className="w-full border px-3 py-2 rounded-md"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Accepted formats: JPEG, PNG, GIF, WEBP. Max size: 5MB
                  </p>
                  {usePlaceholderLogo && (
                    <p className="text-xs text-yellow-600 mt-1">
                      Using placeholder logo due to upload issues. Fix storage policies to enable logo uploads.
                    </p>
                  )}
                </div>

                <div>
                  <input
                    type="text"
                    name="tagline"
                    value={formData.tagline}
                    onChange={handleChange}
                    placeholder="Tagline (optional)"
                    className="w-full border px-3 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={isSubmitting}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-3 px-4 rounded-md text-white font-medium transition-colors ${
                    isSubmitting
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  }`}
                >
                  {isSubmitting ? "Creating..." : `Create ${pageCategory} Page`}
                </button>
              </form>
            </div>

            {/* Page Preview + User's Existing Institutions */}
            <div className="flex-1 max-w-md">
              <h2 className="text-lg font-semibold mb-4">Page Preview</h2>
              <div className="bg-white border rounded-lg p-6 mb-6 shadow-sm">
                <div className="flex items-center space-x-4">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Logo preview"
                      className="w-16 h-16 object-cover rounded-md"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded-md flex items-center justify-center">
                      <span className="text-gray-400 text-sm">
                        {usePlaceholderLogo ? "Placeholder" : "Logo"}
                      </span>
                    </div>
                  )}
                  <div>
                    <h3 className="text-xl font-bold">
                      {formData.name || "Your Page Name"}
                    </h3>
                    <p className="text-gray-600">
                      {formData.tagline || "Tagline will appear here"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">Industry:</span>{" "}
                    {formData.industry || "Not specified"}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Size:</span>{" "}
                    {formData.size || "Not specified"}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Type:</span>{" "}
                    {formData.type || "Not specified"}
                  </p>
                </div>
              </div>

              <div className="flex justify-between items-center mb-2">
                <h3 className="font-medium">Your {pageCategory} Pages</h3>
                <span className="text-sm text-gray-500">
                  {institutions.length} page(s)
                </span>
              </div>
              
              <div className="space-y-2 max-h-60 overflow-y-auto border rounded-lg p-2">
                {institutions.length > 0 ? (
                  institutions.map((inst) => (
                    <Link
                      key={inst.id}
                      href={`/community/company/${inst.id}/admin/page-posts/published/`}
                      className="flex items-center space-x-3 p-2 border-b hover:bg-gray-50 rounded transition-colors"
                    >
                      {inst.logo_url ? (
                        <img
                          src={inst.logo_url}
                          alt={inst.name}
                          className="w-10 h-10 object-cover rounded-md"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-200 rounded-md flex items-center justify-center">
                          <span className="text-xs text-gray-400">N/A</span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate text-gray-900">{inst.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {inst.industry}
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-gray-400" />
                    </Link>
                  ))
                ) : (
                  <p className="text-sm text-gray-500 p-2 text-center">
                    You haven't created any {pageCategory.toLowerCase()} pages yet
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BusinessForm;