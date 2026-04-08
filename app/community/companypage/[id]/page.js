"use client";
import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import ReportModal from "@/components/Community/CompanyData/ReportModal";
import { useRouter, useParams } from "next/navigation";
import SheconomyPostCard from "@/components/Community/feed/sheconomy-post-card";
import {
  Heart,
  MessageCircle,
  Share2,
  Users,
  MapPin,
  Globe,
  Mail,
  Phone,
  Calendar,
  Building,
  ChevronRight,
  Briefcase,
  MapPin as MapPinIcon,
  Globe as GlobeIcon,
} from "lucide-react";
import Link from "next/link";
import { getCorrectSlugForUser } from "@/lib/utils/profileSlug";

const CompanyPages = () => {
  const params = useParams();
  const companyid = params.id;
  const [company, setCompany] = useState(null);
  const [activeTab, setActiveTab] = useState("Home");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [posts, setPosts] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followersList, setFollowersList] = useState([]);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [otherCompanies, setOtherCompanies] = useState([]);
  const [suggestedCompanies, setSuggestedCompanies] = useState([]);
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (companyid) {
      fetchCurrentUser();
      fetchCompanyById(companyid);
      fetchCompanyPosts(companyid);
      fetchFollowersCountAndMaybeList(companyid);
    }
  }, [companyid]);



