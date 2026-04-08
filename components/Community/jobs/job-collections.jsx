// components/Jobs/JobCollections.js
'use client';
import React, { useState, useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

const JobCollections = () => {
  const [activeTab, setActiveTab] = useState('Sustainability');
  const [jobCounts, setJobCounts] = useState({});
  const [tabJobs, setTabJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const router = useRouter();
  
  // Check for mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Collections mapping - IMPROVED INDUSTRY MATCHING
  const collections = [
    {
      title: "Sustainability",
      gradient: "from-green-500 to-emerald-600",
      emoji: "🌿",
      slug: "sustainability",
      industry: "Sustainability",
      searchTerms: ["sustainability", "sustainable", "green", "environment", "eco"]
    },
    {
      title: "HR", 
      gradient: "from-blue-500 to-cyan-600",
      emoji: "👥",
      slug: "hr",
      industry: "HR",
      searchTerms: ["hr", "human resources", "recruitment", "talent", "people"]
    },
    {
      title: "Easy Apply",
      gradient: "from-purple-500 to-pink-600", 
      emoji: "⚡",
      slug: "easy-apply",
      isEasyApply: true
    },
    {
      title: "More",
      gradient: "from-gray-500 to-gray-700",
      emoji: "⋯", 
      slug: "more"
    },
    {
      title: "Pharma Manufacturing",
      gradient: "from-red-500 to-orange-600",
      emoji: "🧪",
      slug: "pharma-manufacturing",
      industry: "Pharma Manufacturing",
      searchTerms: ["pharma", "pharmaceutical", "manufacturing", "medicine"]
    },
    {
      title: "Social Impact",
      gradient: "from-teal-500 to-blue-600",
      emoji: "❤️",
      slug: "social-impact", 
      industry: "Social Impact",
      searchTerms: ["social impact", "nonprofit", "ngo", "charity", "community"]
    },
    {
      title: "IT Government",
      gradient: "from-indigo-500 to-purple-600",
      emoji: "🏢",
      slug: "it-government",
      industry: "IT Government",
      searchTerms: ["government", "public sector", "it government", "federal"]
    },
    {
      title: "Hybrid",
      gradient: "from-yellow-500 to-amber-600",
      emoji: "📶",
      slug: "hybrid",
      industry: "Hybrid",
      searchTerms: ["hybrid", "remote", "flexible", "work from home"]
    },
    {
      title: "Operations",
      gradient: "from-blue-600 to-indigo-600",
      emoji: "⚙️",
      slug: "operations",
      industry: "Operations",
      searchTerms: ["operations", "operational", "logistics", "supply chain"]
    },
    {
      title: "Biotech",
      gradient: "from-green-600 to-teal-600", 
      emoji: "🧬",
      slug: "biotech",
      industry: "Biotech",
      searchTerms: ["biotech", "biotechnology", "life sciences", "biology"]
    },
    {
      title: "Remote",
      gradient: "from-purple-600 to-pink-600",
      emoji: "🏠",
      slug: "remote",
      industry: "Remote",
      searchTerms: ["remote", "work from home", "wfh", "telecommute"]
    }
  ];

  // Function to check if job matches industry (case insensitive, partial match)
  const doesJobMatchIndustry = (jobIndustry, collection) => {
    if (!jobIndustry) return false;
    
    const jobIndustryLower = jobIndustry.toLowerCase().trim();
    
    // Exact industry match
    if (collection.industry && jobIndustryLower === collection.industry.toLowerCase()) {
      return true;
    }
    
    // Search terms match
    if (collection.searchTerms) {
      return collection.searchTerms.some(term => 
        jobIndustryLower.includes(term.toLowerCase())
      );
    }
    
    return false;
  };

  // Fetch job counts for all collections - WITH IMPROVED MATCHING
  useEffect(() => {
    const fetchJobCounts = async () => {
      try {
        setLoading(true);
        const counts = {};

        // First get ALL active jobs once
        const { data: allActiveJobs, error: jobsError } = await supabase
          .from('jobs')
          .select('id, industry, is_easy_apply')
          .eq('is_active', true)
          .gte('expires_at', new Date().toISOString());

        if (jobsError) {
          console.error('Error fetching all jobs:', jobsError);
          return;
        }

        // Calculate counts for each collection
        for (const collection of collections) {
          let count = 0;

          if (allActiveJobs) {
            if (collection.industry || collection.searchTerms) {
              // Industry-based collections
              count = allActiveJobs.filter(job => 
                doesJobMatchIndustry(job.industry, collection)
              ).length;
            } else if (collection.isEasyApply) {
              // Easy Apply collection
              count = allActiveJobs.filter(job => job.is_easy_apply).length;
            } else if (collection.title === "More") {
              // "More" collection - show count of ALL jobs
              count = allActiveJobs.length;
            }
          }

          counts[collection.slug] = count;
        }

        setJobCounts(counts);

      } catch (error) {
        console.error('Error fetching job counts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchJobCounts();
  }, []);

  // Fetch jobs for active tab - WITH IMPROVED MATCHING
  useEffect(() => {
    const fetchTabJobs = async () => {
      if (!showJobListings) return;

      try {
        const activeCollection = collections.find(col => col.title === activeTab);
        if (!activeCollection) return;

        // First get all active jobs
        let query = supabase
          .from('jobs')
          .select('*')
          .eq('is_active', true)
          .gte('expires_at', new Date().toISOString());

        const { data: allJobs, error } = await query.order('created_at', { ascending: false });

        if (!error && allJobs) {
          // Filter jobs based on active collection
          let filteredJobs = [];
          
          if (activeCollection.industry || activeCollection.searchTerms) {
            // Industry-based filtering
            filteredJobs = allJobs.filter(job => 
              doesJobMatchIndustry(job.industry, activeCollection)
            );
          } else if (activeCollection.isEasyApply) {
            // Easy Apply filtering
            filteredJobs = allJobs.filter(job => job.is_easy_apply);
          }

          // Limit to 5 jobs for display
          setTabJobs(filteredJobs.slice(0, 5));
        } else {
          console.error(`Error fetching jobs for ${activeTab}:`, error);
          setTabJobs([]);
        }
      } catch (error) {
        console.error('Error fetching tab jobs:', error);
        setTabJobs([]);
      }
    };

    fetchTabJobs();
  }, [activeTab]);

  // Format job count for display
  const formatJobCount = (count) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}k`;
    }
    return `${count}`;
  };

  // Handle card click
  const handleCardClick = (collection) => {
    if (collection.title === "More") {
      return;
    }
    const url = `/community/jobs/collections/${collection.slug}`;
    router.push(url);
  };

  // Handle "Show all" click
  const handleShowAll = () => {
    router.push('/community/jobs/collections');
  };

  // First 4 collections for tabs
  const tabCollections = collections.slice(0, 4);
  // All collections for "More" tab
  const allCollections = collections;

  // Check if current tab should show job listings
  const showJobListings = ['Sustainability', 'HR', 'Easy Apply'].includes(activeTab);

  // Format job for display
  const formatJobForDisplay = (job) => {
    return {
      id: job.id,
      title: job.title,
      company: job.company_name,
      location: job.location,
      status: job.applicants_count > 0 ? 'Actively reviewing' : 'New',
      easyApply: job.is_easy_apply,
      promoted: job.is_promoted,
      posted: formatTimeAgo(job.created_at),
      industry: job.industry
    };
  };

  // Format time ago
  const formatTimeAgo = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return "1d ago";
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)}w ago`;
    return `${Math.ceil(diffDays / 30)}mo ago`;
  };

  return (
    <div className="bg-white rounded-lg border border-gray-300 shadow-sm p-3 md:p-4">
      {/* Header - Responsive */}
      <div className="flex items-center justify-between mb-3 md:mb-4">
        <h2 className="text-base md:text-lg font-bold text-gray-900">
          Explore job collections
        </h2>
        <button 
          className="flex items-center text-blue-600 hover:text-blue-700 font-medium text-xs md:text-sm"
          onClick={handleShowAll}
        >
          Show all
          <ChevronRight className="w-3 h-3 md:w-4 md:h-4 ml-1" />
        </button>
      </div>

      {/* Tabs - Horizontal Scrollable on Mobile */}
      <div className="relative mb-4">
        <div className={`${isMobile ? 'overflow-x-auto scrollbar-hide' : ''} flex border-b border-gray-200`}>
          <div className={`${isMobile ? 'flex min-w-full' : 'flex'} gap-1`}>
            {tabCollections.map((collection, index) => (
              <button
                key={index}
                className={`px-3 md:px-4 py-2 text-xs md:text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  activeTab === collection.title
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => setActiveTab(collection.title)}
              >
                {collection.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content based on active tab */}
      {showJobListings ? (
        // Show job listings for Sustainability, HR, Easy Apply tabs
        <div className="space-y-3 md:space-y-4">
          {loading ? (
            // Loading skeleton - Responsive
            Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-3 md:p-4 animate-pulse">
                <div className="flex justify-between items-start">
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                  </div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
              </div>
            ))
          ) : tabJobs.length > 0 ? (
            tabJobs.map((job) => {
              const displayJob = formatJobForDisplay(job);
              return (
                <div 
                  key={job.id} 
                  className="border border-gray-200 rounded-lg p-3 md:p-4 hover:shadow-md transition-shadow active:bg-gray-50 cursor-pointer"
                  onClick={() => router.push(`/community/jobs/${job.id}`)}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1 mb-1">
                        <h3 className="font-semibold text-gray-900 text-sm md:text-base break-words">
                          {displayJob.title}
                        </h3>
                        {displayJob.promoted && (
                          <span className="bg-blue-100 text-blue-800 text-xs px-1.5 md:px-2 py-0.5 rounded whitespace-nowrap">
                            Promoted
                          </span>
                        )}
                      </div>
                      <p className="text-gray-700 text-xs md:text-sm mt-1 break-words">
                        {displayJob.company} • {displayJob.location}
                      </p>
                      <p className="text-gray-500 text-xs mt-1 break-words">
                        Industry: {displayJob.industry || 'Not specified'}
                      </p>
                      {displayJob.status && (
                        <p className="text-green-600 text-xs mt-1">
                          {displayJob.status}
                        </p>
                      )}
                    </div>
                    {displayJob.easyApply && (
                      <span className="bg-purple-100 text-purple-800 text-xs px-1.5 md:px-2 py-1 rounded whitespace-nowrap">
                        Easy Apply
                      </span>
                    )}
                  </div>
                  {displayJob.posted && (
                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-gray-100">
                      <p className="text-gray-500 text-xs">{displayJob.posted}</p>
                      <button className="text-blue-600 hover:text-blue-700 text-xs md:text-sm font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors">
                        Apply Now →
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-6 md:py-8">
              <p className="text-gray-500 text-sm">No jobs found for {activeTab}</p>
              <p className="text-gray-400 text-xs mt-2">
                Check back later for new opportunities
              </p>
            </div>
          )}
        </div>
      ) : (
        // Show collections grid for More tab - Responsive Grid
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3">
          {allCollections.map((collection, index) => {
            const jobCount = jobCounts[collection.slug] || 0;
            const displayCount = loading ? '...' : formatJobCount(jobCount);
            
            return (
              <div
                key={index}
                className="group cursor-pointer transform transition-all duration-200 active:scale-95"
                onClick={() => handleCardClick(collection)}
              >
                <div className={`bg-white border border-gray-200 rounded-lg p-2.5 md:p-3 hover:border-gray-300 hover:shadow-md transition-all duration-200 ${
                  collection.title === "More" ? "opacity-60 cursor-default" : ""
                }`}>
                  {/* Emoji with Gradient Background - Responsive sizing */}
                  <div className={`w-8 h-8 md:w-10 md:h-10 rounded-lg bg-gradient-to-r ${collection.gradient} flex items-center justify-center mb-1.5 md:mb-2 text-base md:text-lg`}>
                    {collection.emoji}
                  </div>
                  
                  {/* Title - Responsive text */}
                  <h3 className={`font-medium text-gray-900 ${isMobile ? 'text-[11px]' : 'text-xs md:text-sm'} mb-0.5 md:mb-1 group-hover:text-blue-600 transition-colors leading-tight break-words`}>
                    {collection.title}
                  </h3>
                  
                  {/* Job Count - Dynamic */}
                  <p className="text-[10px] md:text-xs text-gray-500">
                    {displayCount} {!loading && jobCount !== 1 ? 'jobs' : 'job'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add scrollbar hide styles for mobile */}
      <style jsx>{`
        @media (max-width: 768px) {
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        }
      `}</style>
    </div>
  );
};

export default JobCollections;