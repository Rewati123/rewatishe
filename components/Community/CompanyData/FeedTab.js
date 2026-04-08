import React, { useState, useEffect } from 'react';
import { supabase } from "@/lib/supabase";

const FeedTab = () => {
  const [companyPages, setCompanyPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  // Fetch current user from profiles table
  const fetchCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        
        if (error) throw error;
        setCurrentUser(profile);
      }
    } catch (error) {
      console.error('Error fetching current user:', error);
    }
  };

  // Fetch company pages that current user is not following
  const fetchCompanyPagesNotFollowed = async () => {
    if (!currentUser) return;

    try {
      setLoading(true);
      
      console.log("Current User ID:", currentUser.id);
      
      // Step 1: Get companies that current user is following
      const { data: followedCompanies, error: followedError } = await supabase
        .from('company_followers')
        .select('company_id')
        .eq('follower_id', currentUser.id);

      if (followedError) {
        console.error("Followed companies error:", followedError);
        throw followedError;
      }

      const followedCompanyIds = followedCompanies?.map(fc => fc.company_id) || [];
      console.log("Followed Company IDs:", followedCompanyIds);

      // Step 2: Get all companies
      const { data: allCompanies, error: companiesError } = await supabase
        .from('companypages')
        .select('*')
        .limit(20); // Increased limit

      if (companiesError) {
        console.error("All companies error:", companiesError);
        throw companiesError;
      }

      console.log("All Companies:", allCompanies);

      // Step 3: Filter out ONLY companies that user is already following
      // REMOVED: created_by check temporarily for debugging
      const notFollowedCompanies = allCompanies?.filter(
        company => !followedCompanyIds.includes(company.id)
        // && company.created_by !== currentUser.id // Temporarily commented out
      ) || [];

      console.log("Not Followed Companies:", notFollowedCompanies);

      // Step 4: Get follower count for each not followed company
      const companiesWithFollowers = await Promise.all(
        notFollowedCompanies.slice(0, 5).map(async (company) => {
          const { count, error: countError } = await supabase
            .from('company_followers')
            .select('*', { count: 'exact', head: true })
            .eq('company_id', company.id);
          
          if (countError) {
            console.error(`Error counting followers for ${company.name}:`, countError);
            return { ...company, followers: 0 };
          }

          return {
            ...company,
            followers: count || 0
          };
        })
      );
      
      console.log("Final Companies with Followers:", companiesWithFollowers);
      setCompanyPages(companiesWithFollowers);
    } catch (error) {
      console.error('Error fetching company pages:', error);
      // Fallback data - show all companies for testing
      const { data: fallbackCompanies, error: fallbackError } = await supabase
        .from('companypages')
        .select('*')
        .limit(5);
      
      if (!fallbackError && fallbackCompanies) {
        const fallbackWithFollowers = await Promise.all(
          fallbackCompanies.map(async (company) => {
            const { count } = await supabase
              .from('company_followers')
              .select('*', { count: 'exact', head: true })
              .eq('company_id', company.id);
            
            return {
              ...company,
              followers: count || 0
            };
          })
        );
        setCompanyPages(fallbackWithFollowers);
      } else {
        // Hardcoded fallback
        setCompanyPages([
          {
            id: '1',
            name: 'Zyvento Solutions',
            industry: 'IT Services and IT Consulting',
            followers: 1571,
            location: null,
            logo_url: null
          },
          {
            id: '2', 
            name: 'Sarela Pariona Ccoñas',
            industry: 'Construction',
            followers: 7564,
            location: null,
            logo_url: null
          }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchCompanyPagesNotFollowed();
    }
  }, [currentUser]);

  // Handle follow company
  const handleFollowCompany = async (companyId) => {
    if (!currentUser) {
      alert("Please login to follow companies");
      return;
    }

    try {
      // Follow: insert a new row
      const { data, error } = await supabase.from("company_followers").insert([
        {
          company_id: companyId,
          follower_id: currentUser.id,
        },
      ]);

      if (error) {
        console.error("Error following:", error);
        alert("Failed to follow. Try again.");
        return;
      }

      // Remove followed company from list
      setCompanyPages(prev => prev.filter(company => company.id !== companyId));
      
    } catch (error) {
      console.error("Error updating follow status:", error);
      alert("Failed to update follow status. Please try again.");
    }
  };

  // Format follower count
  const formatFollowers = (count) => {
    if (count >= 1000000) {
      return (count / 1000000).toFixed(1) + 'M';
    } else if (count >= 1000) {
      return (count / 1000).toFixed(1) + 'K';
    }
    return count?.toString() || '0';
  };

  // Default company logo with responsive sizing
  const getCompanyLogo = (logoUrl, companyName) => {
    if (logoUrl) return logoUrl;
    
    // Generate initial-based avatar like LinkedIn
    const initials = companyName
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    return `https://ui-avatars.com/api/?name=${initials}&background=0077b5&color=fff&size=128`;
  };

  if (loading) {
    return (
      <div className="w-full max-w-[767px] mx-auto bg-white rounded-lg border border-gray-200 p-4">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
          <div className="border-t border-gray-300 my-4"></div>
          <div className="h-5 bg-gray-200 rounded w-2/3 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-full mb-3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
          <div className="border-t border-gray-300 my-4"></div>
          <div className="h-5 bg-gray-200 rounded w-3/4 mb-4"></div>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="mb-4 last:mb-0">
              <div className="flex items-start space-x-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex-shrink-0"></div>
                <div className="flex-1">
                  <div className="h-5 bg-gray-200 rounded w-2/3 mb-1"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-1"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-full"></div>
                </div>
              </div>
              {i < 5 && <div className="border-t border-gray-100 my-3"></div>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[767px] mx-auto bg-white rounded-lg border border-gray-200 p-4">
      {/* Header - Exact LinkedIn Format */}
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-gray-900">Feed</h1>
        <p className="text-sm text-gray-600 mt-1">
          Join relevant conversations to build brand awareness
        </p>
      </div>

      <div className="border-t border-gray-300 my-4"></div>

      {/* Follow Section - Exact LinkedIn Format */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">
          You can now follow other pages
        </h2>
        <p className="text-sm text-gray-600 mb-3">
          Following and engaging with other pages in your industry is a great way to grow your page's visibility.
        </p>
        <p className="text-sm font-semibold text-gray-900">
          Find Pages to follow
        </p>
      </div>

      <div className="border-t border-gray-300 my-4"></div>

      {/* Company Suggestions - LinkedIn Style Cards */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-4">
          Your Page's followers also follow
        </h3>

        <div className="space-y-4">
          {companyPages.length === 0 ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h4 className="font-semibold text-gray-900 text-sm mb-1">No companies to follow</h4>
              <p className="text-xs text-gray-500">
                {currentUser ? "You're following all suggested companies" : "Please login to see suggestions"}
              </p>
            </div>
          ) : (
            companyPages.map((company) => (
              <div 
                key={company.id} 
                className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow duration-200"
              >
                {/* Company Header with Logo and Name - Fully Responsive */}
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex-shrink-0">
                    <img 
                      src={getCompanyLogo(company.logo_url, company.name)}
                      alt={company.name}
                      className="w-14 h-14 sm:w-12 sm:h-12 md:w-16 md:h-16 rounded-full object-cover border-2 border-gray-200"
                      onError={(e) => {
                        e.target.src = getCompanyLogo(null, company.name);
                      }}
                    />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm sm:text-base md:text-lg leading-tight mb-1 break-words">
                      {company.name}
                    </h4>
                    <p className="text-xs sm:text-sm text-gray-600 leading-tight break-words">
                      {company.industry}
                    </p>
                  </div>
                </div>
                
                {/* Company Details - Fully Responsive */}
                <div className="mb-4 space-y-2">
                  {company.location && (
                    <p className="text-xs sm:text-sm text-gray-500 flex items-center">
                      <span className="mr-2 text-base">📍</span>
                      <span className="break-words">{company.location}</span>
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-gray-500 flex items-center">
                    <span className="mr-2 text-base">👥</span>
                    <span>{formatFollowers(company.followers)} followers</span>
                  </p>
                </div>
                
                {/* Follow Button - Fully Responsive */}
                <button
                  onClick={() => handleFollowCompany(company.id)}
                  className="w-full bg-pink-600 hover:bg-pink-700 text-white font-semibold text-xs sm:text-sm py-2 px-3 border border-pink-600 rounded-full transition-colors duration-200 flex items-center justify-center hover:shadow-sm"
                >
                  <span>+ Follow</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FeedTab;