const chatingbox = () =>{
  router.push(`/chat`);
}





  const fetchCurrentUser = async () => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        console.error("Auth error:", authError);
        return;
      }

      if (user) {
        setCurrentUser(user);
        await checkIfFollowing(user.id);
      }
    } catch (error) {
      console.error("Error fetching current user:", error);
    }
  };

  const fetchCompanyById = async (companyid) => {
    try {
      const { data, error } = await supabase
        .from("companypages")
        .select("*")
        .eq("id", companyid)
        .single();

      if (error) {
        console.error("❌ Error fetching company:", error);
      } else {
        setCompany(data);
        fetchOtherCompanies(data);
        fetchSuggestedCompanies(data);
      }
    } catch (error) {
      console.error("Error in fetchCompanyById:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOtherCompanies = async (currentCompany) => {
    if (!currentCompany) return;
    
    setSidebarLoading(true);
    try {
      const { data: sameIndustryData, error: industryError } = await supabase
        .from("companypages")
        .select("id, name, logo_url, industry, size, type, tagline, headquarters, founded_year")
        .eq("industry", currentCompany.industry)
        .neq("id", currentCompany.id)
        .limit(5);

      if (!industryError && sameIndustryData && sameIndustryData.length > 0) {
        setOtherCompanies(sameIndustryData);
      } else {
        const { data: recentData, error: recentError } = await supabase
          .from("companypages")
          .select("id, name, logo_url, industry, size, type, tagline, headquarters, founded_year")
          .neq("id", currentCompany.id)
          .order("created_at", { ascending: false })
          .limit(5);

        if (!recentError && recentData) {
          setOtherCompanies(recentData);
        }
      }
    } catch (error) {
      console.error("Error fetching other companies:", error);
    } finally {
      setSidebarLoading(false);
    }
  };

  const fetchSuggestedCompanies = async (currentCompany) => {
    if (!currentCompany) return;
    
    try {
      const { data, error } = await supabase
        .from("companypages")
        .select("id, name, logo_url, industry, size, type, tagline, location, website")
        .or(`size.eq.${currentCompany.size},type.eq.${currentCompany.type}`)
        .neq("id", currentCompany.id)
        .limit(5);

      if (!error && data) {
        setSuggestedCompanies(data);
      } else {
        const { data: randomData, error: randomError } = await supabase
          .from("companypages")
          .select("id, name, logo_url, industry, size, type, tagline, location, website")
          .neq("id", currentCompany.id)
          .limit(5);

        if (!randomError && randomData) {
          setSuggestedCompanies(randomData);
        }
      }
    } catch (error) {
      console.error("Error fetching suggested companies:", error);
    }
  };

  const fetchCompanyPosts = async (companyid) => {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("company_id", companyid)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("❌ Error fetching posts:", error);
      } else {
        setPosts(data || []);
      }
    } catch (error) {
      console.error("Error in fetchCompanyPosts:", error);
    }
  };

  const checkIfFollowing = async (userId) => {
    if (!companyid || !userId) return;
    try {
      const { data, error } = await supabase
        .from("company_followers")
        .select("id")
        .eq("company_id", companyid)
        .eq("follower_id", userId)
        .maybeSingle();

      if (error) {
        console.error("Error checking following:", error);
        return;
      }
      setIsFollowing(!!data);
    } catch (error) {
      console.error("Error in checkIfFollowing:", error);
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

  const fetchFollowersCountAndMaybeList = async (companyid, fetchList = false) => {
    try {
      const { data: followerRows, error: followerRowsError } = await supabase
        .from("company_followers")
        .select("follower_id")
        .eq("company_id", companyid)
        .order("created_at", { ascending: false });

      if (followerRowsError) {
        console.error("Error fetching follower rows:", followerRowsError);
        setFollowersCount(0);
        return;
      }

      const followerIds = (followerRows || []).map((r) => r.follower_id);
      setFollowersCount(followerIds.length);

      if (fetchList && followerIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name, username, avatar_url")
          .in("id", followerIds);

        if (profilesError) {
          console.error("Error fetching follower profiles:", profilesError);
          setFollowersList([]);
        } else {
          const profilesById = {};
          (profiles || []).forEach((p) => (profilesById[p.id] = p));
          const ordered = followerIds.map((id) => profilesById[id]).filter(Boolean);
          
          // Fetch slugs for all followers
          const followersWithSlugs = await fetchFollowerSlugs(ordered);
          setFollowersList(followersWithSlugs);
        }
      }
    } catch (error) {
      console.error("Error in fetchFollowersCountAndMaybeList:", error);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser) {
      alert("Please login to follow companies");
      return;
    }
    try {
      if (isFollowing) {
        const { error } = await supabase
          .from("company_followers")
          .delete()
          .eq("company_id", companyid)
          .eq("follower_id", currentUser.id);

        if (error) {
          console.error("Error unfollowing:", error);
          alert("Failed to unfollow. Try again.");
          return;
        }
        setIsFollowing(false);
        setFollowersCount((p) => Math.max(0, p - 1));
      } else {
        const { data, error } = await supabase.from("company_followers").insert([
          {
            company_id: companyid,
            follower_id: currentUser.id,
          },
        ]);

        if (error) {
          console.error("Error following:", error);
          alert("Failed to follow. Try again.");
          return;
        }

        setIsFollowing(true);
        setFollowersCount((p) => p + 1);
      }
    } catch (error) {
      console.error("Error updating follow status:", error);
      alert("Failed to update follow status. Please try again.");
    }
  };

  const openFollowersModal = async () => {
    setFollowersModalOpen(true);
    await fetchFollowersCountAndMaybeList(companyid, true);
  };
  
  const closeFollowersModal = () => {
    setFollowersModalOpen(false);
  };

  const createcompany = () => {
    router.push("/business/create-page");
  };

  const handleReportSubmit = async (reason) => {
    if (!company) return;
    try {
      const { error } = await supabase.from("reports").insert([
        {
          company_id: company.id,
          reason,
          created_at: new Date().toISOString(),
        },
      ]);

      if (error) {
        console.error("❌ Error saving report:", error);
        alert("Failed to submit report. Try again.");
      } else {
        alert("✅ Report submitted successfully!");
      }
    } catch (error) {
      console.error("Error in handleReportSubmit:", error);
      alert("Failed to submit report. Try again.");
    }
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev === posts.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? posts.length - 1 : prev - 1));
  };

  const goToSlide = (index) => {
    setCurrentSlide(index);
  };

  const handleFollowCompany = async (companyId, companyName) => {
    if (!currentUser) {
      alert("Please login to follow companies");
      return;
    }
    
    try {
      const { error } = await supabase.from("company_followers").insert([
        {
          company_id: companyId,
          follower_id: currentUser.id,
        },
      ]);

      if (error) {
        console.error("Error following company:", error);
        alert(`Failed to follow ${companyName}. Try again.`);
      } else {
        alert(`You're now following ${companyName}!`);
      }
    } catch (error) {
      console.error("Error in handleFollowCompany:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto"></div>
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
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 bg-pink-600 text-white rounded-md hover:bg-pink-700 transition-colors"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  const tabs = ["Home", "About", "Posts", "Jobs", "People"];

  return (
    <>
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmit={handleReportSubmit}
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

      {/* Main Container */}
      <div className="w-full px-4 sm:px-6 lg:px-8 mt-5">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Section */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-md overflow-hidden">
              {/* Cover Image Section */}
              <div className="relative">
                {company.cover_url ? (
                  <img
                    src={company.cover_url}
                    alt="Company Cover"
                    className="w-full h-32 md:h-48 object-cover"
                  />
                ) : (
                  <div className="bg-gradient-to-r from-pink-500 to-pink-700 h-32 md:h-48" />
                )}

                <div className="absolute bottom-[-30px] md:bottom-[-40px] left-4 md:left-6">
                  <img
                    src={company.logo_url || "/placeholder-logo.png"}
                    alt="Logo"
                    className="w-16 h-16 md:w-20 md:h-20 rounded-md border-4 border-white object-cover"
                  />
                </div>
              </div>

              {/* Company Info */}
              <div className="pt-12 md:pt-16 pl-4 pr-4 md:pl-6 md:pr-6 pb-4 md:pb-6">
                <h1 className="text-xl md:text-2xl font-bold">{company.name}</h1>
                <p className="text-gray-600 text-sm md:text-base">
                  {company.industry} · {company.size}
                </p>
                {company.tagline && (
                  <p className="text-gray-500 italic mt-1 text-sm md:text-base">
                    {company.tagline}
                  </p>
                )}

                {/* Additional Info */}
                <div className="flex flex-wrap items-center gap-3 mt-2">
                  {company.headquarters && (
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <MapPinIcon className="w-3 h-3" />
                      <span>{company.headquarters}</span>
                    </div>
                  )}
                  
                  {company.founded_year && (
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <Calendar className="w-3 h-3" />
                      <span>Founded {company.founded_year}</span>
                    </div>
                  )}
                  
                  {company.website && (
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <GlobeIcon className="w-3 h-3" />
                      <a 
                        href={company.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-pink-600 hover:underline"
                      >
                        Website
                      </a>
                    </div>
                  )}
                </div>

                {/* Followers Count — clickable */}
                <div className="flex items-center gap-2 mt-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  <button
                    onClick={openFollowersModal}
                    className="text-sm text-gray-600 hover:text-blue-600 transition"
                  >
                    {followersCount} {followersCount === 1 ? "follower" : "followers"}
                  </button>
                </div>

                {/* Buttons + Dropdown */}
                <div className="flex items-center gap-2 md:gap-3 mt-4 relative">
                  <button className="bg-pink-600 text-white px-3 py-2 md:px-4 md:py-2 rounded-full hover:bg-pink-700 transition font-medium shadow text-sm md:text-base whitespace-nowrap">
                    💬 Message
                  </button>

                  <button
                    onClick={handleFollowToggle}
                    className={`px-3 py-2 md:px-4 md:py-2 rounded-full border transition font-medium shadow text-sm md:text-base whitespace-nowrap ${
                      isFollowing
                        ? "bg-pink-100 text-pink-700 border-pink-300 hover:bg-pink-200"
                        : "bg-pink-600 text-white border-pink-600 hover:bg-pink-700"
                    }`}
                  >
                    {isFollowing ? "❤️ Following" : "+ Follow"}
                  </button>

                  {/* Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="w-8 h-8 flex items-center justify-center text-gray-600 hover:text-black hover:bg-gray-100 rounded-full transition"
                    >
                      ⋯
                    </button>

                    {isDropdownOpen && (
                      <div
                        className="absolute right-0 mt-2 w-48 md:w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-10"
                        onMouseLeave={() => setIsDropdownOpen(false)}
                      >
                        <ul className="text-sm text-gray-700">
                          {company.website && (
                            <li>
                              <a
                                href={company.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-3 py-2 md:px-4 md:py-2 hover:bg-gray-100 text-xs md:text-sm"
                              >
                                <Globe className="w-4 h-4" />
                                Visit website
                              </a>
                            </li>
                          )}
                          <li>
                            <button
                              className="w-full text-left flex items-center gap-2 px-3 py-2 md:px-4 md:py-2 hover:bg-gray-100 text-xs md:text-sm"
                              onClick={chatingbox}
                            >
                              <MessageCircle className="w-4 h-4" />
                              Send in a message
                            </button>
                          </li>
                          <li>
                            <button
                              className="w-full text-left flex items-center gap-2 px-3 py-2 md:px-4 md:py-2 hover:bg-gray-100 text-xs md:text-sm"
                              onClick={() => {
                                setIsDropdownOpen(false);
                                setIsReportModalOpen(true);
                              }}
                            >
                              🚩 Report abuse
                            </button>
                          </li>
                          <li>
                            <button
                              className="w-full text-left flex items-center gap-2 px-3 py-2 md:px-4 md:py-2 hover:bg-gray-100 text-xs md:text-sm"
                              onClick={createcompany}
                            >
                              <Building className="w-4 h-4" />
                              Create a Page
                            </button>
                          </li>
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="border-t px-4 md:px-6 py-3 md:py-4 flex gap-2 md:gap-3 text-xs md:text-sm font-medium overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    className={`px-3 py-2 md:px-4 md:py-2 rounded-full transition font-semibold whitespace-nowrap ${
                      activeTab === tab
                        ? "bg-pink-600 text-white shadow"
                        : "bg-pink-100 text-pink-700 hover:bg-pink-200"
                    }`}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="px-4 md:px-6 py-4 md:py-6 border-t bg-pink-50 rounded-b-lg min-h-[150px]">
                {activeTab === "Home" && (
                  <div>
                    <h2 className="text-lg font-semibold mb-2">Overview</h2>
                    <p className="text-gray-700 text-sm md:text-base">
                      {company.tagline ||
                        `Welcome to ${company.name}, a ${company.size} company in the ${company.industry} industry.`}
                      <span className="font-medium"> ...see more</span>
                    </p>
                  </div>
                )}

                {activeTab === "About" && (
                  <div className="space-y-4 text-gray-700">
                    <div className="bg-white rounded-lg p-4 border border-gray-200">
                      <h2 className="text-lg font-bold mb-3 text-gray-900">
                        About {company.name}
                      </h2>

                      <div className="mb-4">
                        <p className="text-gray-800 leading-relaxed text-sm">
                          {company.description ||
                            `Welcome to ${company.name}, a premier organization in the ${company.industry} sector.`}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 mb-4">
                        <div>
                          <h3 className="text-base font-semibold mb-2 text-gray-900">
                            Company Information
                          </h3>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center py-1 border-b border-gray-100">
                              <span className="font-medium text-gray-700 text-xs">Industry</span>
                              <span className="text-gray-900 text-xs">{company.industry}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-100">
                              <span className="font-medium text-gray-700 text-xs">Company Size</span>
                              <span className="text-gray-900 text-xs">{company.size}</span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-100">
                              <span className="font-medium text-gray-700 text-xs">Headquarters</span>
                              <span className="text-gray-900 text-xs">
                                {company.headquarters || "Not specified"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-100">
                              <span className="font-medium text-gray-700 text-xs">Founded</span>
                              <span className="text-gray-900 text-xs">
                                {company.founded_year || "Not specified"}
                              </span>
                            </div>
                            <div className="flex justify-between items-center py-1 border-b border-gray-100">
                              <span className="font-medium text-gray-700 text-xs">Type</span>
                              <span className="text-gray-900 text-xs">{company.company_type || "Private"}</span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base font-semibold mb-2 text-gray-900">
                            Contact & Community
                          </h3>
                          <div className="space-y-2">
                            {company.website && (
                              <div className="flex justify-between items-center py-1 border-b border-gray-100">
                                <span className="font-medium text-gray-700 text-xs">Website</span>
                                <a
                                  href={company.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-pink-600 hover:text-pink-700 hover:underline text-xs"
                                >
                                  Visit Website
                                </a>
                              </div>
                            )}
                            <div className="flex justify-between items-center py-1 border-b border-gray-100">
                              <span className="font-medium text-gray-700 text-xs">Followers</span>
                              <span className="text-gray-900 text-xs">{followersCount}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {company.specialties && (
                        <div>
                          <h3 className="text-base font-semibold mb-2 text-gray-900">Specialties</h3>
                          <div className="flex flex-wrap gap-1">
                            {company.specialties.split(",").map((specialty, index) => (
                              <span
                                key={index}
                                className="bg-pink-100 text-pink-800 px-2 py-0.5 rounded-full text-xs font-medium"
                              >
                                {specialty.trim()}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {company.location && (
                      <div className="bg-white rounded-lg p-4 border border-gray-200">
                        <h3 className="text-base font-semibold mb-3 text-gray-900">📍 Location</h3>
                        <div className="rounded-lg overflow-hidden border border-gray-300 shadow-sm">
                          <iframe
                            title="Company Location"
                            width="100%"
                            height="200"
                            loading="lazy"
                            className="w-full"
                            src={`https://www.openstreetmap.org/export/embed.html?marker=${encodeURIComponent(
                              company.location
                            )}`}
                          ></iframe>
                          <div className="p-2 bg-gray-50 text-gray-700 text-xs">
                            <strong>Address:</strong> {company.location}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "Posts" && (
                  <div className="relative">
                    {posts.length > 0 ? (
                      <>
                        {/* Mobile Slider */}
                        <div className="block md:hidden">
                          <div className="relative bg-white rounded-lg border border-gray-200 p-3">
                            {posts.length > 1 && (
                              <>
                                <button
                                  onClick={prevSlide}
                                  className="absolute left-1 top-1/2 transform -translate-y-1/2 bg-white border border-gray-300 rounded-full w-6 h-6 flex items-center justify-center shadow-lg hover:bg-gray-50 z-10 transition-all text-gray-600 text-xs"
                                >
                                  ‹
                                </button>
                                <button
                                  onClick={nextSlide}
                                  className="absolute right-1 top-1/2 transform -translate-y-1/2 bg-white border border-gray-300 rounded-full w-6 h-6 flex items-center justify-center shadow-lg hover:bg-gray-50 z-10 transition-all text-gray-600 text-xs"
                                >
                                  ›
                                </button>
                              </>
                            )}

                            <div className="overflow-hidden rounded-lg">
                              <div
                                className="flex transition-transform duration-300 ease-in-out"
                                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
                              >
                                {posts.map((post) => (
                                  <div key={post.id} className="w-full flex-shrink-0 px-1">
                                    <div className="max-w-[280px] mx-auto transform scale-85">
                                      <SheconomyPostCard post={post} company={company} compact={true} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {posts.length > 1 && (
                              <div className="flex justify-center mt-3 space-x-1">
                                {posts.map((_, index) => (
                                  <button
                                    key={index}
                                    onClick={() => goToSlide(index)}
                                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                                      index === currentSlide ? "bg-pink-600 w-3" : "bg-gray-300 hover:bg-gray-400"
                                    }`}
                                  />
                                ))}
                              </div>
                            )}

                            <div className="text-center mt-2">
                              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                                {currentSlide + 1} / {posts.length}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Desktop Slider */}
                        <div className="hidden md:block">
                          <div className="relative bg-white rounded-lg border border-gray-200 p-4">
                            {posts.length > 1 && (
                              <>
                                <button
                                  onClick={prevSlide}
                                  className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white border border-gray-300 rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:bg-gray-50 z-10 transition-all text-gray-600"
                                >
                                  ‹
                                </button>
                                <button
                                  onClick={nextSlide}
                                  className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white border border-gray-300 rounded-full w-8 h-8 flex items-center justify-center shadow-lg hover:bg-gray-50 z-10 transition-all text-gray-600"
                                >
                                  ›
                                </button>
                              </>
                            )}

                            <div className="overflow-hidden rounded-lg">
                              <div
                                className="flex transition-transform duration-300 ease-in-out"
                                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
                              >
                                {posts.map((post) => (
                                  <div key={post.id} className="w-full flex-shrink-0 px-2">
                                    <div className="max-w-sm mx-auto transform scale-95 hover:scale-100 transition-transform duration-300">
                                      <SheconomyPostCard post={post} company={company} compact={true} />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {posts.length > 1 && (
                              <div className="flex justify-center mt-4 space-x-2">
                                {posts.map((_, index) => (
                                  <button
                                    key={index}
                                    onClick={() => goToSlide(index)}
                                    className={`w-2 h-2 rounded-full transition-all ${
                                      index === currentSlide ? "bg-pink-600 w-4" : "bg-gray-300 hover:bg-gray-400"
                                    }`}
                                  />
                                ))}
                              </div>
                            )}

                            <div className="text-center mt-3">
                              <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                                Post {currentSlide + 1} of {posts.length}
                              </span>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-600">No posts yet.</p>
                        <p className="text-gray-500 text-sm mt-2">This company hasn't posted anything yet.</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "Jobs" && (
                  <div className="text-center py-8">
                    <p className="text-gray-600">Jobs content coming soon.</p>
                    <p className="text-gray-500 text-sm mt-2">Job listings will be displayed here.</p>
                  </div>
                )}

                {activeTab === "People" && (
                  <div className="text-center py-8">
                    <p className="text-gray-600">People content coming soon.</p>
                    <p className="text-gray-500 text-sm mt-2">Team members and employees will be displayed here.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Other companies cards */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 space-y-4">
              {/* Similar Companies Section */}
              <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-800">Similar Companies</h3>
                  <Briefcase className="w-5 h-5 text-pink-600" />
                </div>
                
                {sidebarLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="flex items-center gap-3 p-2">
                          <div className="w-10 h-10 bg-gray-200 rounded-md"></div>
                          <div className="flex-1 space-y-2">
                            <div className="h-3 bg-gray-200 rounded"></div>
                            <div className="h-2 bg-gray-200 rounded w-3/4"></div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : otherCompanies.length > 0 ? (
                  <div className="space-y-3">
                    {otherCompanies.map((otherCompany) => (
                      <Link
                        key={otherCompany.id}
                        href={`/community/companypage/${otherCompany.id}`}
                        className="block group"
                      >
                        <div className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100 hover:border-pink-200">
                          <div className="flex-shrink-0">
                            <img
                              src={otherCompany.logo_url || "/placeholder-logo.png"}
                              alt={otherCompany.name}
                              className="w-10 h-10 object-cover rounded-md border"
                              onError={(e) => {
                                e.target.src = "/placeholder-logo.png";
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-sm text-gray-800 truncate group-hover:text-pink-600">
                              {otherCompany.name}
                            </h4>
                            <p className="text-xs text-gray-500 truncate">
                              {otherCompany.industry}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                                {otherCompany.size}
                              </span>
                              {otherCompany.founded_year && (
                                <span className="text-xs text-gray-400">
                                  · {otherCompany.founded_year}
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-pink-600 flex-shrink-0 mt-1" />
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Building className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No similar companies found</p>
                    <p className="text-xs text-gray-400 mt-1">Be the first to create a company page</p>
                  </div>
                )}
              </div>

              {/* Suggested Companies Section */}
              <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-800">Suggested for You</h3>
                  <Users className="w-5 h-5 text-pink-600" />
                </div>
                
                {sidebarLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="flex items-center gap-3 p-2">
                          <div className="w-10 h-10 bg-gray-200 rounded-md"></div>
                          <div className="flex-1 space-y-2">
                            <div className="h-3 bg-gray-200 rounded"></div>
                            <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                          </div>
                          <div className="w-16 h-6 bg-gray-200 rounded-full"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : suggestedCompanies.length > 0 ? (
                  <div className="space-y-3">
                    {suggestedCompanies.map((suggestedCompany) => (
                      <div key={suggestedCompany.id} className="group">
                        <div className="flex items-start gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100">
                          <Link 
                            href={`/community/companypage/${suggestedCompany.id}`}
                            className="flex-shrink-0"
                          >
                            <img
                              src={suggestedCompany.logo_url || "/placeholder-logo.png"}
                              alt={suggestedCompany.name}
                              className="w-10 h-10 object-cover rounded-md border"
                              onError={(e) => {
                                e.target.src = "/placeholder-logo.png";
                              }}
                            />
                          </Link>
                          <div className="flex-1 min-w-0">
                            <Link 
                              href={`/community/companypage/${suggestedCompany.id}`}
                              className="block"
                            >
                              <h4 className="font-semibold text-sm text-gray-800 truncate group-hover:text-pink-600">
                                {suggestedCompany.name}
                              </h4>
                            </Link>
                            <p className="text-xs text-gray-500 truncate">
                              {suggestedCompany.tagline || suggestedCompany.industry}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              {suggestedCompany.location && (
                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                  <MapPinIcon className="w-3 h-3" />
                                  {suggestedCompany.location.split(',')[0]}
                                </span>
                              )}
                            </div>
                          </div>
                          <button 
                            onClick={() => handleFollowCompany(suggestedCompany.id, suggestedCompany.name)}
                            className="text-xs bg-pink-50 text-pink-700 px-3 py-1 rounded-full hover:bg-pink-100 transition-colors whitespace-nowrap"
                          >
                            Follow
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <Globe className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No suggestions available</p>
                    <button
                      onClick={() => router.push('/business/create-page')}
                      className="text-xs text-pink-600 hover:text-pink-700 mt-2"
                    >
                      Create a company page
                    </button>
                  </div>
                )}
              </div>

              {/* Create Company CTA */}
              <div className="bg-gradient-to-r from-pink-500 to-pink-600 rounded-xl p-4 text-white">
                <div className="text-center">
                  <Building className="w-8 h-8 mx-auto mb-2" />
                  <h4 className="font-semibold mb-1">Create Your Company Page</h4>
                  <p className="text-sm text-pink-100 mb-3">
                    Showcase your business and connect with customers
                  </p>
                  <button
                    onClick={createcompany}
                    className="w-full bg-white text-pink-600 font-semibold py-2 rounded-lg hover:bg-pink-50 transition-colors"
                  >
                    Get Started
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CompanyPages;