"use client";
import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { 
  Users, 
  BarChart3, 
  Plus, 
  Globe,
  Building,
  ExternalLink,
  Eye,
  Home,
  Megaphone,
  FileText,
  Edit3,
  Inbox,
  Briefcase,
  Crown,
  Settings,
  Menu,
  X,
  Calendar,
  BookOpen,
  Package,
  Star,
  Heart,
  MessageCircle,
  Share,
  MoreHorizontal
} from "lucide-react";
import { getCorrectSlugForUser } from "@/lib/utils/profileSlug";

import EnhancedSHEconomyPostModal from "@/components/Community/post-composer/enhanced-sheconomy-post-modal";
import Link from "next/link";
import SheconomyPostCard from "@/components/Community/feed/sheconomy-post-card";

import EditPageModal from "@/components/Community/CompanyData/edit-page-modal";
import AnalyticsTab from "@/components/Community/CompanyData/AnalyticsTab";
import ActivityTab from "@/components/Community/CompanyData/ActivityTab";
import FeedTab from "@/components/Community/CompanyData/FeedTab";
import JobsTab from "@/components/Community/CompanyData/JobsTab";

const CompanyAdminPage = () => {
  const params = useParams();
  const companyId = params.id;
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState("start-post");
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [postModalKey, setPostModalKey] = useState(0);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  
  // Followers state
  const [followersCount, setFollowersCount] = useState(0);
  const [followersList, setFollowersList] = useState([]);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  
  // Refs for file inputs (one for sidebar card, one for mobile header; can reuse single ref)
  const coverInputRef = useRef(null);

  useEffect(() => {
    fetchCompanyData();
    fetchFollowersCount();
    if (activeTab === "page-posts") {
      fetchCompanyPosts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, activeTab]);

  const fetchCompanyData = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("companypages")
        .select("*")
        .eq("id", companyId)
        .single();

      if (error) throw error;
      setCompany(data);
    } catch (error) {
      console.error("Error fetching company data:", error);
      setCompany(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchFollowersCount = async () => {
    try {
      const { data: followerRows, error } = await supabase
        .from("company_followers")
        .select("follower_id")
        .eq("company_id", companyId);

      if (error) throw error;
      setFollowersCount(followerRows?.length || 0);
    } catch (error) {
      console.error("Error fetching followers count:", error);
      setFollowersCount(0);
    }
  };

  // Helper function to fetch slugs for followers
  const fetchFollowerSlugs = async (followers) => {
    if (!followers || followers.length === 0) return followers;
    
    const followersWithSlugs = await Promise.all(
      followers.map(async (follower) => {
        if (follower.full_name) {
          try {
            const slug = await getCorrectSlugForUser(follower.full_name, follower.id);
            return { ...follower, profileSlug: slug };
          } catch (error) {
            console.error(`Error fetching slug for ${follower.full_name}:`, error);
            return { ...follower, profileSlug: follower.id };
          }
        }
        return { ...follower, profileSlug: follower.id };
      })
    );
    
    return followersWithSlugs;
  };

  const fetchFollowersList = async () => {
    try {
      const { data: followerRows, error: followerRowsError } = await supabase
        .from("company_followers")
        .select("follower_id")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });

      if (followerRowsError) throw followerRowsError;

      const followerIds = (followerRows || []).map((r) => r.follower_id);
      
      if (followerIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url")
          .in("id", followerIds);

        if (profilesError) throw profilesError;
        
        const profilesById = {};
        (profiles || []).forEach((p) => (profilesById[p.id] = p));
        const ordered = followerIds.map((id) => profilesById[id]).filter(Boolean);
        
        // Fetch slugs for all followers
        const followersWithSlugs = await fetchFollowerSlugs(ordered);
        setFollowersList(followersWithSlugs);
      } else {
        setFollowersList([]);
      }
    } catch (error) {
      console.error("Error fetching followers list:", error);
      setFollowersList([]);
    }
  };

  const openFollowersModal = async () => {
    setFollowersModalOpen(true);
    await fetchFollowersList();
  };
  
  const closeFollowersModal = () => {
    setFollowersModalOpen(false);
  };

  const fetchCompanyPosts = async () => {
    try {
      setPostsLoading(true);
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      const postsWithCompany = data?.map(post => ({
        ...post,
        company_name: company?.name,
        company_logo: company?.logo_url
      })) || [];
      
      setPosts(postsWithCompany);
    } catch (error) {
      console.error("Error fetching company posts:", error);
      setPosts([]);
    } finally {
      setPostsLoading(false);
    }
  };

  // Cover edit handlers
  const handleCoverEditClick = () => {
    if (coverInputRef.current) coverInputRef.current.click();
  };

  const handleCoverSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
      if (!validTypes.includes(file.type)) {
        alert("Please upload a JPG, PNG or WEBP image.");
        return;
      }
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        alert("Please upload an image smaller than 5MB.");
        return;
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `company_${companyId}_cover_${Date.now()}.${fileExt}`;
      const bucketName = "company-covers";

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(fileName);

      const publicURL = publicUrlData?.publicUrl || publicUrlData?.publicURL || "";

      if (!publicURL) throw new Error("Failed to get public URL for the uploaded cover image.");

      const { data: updatedCompany, error: updateError } = await supabase
        .from("companypages")
        .update({ cover_url: publicURL })
        .eq("id", companyId)
        .select()
        .single();

      if (updateError) throw updateError;

      setCompany((prev) => ({ ...(prev || {}), ...updatedCompany }));
      if (coverInputRef.current) coverInputRef.current.value = "";
    } catch (error) {
      console.error("Error uploading or updating cover image:", error);
      alert("Failed to upload cover image. Check console for details.");
    }
  };

  // Post modal handlers
  const openPostModal = () => {
    setIsPostModalOpen(true);
    setPostModalKey(prev => prev + 1);
  };

  const closePostModal = () => {
    setIsPostModalOpen(false);
  };

  const handlePostCreated = () => {
    console.log("Post created successfully");
    closePostModal();
    if (activeTab === "page-posts") {
      fetchCompanyPosts();
    }
  };

  // Mobile sidebar toggle
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Close sidebar when clicking on a menu item (mobile)
  const handleMenuClick = (tab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Create modal handlers
  const openCreateModal = () => {
    setIsCreateModalOpen(true);
  };

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setSelectedOption("start-post");
  };

  const handleOptionSelect = (option) => {
    setSelectedOption(option);
  };

  const handleCompanyUpdate = async (updatedData) => {
    try {
      const { error } = await supabase
        .from("companypages")
        .update(updatedData)
        .eq("id", companyId);

      if (error) throw error;
          // Refresh company data
    await fetchCompanyData();
    
    // Show success message
    alert("Company updated successfully!");
      fetchCompanyData();
    } catch (error) {
      console.error("Error updating company:", error);
      alert("Failed to update company information");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading company page...</p>
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Building className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Company Not Found</h2>
          <p className="text-gray-600 mb-4">The company page you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F2EE]">
      {/* Hidden file input for cover upload */}
      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleCoverSelected}
      />

      {/* Followers Modal with Slug-based Profile Links */}
      {followersModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={closeFollowersModal}
          />
          <div className="relative max-w-md w-full bg-white rounded-lg shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">Followers</h3>
              <button
                onClick={closeFollowersModal}
                className="text-gray-500 hover:text-gray-800"
              >
                ✕
              </button>
            </div>

            {followersList.length === 0 ? (
              <p className="text-sm text-gray-600">No followers yet.</p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-auto">
                {followersList.map((f) => (
                  <li key={f.id} className="flex items-center gap-3">
                    <img
                      src={f.avatar_url || "/placeholder-avatar.png"}
                      alt={f.full_name || f.username}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">
                        {f.full_name || f.username}
                      </div>
                      <div className="text-xs text-gray-500">@{f.username}</div>
                    </div>
                    <Link
                      href={f.profileSlug ? `/profile/${f.profileSlug}` : `/profile/${f.id}`}
                      className="text-sm text-pink-600 hover:underline"
                      onClick={() => closeFollowersModal()}
                    >
                      View
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[85vh] flex flex-col mx-3">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
              <h2 className="text-lg font-semibold text-gray-900">Create</h2>
              <button 
                onClick={closeCreateModal}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Modal Content - Scrollable */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-3">
                <div className="space-y-2">
                  {/* Start a post - DIRECT TRIGGER */}
                  <button
                    onClick={() => {
                      closeCreateModal();
                      openPostModal();
                    }}
                    className="w-full flex items-start p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <FileText className="w-5 h-5 text-gray-600" />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-medium text-gray-900">Start a post</span>
                        </div>
                        <p className="text-sm text-gray-600">Share content to connect with your followers</p>
                      </div>
                    </div>
                  </button>

                  {/* Create an event */}
                  <button
                    onClick={() => handleOptionSelect("create-event")}
                    className={`w-full flex items-start p-3 rounded-lg border transition-colors ${
                      selectedOption === "create-event" 
                        ? "border-blue-500 bg-blue-50" 
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <input
                          type="radio"
                          checked={selectedOption === "create-event"}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <Calendar className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Create an event</span>
                        </div>
                        <p className="text-sm text-gray-600">Host an event to grow your Page's community</p>
                      </div>
                    </div>
                  </button>

                  {/* Post a free job */}
                  <button
                    onClick={() => handleOptionSelect("post-job")}
                    className={`w-full flex items-start p-3 rounded-lg border transition-colors ${
                      selectedOption === "post-job" 
                        ? "border-blue-500 bg-blue-50" 
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <input
                          type="radio"
                          checked={selectedOption === "post-job"}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <Briefcase className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Post a free job</span>
                        </div>
                        <p className="text-sm text-gray-600">Reach more qualified applicants</p>
                      </div>
                    </div>
                  </button>

                  {/* Publish an article */}
                  <button
                    onClick={() => handleOptionSelect("publish-article")}
                    className={`w-full flex items-start p-3 rounded-lg border transition-colors ${
                      selectedOption === "publish-article" 
                        ? "border-blue-500 bg-blue-50" 
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <input
                          type="radio"
                          checked={selectedOption === "publish-article"}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <BookOpen className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Publish an article</span>
                        </div>
                        <p className="text-sm text-gray-600">Connect with followers through long-form content</p>
                      </div>
                    </div>
                  </button>

                  {/* Add a product */}
                  <button
                    onClick={() => handleOptionSelect("add-product")}
                    className={`w-full flex items-start p-3 rounded-lg border transition-colors ${
                      selectedOption === "add-product" 
                        ? "border-blue-500 bg-blue-50" 
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <input
                          type="radio"
                          checked={selectedOption === "add-product"}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <Package className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Add a product</span>
                        </div>
                        <p className="text-sm text-gray-600">Spotlight your organization's products</p>
                      </div>
                    </div>
                  </button>

                  {/* Create an Ad */}
                  <button
                    onClick={() => handleOptionSelect("create-ad")}
                    className={`w-full flex items-start p-3 rounded-lg border transition-colors ${
                      selectedOption === "create-ad" 
                        ? "border-blue-500 bg-blue-50" 
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <input
                          type="radio"
                          checked={selectedOption === "create-ad"}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <Megaphone className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Create an Ad</span>
                        </div>
                        <p className="text-sm text-gray-600">Generate leads, drive website traffic, and build brand awareness</p>
                      </div>
                    </div>
                  </button>

                  {/* Create a showcase page */}
                  <button
                    onClick={() => handleOptionSelect("create-showcase")}
                    className={`w-full flex items-start p-3 rounded-lg border transition-colors ${
                      selectedOption === "create-showcase" 
                        ? "border-blue-500 bg-blue-50" 
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start space-x-3 w-full">
                      <div className="flex-shrink-0 mt-0.5">
                        <input
                          type="radio"
                          checked={selectedOption === "create-showcase"}
                          onChange={() => {}}
                          className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex-1 text-left">
                        <div className="flex items-center space-x-2 mb-1">
                          <Star className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Create a showcase page</span>
                        </div>
                        <p className="text-sm text-gray-600">Add more details about your organization</p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer - For other options only */}
            <div className="flex justify-end space-x-3 p-4 border-t border-gray-200 flex-shrink-0">
              <button
                onClick={closeCreateModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (selectedOption !== "start-post") {
                    console.log("Selected option:", selectedOption);
                    closeCreateModal();
                  }
                }}
                disabled={selectedOption === "start-post"}
                className={`px-4 py-2 text-sm font-medium rounded-full transition-colors ${
                  selectedOption === "start-post" 
                    ? "bg-gray-400 text-gray-200 cursor-not-allowed" 
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Post Modal - Mobile Optimized */}
      {isPostModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-0 md:p-4">
          <div className="w-full h-full md:w-auto md:h-auto md:max-w-2xl md:max-h-[90vh] bg-white md:rounded-lg flex flex-col">
            {/* Mobile Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 md:rounded-t-lg bg-white flex-shrink-0">
              <h2 className="text-lg font-semibold text-gray-900">Create a post</h2>
              <button 
                onClick={closePostModal}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            {/* Modal Content */}
            <div className="flex-1 overflow-hidden">
              <EnhancedSHEconomyPostModal
                key={postModalKey}
                isOpen={isPostModalOpen}
                onClose={closePostModal}
                onPostCreated={handlePostCreated}
                companyId={companyId}
                companyName={company?.name}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mobile Header - Show on screens below 768px */}
      <div className="md:hidden bg-white border-b border-gray-300 sticky top-0 z-40">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center space-x-2">
            <button 
              onClick={toggleSidebar}
              className="p-2 rounded-md hover:bg-gray-100 transition-colors"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-white rounded border flex items-center justify-center">
                {company.logo_url ? (
                  <img 
                    src={company.logo_url} 
                    alt={company.name}
                    className="w-6 h-6 object-cover rounded"
                  />
                ) : (
                  <Building className="w-4 h-4 text-gray-400" />
                )}
              </div>
              <span className="font-semibold text-gray-900 text-sm max-w-[120px] truncate">{company.name}</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleCoverEditClick}
              className="p-2 rounded-md hover:bg-gray-100 transition-colors"
              title="Edit cover photo"
            >
              <Edit3 className="w-5 h-5 text-gray-600" />
            </button>
            <button 
              onClick={openCreateModal}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-full text-xs font-medium hover:bg-blue-700 transition-colors flex items-center"
            >
              <Plus className="w-3 h-3 mr-1" />
              Create
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
        <div className="flex flex-col md:flex-row gap-4">
          
          {/* Mobile Sidebar Overlay - Show on screens below 768px */}
          {isSidebarOpen && (
            <div 
              className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-30 transition-opacity duration-300"
              onClick={() => setIsSidebarOpen(false)}
            />
          )}

          {/* Left Sidebar - Hidden on mobile, visible on md and above */}
          <div className={`
            md:w-80 flex-shrink-0 transform transition-all duration-300 ease-in-out
            ${isSidebarOpen 
              ? 'fixed left-0 top-0 h-full w-[280px] bg-white z-40 overflow-y-auto shadow-xl md:shadow-none md:static md:transform-none' 
              : 'hidden md:block'
            }
          `}>
            <div className="h-full md:h-auto flex flex-col">
              {/* Mobile Sidebar Header */}
              <div className="md:hidden flex justify-between items-center p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
                <h2 className="text-lg font-semibold text-gray-900">Menu</h2>
                <button 
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-2 rounded-md hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-3 md:p-0 space-y-3 pb-20 md:pb-0">
                {/* Company Info Card */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300 overflow-hidden relative">
                  {/* Cover Photo */}
                  <div className="relative h-16 bg-gradient-to-r from-blue-50 to-gray-100">
                    {company.cover_url ? (
                      <img
                        src={company.cover_url}
                        alt={`${company.name} cover`}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : null}

                    {/* Edit button - placed top-right of cover */}
                    <button
                      onClick={handleCoverEditClick}
                      className="absolute top-2 right-2 bg-white border border-gray-200 p-1.5 rounded-full shadow-sm hover:bg-gray-100 transition z-20"
                      title="Edit cover photo"
                    >
                      <Edit3 className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                  
                  {/* Company Logo and Basic Info */}
                  <div className="px-3 pb-3 -mt-8 relative z-10">
                    <div className="w-12 h-12 bg-white rounded-lg border-2 border-white shadow-md flex items-center justify-center mx-auto mb-2 overflow-hidden">
                      {company.logo_url ? (
                        <img 
                          src={company.logo_url} 
                          alt={company.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <Building className="w-6 h-6 text-gray-400" />
                      )}
                    </div>
                    
                    <div className="text-center">
                      <h1 className="text-base font-bold text-gray-900 truncate px-2">{company.name}</h1>
                      <p className="text-gray-600 text-xs mt-1 line-clamp-2 px-1">{company.tagline}</p>
                      
                      {/* Company Stats - Clickable Followers */}
                      <div className="flex justify-center space-x-3 text-xs text-gray-500 mt-2">
                        <button 
                          onClick={openFollowersModal}
                          className="flex items-center hover:text-blue-600 transition-colors"
                        >
                          <Users className="w-3 h-3 mr-1" />
                          {followersCount} {followersCount === 1 ? "Follower" : "Followers"}
                        </button>
                      </div>
                    </div>

                    {/* Create Button */}
                    <div className="mt-3 flex justify-center">
                      <button 
                        onClick={openCreateModal}
                        className="px-4 py-2 bg-pink-600 text-white rounded-full text-xs font-medium 
                                   hover:bg-pink-700 transition-colors flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Create
                      </button>
                    </div>
                  </div>

                  {/* View as Member */}
                  <div className="border-t border-gray-200 px-3 py-2">
                    <Link 
                       href={`/community/companypage/${company.id}`}
                      className="text-xs text-gray-600 hover:text-gray-900 flex items-center justify-center w-full transition-colors"
                    >
                      <Eye className="w-3 h-3 mr-1" />
                      View as member
                    </Link>
                  </div>
                </div>

                {/* Navigation Menu */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300">
                  
                  {/* Dashboard Section */}
                  <div className="p-3 border-b border-gray-200">
                    <nav className="space-y-1">
                      <button 
                        onClick={() => handleMenuClick("dashboard")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "dashboard" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <Home className="w-4 h-4 mr-2" />
                        Dashboard
                      </button>
                    </nav>
                  </div>

                  {/* Admin Tools Section */}
                  <div className="p-3 border-b border-gray-200">
                    <h3 className="text-xs font-semibold text-gray-900 mb-2">Admin tools</h3>
                    <nav className="space-y-1">
                      <button 
                        onClick={() => handleMenuClick("page-posts")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "page-posts" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <FileText className="w-4 h-4 mr-2" />
                        Page posts
                      </button>
                      <button 
                        onClick={() => handleMenuClick("analytics")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "analytics" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Analytics
                      </button>
                      <button 
                        onClick={() => handleMenuClick("feed")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "feed" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <Megaphone className="w-4 h-4 mr-2" />
                        Feed
                      </button>
                      <button 
                        onClick={() => handleMenuClick("activity")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "activity" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Activity
                      </button>
                      <button 
                        onClick={() => handleMenuClick("inbox")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "inbox" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <Inbox className="w-4 h-4 mr-2" />
                        Inbox
                      </button>

                      <button 
                        onClick={() => handleMenuClick("jobs")}
                        className={`w-full flex items-center px-2 py-2 text-xs rounded-md transition-colors ${
                          activeTab === "jobs" 
                            ? "bg-blue-50 text-blue-700 font-medium" 
                            : "text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <Briefcase className="w-4 h-4 mr-2" />
                        Jobs
                      </button>
                    </nav>
                  </div>

                  {/* Page Management Section */}
                  <div className="p-3 border-b border-gray-200">
                    <h3 className="text-xs font-semibold text-gray-900 mb-2">Page management</h3>
                    <nav className="space-y-1">
                      <button 
                        onClick={() => setIsEditModalOpen(true)}
                        className="w-full flex items-center px-2 py-2 text-xs text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                      >
                        <Edit3 className="w-4 h-4 mr-2" />
                        Edit Page
                      </button>
                    </nav>
                  </div>

                  {/* Premium & Advertising */}
                  <div className="p-3 border-b border-gray-200">
                    <nav className="space-y-1">
                      <button className="w-full flex items-center px-2 py-2 text-xs text-gray-700 rounded-md hover:bg-gray-50 transition-colors">
                        <Crown className="w-4 h-4 mr-2" />
                        Try Premium Page
                      </button>
                      <button className="w-full flex items-center px-2 py-2 text-xs text-gray-700 rounded-md hover:bg-gray-50 transition-colors">
                        <Megaphone className="w-4 h-4 mr-2" />
                        Advertise today
                      </button>
                    </nav>
                  </div>

                  {/* Settings */}
                  <div className="p-3">
                    <nav className="space-y-1">
                      <button className="w-full flex items-center px-2 py-2 text-xs text-gray-700 rounded-md hover:bg-gray-50 transition-colors">
                        <Settings className="w-4 h-4 mr-2" />
                        Settings
                      </button>
                    </nav>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 min-w-0">
            {/* Tab Content */}
            <div className="md:mt-0">
              {activeTab === "dashboard" && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Dashboard</h2>
                  <div className="text-center py-8">
                    <Home className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">Welcome to your Company Page</h4>
                    <p className="text-gray-600 text-sm">Manage your page from the sidebar options.</p>
                  </div>
                </div>
              )}

              {activeTab === "page-posts" && (
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Left Column - Page Posts Content */}
                  <div className="flex-1 space-y-4">
                    {/* Page Posts Section */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
                      <div className="flex flex-col gap-3 mb-4">
                        <div>
                          <h2 className="text-lg font-semibold text-gray-900">Page posts</h2>
                          <p className="text-gray-600 text-xs mt-1">
                            Manage your page's organic and paid content
                          </p>
                        </div>
                        <div className="flex items-center space-x-3 text-xs text-gray-600">
                          <span className="font-semibold text-gray-900">Published</span>
                          <span className="text-gray-400">|</span>
                          <span>Page ads</span>
                        </div>
                      </div>

                      {/* SHEconomy Post Composer - Mobile Optimized */}
                      <div className="mb-4">
                        <div className="bg-white border border-gray-300 rounded-lg p-3">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                              {company.logo_url ? (
                                <img 
                                  src={company.logo_url} 
                                  alt={company.name}
                                  className="w-6 h-6 object-cover rounded-full"
                                />
                              ) : (
                                <Building className="w-4 h-4 text-gray-500" />
                              )}
                            </div>
                            <button
                              onClick={openPostModal}
                              className="flex-1 bg-gray-50 hover:bg-gray-100 border border-gray-300 rounded-full px-4 py-2 text-left text-sm text-gray-600 transition-colors"
                            >
                              Start a post...
                            </button>
                          </div>
                          <div className="flex justify-between mt-3 px-2">
                            <button className="flex items-center space-x-1 text-gray-600 hover:text-gray-800 text-xs p-2">
                              <FileText className="w-4 h-4" />
                              <span>Text</span>
                            </button>
                            <button className="flex items-center space-x-1 text-gray-600 hover:text-gray-800 text-xs p-2">
                              <Megaphone className="w-4 h-4" />
                              <span>Media</span>
                            </button>
                            <button className="flex items-center space-x-1 text-gray-600 hover:text-gray-800 text-xs p-2">
                              <Calendar className="w-4 h-4" />
                              <span>Event</span>
                            </button>
                            <button className="flex items-center space-x-1 text-gray-600 hover:text-gray-800 text-xs p-2">
                              <Briefcase className="w-4 h-4" />
                              <span>Job</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Edit Page Modal */}
                      <EditPageModal
                        isOpen={isEditModalOpen}
                        onClose={() => setIsEditModalOpen(false)}
                        company={company}
                        onUpdate={handleCompanyUpdate}
                      />

                      {/* Posts List */}
                      <div className="space-y-4">
                        {postsLoading ? (
                          <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                            <p className="mt-2 text-gray-600 text-sm">Loading posts...</p>
                          </div>
                        ) : posts.length > 0 ? (
                          posts.map((post, index) => (
                            <SheconomyPostCard 
                              key={post.id || index}   
                              post={post}
                              company={company}
                              compact={true}
                            />
                          ))
                        ) : (
                          <div className="text-center py-8">
                            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                            <h4 className="text-lg font-semibold text-gray-900 mb-2">No posts yet</h4>
                            <p className="text-gray-600 text-sm mb-4">Start by creating your first post to engage with your audience.</p>
                            <button
                              onClick={openPostModal}
                              className="px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors flex items-center mx-auto"
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Create your first post
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Featured Posts Info */}
                      <div className="mt-4 p-3 bg-[#E6F3FF] rounded-lg border border-[#B3D9FF]">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-semibold text-[#0A66C2] text-sm mb-1">
                              You can now feature more posts
                            </h4>
                            <p className="text-[#0A66C2] text-xs mb-2">
                              Your Page can feature up to 6 posts to curate the content members see.
                            </p>
                            <button className="text-[#0A66C2] font-semibold text-xs hover:underline">
                              Manage featured posts
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Post Highlights (Desktop) */}
                  <div className="lg:w-80 flex-shrink-0">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
                      <div className="flex flex-col gap-3 mb-4">
                        <div>
                          <h3 className="text-base font-semibold text-gray-900">Post highlights</h3>
                          <p className="text-gray-600 text-xs mt-1">In the last 30 days</p>
                        </div>
                      </div>
                      
                      {posts.length > 0 ? (
                        <div className="space-y-3">
                          {/* Most Engaged Post */}
                          <div className="p-3 bg-gray-50 rounded-lg">
                            <h4 className="font-semibold text-gray-900 text-sm mb-1">Most engaged post</h4>
                            <p className="text-gray-600 text-xs mb-2">Post with highest interactions</p>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-500">Likes: {Math.max(...posts.map(p => p.likes_count || 0))}</span>
                              <span className="text-gray-500">Comments: {Math.max(...posts.map(p => p.comments_count || 0))}</span>
                            </div>
                          </div>
                          
                          {/* Recent Performance */}
                          <div className="p-3 bg-gray-50 rounded-lg">
                            <h4 className="font-semibold text-gray-900 text-sm mb-1">Recent performance</h4>
                            <p className="text-gray-600 text-xs">Total posts: {posts.length}</p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                          <h4 className="text-lg font-semibold text-gray-900 mb-2">No highlights</h4>
                          <p className="text-gray-600 text-sm">No recent post to highlight.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "analytics" && (
                <AnalyticsTab />
              )}
              
              {activeTab === "feed" && (
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Left Column - Main Feed Content */}
                  <div className="flex-1">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
                      <h2 className="text-lg font-semibold text-gray-900 mb-4">Feed Content</h2>
                      <div className="text-center py-8">
                        <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h4 className="text-lg font-semibold text-gray-900 mb-2">Feed Management</h4>
                        <p className="text-gray-600 text-sm">Manage your feed content and engagement here.</p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Right Column - FeedTab Sidebar */}
                  <div className="lg:w-80 flex-shrink-0">
                    <FeedTab />
                  </div>
                </div>
              )}

              {activeTab === "activity" && (
                <ActivityTab companyId={companyId} />  
              )}

              {activeTab === "inbox" && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Inbox</h2>
                  <div className="text-center py-8">
                    <Inbox className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h4 className="text-lg font-semibold text-gray-900 mb-2">Inbox Section</h4>
                    <p className="text-gray-600 text-sm">This section is under development.</p>
                  </div>
                </div>
              )}

              {activeTab === "jobs" && (
                <JobsTab />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyAdminPage;