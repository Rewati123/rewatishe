// components/Collectionpage.js
'use client';
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Users, MapPin, Calendar, ExternalLink, Check, Building2, Globe, ChevronDown } from 'lucide-react';

const Collectionpage = () => {
  const params = useParams();
  const collectionName = params?.slug;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedJob, setSelectedJob] = useState(0);
  const [showJobList, setShowJobList] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [companyData, setCompanyData] = useState(null);
  const [companyLoading, setCompanyLoading] = useState(false);
  const dropdownRef = useRef(null);

  // Check if coming from search
  const isFromSearch = searchParams.get('fromSearch') === 'true';

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Collections mapping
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

  // Enhanced company data fetch with debugging
  useEffect(() => {
    const fetchCompanyData = async () => {
      if (!jobs || jobs.length === 0 || selectedJob === null || !jobs[selectedJob]) {
        console.log('❌ No valid job selected for company data fetch');
        setCompanyData(null);
        return;
      }

      try {
        setCompanyLoading(true);
        const currentJob = jobs[selectedJob];
        const companyName = currentJob.company_name?.trim();
        
        if (!companyName) {
          console.log('❌ Company name is empty');
          setCompanyData(null);
          return;
        }

        console.log('🔍 STEP 1: Fetching company data for:', companyName);
        
        // First, let's check what companies exist in companypages
        console.log('🔍 STEP 2: Checking all companies in companypages table...');
        const { data: allCompanies, error: allCompaniesError } = await supabase
          .from('companypages')
          .select('name, id')
          .limit(10);

        if (allCompaniesError) {
          console.log('❌ Error fetching all companies:', allCompaniesError);
        } else {
          console.log('📋 Available companies in companypages:', allCompanies);
        }

        // Now try to find the specific company
        console.log('🔍 STEP 3: Searching for exact match...');
        let companyData;
        const { data: exactMatchData, error: exactMatchError } = await supabase
          .from('companypages')
          .select('*')
          .eq('name', companyName)
          .single();

        if (exactMatchError) {
          console.log('❌ Company not found with exact match:', exactMatchError);
          console.log('🔍 STEP 4: Trying case-insensitive search...');
          
          // Try case-insensitive search
          const { data: caseInsensitiveData, error: caseInsensitiveError } = await supabase
            .from('companypages')
            .select('*')
            .ilike('name', companyName)
            .single();

          if (caseInsensitiveError) {
            console.log('❌ Company not found with case-insensitive match:', caseInsensitiveError);
            console.log('🔍 STEP 5: Trying partial match...');
            
            // Try partial match
            const { data: partialData, error: partialError } = await supabase
              .from('companypages')
              .select('*')
              .ilike('name', `%${companyName}%`)
              .single();

            if (partialError) {
              console.log('❌ Company not found with partial match:', partialError);
              console.log('💡 SOLUTION: Company does not exist in companypages table');
              console.log('💡 Add this company to companypages table to see company details');
              setCompanyData(null);
              return;
            }

            console.log('✅ Company found with partial match:', partialData);
            companyData = partialData;
          } else {
            console.log('✅ Company found with case-insensitive match:', caseInsensitiveData);
            companyData = caseInsensitiveData;
          }
        } else {
          console.log('✅ Company found with exact match:', exactMatchData);
          companyData = exactMatchData;
        }

        // Fetch follower count
        console.log('👥 Fetching follower count for company:', companyData.id);
        const { count: followersCount, error: followersError } = await supabase
          .from('company_followers')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', companyData.id);

        const realFollowerCount = followersError ? 0 : (followersCount || 0);
        console.log(`✅ Follower count: ${realFollowerCount}`);

        setCompanyData({
          ...companyData,
          follower_count: realFollowerCount
        });

      } catch (error) {
        console.error('❌ Error in company data fetch:', error);
        setCompanyData(null);
      } finally {
        setCompanyLoading(false);
      }
    };

    if (jobs.length > 0) {
      fetchCompanyData();
    }
  }, [selectedJob, jobs]);

  // Fetch jobs based on collection slug
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        setLoading(true);
        
        if (!collectionName) {
          console.log('❌ ERROR: collectionName is undefined or empty');
          setJobs([]);
          return;
        }

        // Get the current collection details
        const currentCollection = collections.find(col => col.slug === collectionName);
        console.log('🔍 Current collection found:', currentCollection);

        if (!currentCollection) {
          console.log('❌ ERROR: No collection found for slug:', collectionName);
          setJobs([]);
          return;
        }

        // Build query
        let query = supabase
          .from('jobs')
          .select('*')
          .eq('is_active', true)
          .gte('expires_at', new Date().toISOString());

        // Apply specific filters
        if (currentCollection.isEasyApply) {
          console.log('🎯 FILTER: Easy Apply jobs');
          query = query.eq('is_easy_apply', true);
        } 
        else if (currentCollection.industry) {
          console.log(`🎯 FILTER: Industry = "${currentCollection.industry}"`);
          
          if (currentCollection.slug === 'hr') {
            console.log('🔍 SPECIAL HR FILTER APPLIED');
            query = query.or('industry.ilike.%HR%,industry.ilike.%human resources%,industry.ilike.%hr%');
          } else {
            query = query.eq('industry', currentCollection.industry);
          }
        }

        console.log('📡 Executing filtered query...');
        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
          console.error('❌ QUERY ERROR:', error);
          throw error;
        }

        console.log(`✅ QUERY RESULTS: ${data?.length || 0} jobs found`);
        
        // Debug: Check company names in jobs
        if (data && data.length > 0) {
          console.log('🏢 Companies in jobs:');
          data.forEach((job, index) => {
            console.log(`${index + 1}. "${job.company_name}"`);
          });
        }

        setJobs(data || []);
        
      } catch (error) {
        console.error('❌ FINAL ERROR:', error);
        setJobs([]);
      } finally {
        setLoading(false);
      }
    };

    if (collectionName) {
      fetchJobs();
    } else {
      setLoading(false);
    }
  }, [collectionName, params]);

  // Collection ke hisaab se title change karo
  const getCollectionTitle = (slug) => {
    if (!slug) return 'All Jobs';
    const collection = collections.find(col => col.slug === slug);
    return collection ? `${collection.title} Jobs` : 'All Jobs';
  };

  const getCollectionDescription = (slug) => {
    if (!slug) return 'Find your perfect job opportunity';
    const descMap = {
      'sustainability': 'Green jobs and sustainable opportunities',
      'hr': 'Human Resources and talent management roles', 
      'easy-apply': 'Quick apply job opportunities',
      'pharma-manufacturing': 'Pharmaceutical manufacturing careers',
      'social-impact': 'Make a difference with social impact roles',
      'it-government': 'Government IT and technology positions',
      'hybrid': 'Flexible hybrid work opportunities',
      'operations': 'Business operations and management roles',
      'biotech': 'Biotechnology and life sciences careers',
      'remote': 'Work from anywhere opportunities'
    };
    return descMap[slug] || 'Find your perfect job opportunity';
  };

  const pageTitle = collectionName ? getCollectionTitle(collectionName) : 'All Jobs';
  const pageDescription = collectionName ? getCollectionDescription(collectionName) : 'Find your perfect job opportunity';

  // Format job data for display
  const formatJobForDisplay = (job) => {
    if (!job) return null;
    
    const workplaceType = job.is_remote ? 'Remote' : 'On-site';
    const jobTypeMap = {
      'full-time': 'Full-time',
      'part-time': 'Part-time', 
      'contract': 'Contract',
      'internship': 'Internship',
      'remote': 'Remote'
    };

    return {
      id: job.id,
      title: job.title || 'No title',
      company: job.company_name || 'Unknown company',
      location: job.location || 'Location not specified',
      status: job.applicants_count > 0 ? 'Actively reviewing applicants' : 'New',
      easyApply: job.is_easy_apply,
      time: formatTimeAgo(job.created_at),
      clicks: job.applicants_count > 0 ? `${job.applicants_count} applicants` : 'New posting',
      responses: 'Responses managed professionally',
      workplaceType: workplaceType,
      jobType: jobTypeMap[job.job_type] || job.job_type,
      description: job.description,
      requirements: job.requirements,
      benefits: job.benefits,
      experience_level: job.experience_level,
      salary_range: job.salary_range,
      is_promoted: job.is_promoted,
      industry: job.industry
    };
  };

  // Format time ago
  const formatTimeAgo = (dateString) => {
    if (!dateString) return "Recently";
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return `${Math.ceil(diffDays / 30)} months ago`;
  };

  // Generate responsibilities from description
  const generateResponsibilities = (description) => {
    if (!description) return [];
    
    const sentences = description.split('.').filter(sentence => 
      sentence.trim().length > 20
    ).slice(0, 5);
    
    return sentences.map(sentence => sentence.trim() + '.');
  };

  // Generate skills from requirements
  const generateSkills = (requirements) => {
    if (!requirements) return [
      "Strong communication skills",
      "Team collaboration",
      "Problem-solving abilities",
      "Adaptability and learning mindset"
    ];
    
    const skills = requirements.split(/[,.;]/).filter(skill => 
      skill.trim().length > 10
    ).slice(0, 8);
    
    return skills.length > 0 ? skills : [
      "Excellent verbal and written communication",
      "Ability to work in a team environment",
      "Strong analytical and problem-solving skills",
      "Quick learner with adaptability",
      "Attention to detail and quality",
      "Time management and organizational skills"
    ];
  };

  // Format employee size
  const formatEmployeeSize = (size) => {
    if (!size) return null;
    const sizeMap = {
      '1-10': '1-10 employees',
      '11-50': '11-50 employees',
      '51-200': '51-200 employees',
      '201-500': '201-500 employees',
      '501-1000': '501-1,000 employees',
      '1001-5000': '1,001-5,000 employees',
      '5001-10000': '5,001-10,000 employees',
      '10001+': '10,001+ employees'
    };
    return sizeMap[size] || size;
  };

  // Format follower count
  const formatFollowerCount = (count) => {
    if (!count || count === 0) return "0 followers";
    
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M followers`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K followers`;
    }
    return `${count.toLocaleString()} followers`;
  };

  // Mobile view toggle handler
  const handleJobSelect = (index) => {
    console.log('📱 Mobile job selected:', index, jobs[index]?.title);
    setSelectedJob(index);
    setShowJobList(false);
  };

  // Dropdown handlers
  const handleShareLinkedIn = () => {
    const job = displayJobs[selectedJob];
    const shareText = `Check out this ${job.title} position at ${job.company} on JobPortal!`;
    const shareUrl = window.location.href;
    const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}&summary=${encodeURIComponent(shareText)}`;
    window.open(linkedInUrl, '_blank');
    setDropdownOpen(false);
  };

  const handleSendMessage = () => {
    // Implement send message functionality
    console.log('Send message functionality');
    setDropdownOpen(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href)
      .then(() => {
        alert('Link copied to clipboard!');
      })
      .catch(err => {
        console.error('Failed to copy link: ', err);
      });
    setDropdownOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading {pageTitle.toLowerCase()}...</p>
        </div>
      </div>
    );
  }

  if (!collectionName) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Page Error</h2>
          <p className="text-gray-600 mb-4">Collection not specified in URL</p>
          <button 
            onClick={() => window.history.back()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!jobs || jobs.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No {pageTitle} Found</h2>
          <p className="text-gray-600 mb-4">
            No {pageTitle.toLowerCase()} available at the moment.
          </p>
          <button 
            onClick={() => window.history.back()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const displayJobs = jobs.map(formatJobForDisplay).filter(job => job !== null);
  const currentDisplayJob = displayJobs[selectedJob];
  const currentJob = jobs[selectedJob];

  return (
<div className="min-h-screen bg-gray-50">
  {/* Conditional Header - Show search header when coming from search */}
  {isFromSearch ? (
    /* Search Header (Screenshot Style) */
    <div className="bg-white border-b border-gray-200">
      <div className="px-4 py-3">
        {/* Single Row - All Filters and Info */}
        <div className="flex items-center justify-between">
          {/* Left Side - Filters */}
          <div className="flex items-center gap-2">
            {/* Date Posted Filter */}
            <div className="relative group">
              <button className="flex items-center gap-1 cursor-pointer px-3 py-1.5 rounded-lg border border-gray-300 hover:border-gray-400 bg-white transition-all duration-200">
                <span className="text-sm text-gray-700">Date posted</span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              {/* Dropdown Menu */}
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Date posted</div>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Past 24 hours</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Past week</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Past month</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-blue-600 font-medium">Any time</button>
                </div>
              </div>
            </div>

            {/* Company Filter */}
            <div className="relative group">
              <button className="flex items-center gap-1 cursor-pointer px-3 py-1.5 rounded-lg border border-gray-300 hover:border-gray-400 bg-white transition-all duration-200">
                <span className="text-sm text-gray-700">Company</span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              {/* Dropdown Menu */}
              <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Company</div>
                  <div className="p-3">
                    <input 
                      type="text" 
                      placeholder="Search companies..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">All companies</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Startups</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">MNCs</button>
                </div>
              </div>
            </div>

            {/* Easy Apply Filter */}
            <div className="relative group">
              <button className="flex items-center gap-1 cursor-pointer px-3 py-1.5 rounded-lg border border-pink-300 hover:border-pink-400 bg-pink-50 transition-all duration-200">
                <span className="text-sm text-pink-700">Easy Apply</span>
                <ChevronDown className="w-4 h-4 text-pink-600" />
              </button>
              {/* Dropdown Menu */}
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Apply Type</div>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600 flex items-center justify-between">
                    Easy Apply
                    <div className="w-4 h-4 border border-gray-300 rounded"></div>
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600 flex items-center justify-between">
                    Quick Apply
                    <div className="w-4 h-4 border border-gray-300 rounded"></div>
                  </button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-blue-600 font-medium">All apply types</button>
                </div>
              </div>
            </div>

            {/* Under 10 Applicants Filter */}
            <div className="relative group">
              <button className="flex items-center gap-1 cursor-pointer px-3 py-1.5 rounded-lg border border-gray-300 hover:border-gray-400 bg-white transition-all duration-200">
                <span className="text-sm text-gray-700">Under 10 applicants</span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              {/* Dropdown Menu */}
              <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Applicants</div>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Under 10 applicants</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Under 25 applicants</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Under 50 applicants</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-blue-600 font-medium">Any number</button>
                </div>
              </div>
            </div>

            {/* In My Network Filter */}
            <div className="relative group">
              <button className="flex items-center gap-1 cursor-pointer px-3 py-1.5 rounded-lg border border-gray-300 hover:border-gray-400 bg-white transition-all duration-200">
                <span className="text-sm text-gray-700">In my network</span>
                <ChevronDown className="w-4 h-4 text-gray-500" />
              </button>
              {/* Dropdown Menu */}
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Network</div>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">In my network</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">2nd connections</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">3rd+ connections</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-blue-600 font-medium">All networks</button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - AI Badge */}
          <div className="text-xs text-blue-600 font-medium bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200">
            AI-powered search is in beta
          </div>
        </div>

        {/* Second Row - Results Count and Location with Dropdown */}
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900">99+ results</span>
            <span className="text-gray-400">•</span>
            
            {/* Location Dropdown */}
            <div className="relative group">
              <button className="flex items-center gap-1 cursor-pointer">
                <span className="text-sm text-gray-600 hover:text-blue-600">Gurugram (40 km)</span>
                <ChevronDown className="w-4 h-4 text-gray-400 hover:text-blue-600" />
              </button>
              {/* Location Dropdown Menu */}
              <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                <div className="py-2">
                  <div className="px-3 py-2 text-sm font-medium text-gray-700 border-b border-gray-100">Location</div>
                  <div className="p-3">
                    <input 
                      type="text" 
                      placeholder="Search location..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Gurugram, Haryana</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Delhi, NCR</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Bangalore, Karnataka</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-gray-600">Hyderabad, Telangana</button>
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 text-blue-600 font-medium">All India</button>
                </div>
              </div>
            </div>
          </div>
          
          {/* How promoted jobs are ranked */}
          <div className="text-xs text-gray-500 hover:text-gray-700 cursor-pointer">
            How promoted jobs are ranked
          </div>
        </div>
      </div>
    </div>
  )  : (
    /* Original Header (Collections Style) */
    <>
      <div className="bg-white border-b border-gray-200 px-4 py-4">
        <h1 className="text-xl font-bold text-gray-900">{pageTitle}</h1>
        <p className="text-gray-600 text-sm mt-1">{pageDescription}</p>
        <p className="text-gray-500 text-xs mt-1">{jobs.length} jobs found</p>
      </div>

      {/* Horizontal Scroll Category Row */}
      <div className="w-full overflow-x-auto scrollbar-hide mt-3 bg-white border-b border-gray-200">
        <div className="flex items-center gap-6 min-w-max px-4 py-3">
          {collections.map((collection, index) => (
            <div 
              key={index}
              className={`flex items-center gap-2 flex-shrink-0 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                collectionName === collection.slug 
                  ? 'bg-blue-50 border border-blue-200' 
                  : 'hover:bg-gray-50'
              }`}
              onClick={() => {
                window.location.href = `/community/jobs/collections/${collection.slug}`;
              }}
            >
              <span className="text-xl">{collection.emoji}</span>
              <span className={`text-sm font-medium ${
                collectionName === collection.slug ? 'text-blue-600' : 'text-gray-700'
              }`}>
                {collection.title}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  )}

  {/* Rest of the code remains the same */}
  {/* Mobile Toggle Buttons */}
  <div className="lg:hidden border-b border-gray-200 bg-white">
    <div className="flex">
      <button
        onClick={() => setShowJobList(true)}
        className={`flex-1 py-3 text-center font-medium text-sm ${
          showJobList 
            ? 'text-blue-600 border-b-2 border-blue-600' 
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        Job List ({displayJobs.length})
      </button>
      <button
        onClick={() => setShowJobList(false)}
        className={`flex-1 py-3 text-center font-medium text-sm ${
          !showJobList 
            ? 'text-blue-600 border-b-2 border-blue-600' 
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        Job Details
      </button>
    </div>
  </div>

  <div className="flex h-[calc(100vh-136px)] sm:h-[calc(100vh-120px)]">
    {/* Job List - Left Side */}
    <div className={`
      ${showJobList ? 'block' : 'hidden'} 
      lg:block w-full lg:w-1/3 border-r border-gray-200 overflow-y-auto bg-white
    `}>
      <div className="p-1 sm:p-2">
        {displayJobs.map((job, index) => (
          <div 
            key={job.id} 
            className={`p-2 border border-gray-200 rounded mb-1 cursor-pointer hover:bg-blue-50 transition-colors ${
              selectedJob === index ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''
            }`}
            onClick={() => handleJobSelect(index)}
          >
            <div className="space-y-0.5">
              <h3 className="font-semibold text-gray-900 text-xs leading-tight line-clamp-2">{job.title}</h3>
              <div className="text-gray-700 text-xs">{job.company}</div>
              <div className="text-gray-600 text-xs">{job.location}</div>
            </div>
            
            <div className="flex justify-between items-center mt-1">
              {job.easyApply && (
                <div className="flex items-center text-green-600 text-xs">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                  Easy Apply
                </div>
              )}
              <div className="text-gray-500 text-xs">{job.time}</div>
            </div>
          </div>
        ))}
      </div>
    </div>

    {/* Job Details - Right Side */}
    <div className={`
      ${!showJobList ? 'block' : 'hidden'} 
      lg:block flex-1 overflow-y-auto bg-white
    `}>
      {currentDisplayJob && (
        <div className="max-w-4xl mx-auto p-3 sm:p-4 lg:p-6">
          {/* Header with logo and actions */}
          <div className="flex justify-between items-start mb-4 sm:mb-6">
            <div className="flex items-center space-x-3 sm:space-x-4">
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 bg-blue-100 rounded-lg flex items-center justify-center font-semibold text-blue-600 text-sm sm:text-base">
                {currentDisplayJob.company?.substring(0, 3).toUpperCase() || 'COM'}
              </div>
              <div>
                <div className="font-semibold text-gray-900 text-sm sm:text-base">{currentDisplayJob.company}</div>
                {currentDisplayJob.industry && (
                  <div className="text-gray-500 text-xs">{currentDisplayJob.industry}</div>
                )}
              </div>
            </div>
            
            <div className="relative" ref={dropdownRef}>
              <div className="flex space-x-1 sm:space-x-2">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="px-2 py-1 sm:px-3 sm:py-1.5 lg:px-4 lg:py-2 border border-gray-300 rounded-full text-gray-700 hover:bg-gray-50 text-xs sm:text-sm font-medium"
                >
                  Share
                </button>
                <button className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 flex items-center justify-center border border-gray-300 rounded-full text-gray-600 hover:bg-gray-50 text-sm">
                  ⋯
                </button>
              </div>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 shadow-lg rounded-lg py-2 z-[999]">
                  <button 
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                    onClick={handleShareLinkedIn}
                  >
                    Share on LinkedIn
                  </button>
                  <button 
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                    onClick={handleSendMessage}
                  >
                    Send in a message
                  </button>
                  <div className="border-t my-2"></div>
                  <button 
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                    onClick={handleCopyLink}
                  >
                    Copy link
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Job Title Section */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-1 sm:mb-2">{currentDisplayJob.title}</h1>
            <div className="text-gray-700 mb-1 text-sm sm:text-base">{currentDisplayJob.company}</div>
            <div className="text-gray-600 mb-3 sm:mb-4 text-xs sm:text-sm">{currentDisplayJob.location}</div>
            
            {currentDisplayJob.time && (
              <div className="space-y-0.5 sm:space-y-1 text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4">
                <div>{currentDisplayJob.time}</div>
                <div>{currentDisplayJob.clicks}</div>
                <div>{currentDisplayJob.responses}</div>
              </div>
            )}
            
            {/* Preference Tags */}
            <div className="space-y-2 sm:space-y-3 mb-4 sm:mb-6">
              {currentDisplayJob.workplaceType && (
                <div className="flex items-start space-x-2 sm:space-x-3 p-2 sm:p-3 bg-green-50 rounded-lg">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 bg-green-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs mt-0.5 flex-shrink-0">✓</div>
                  <div className="min-w-0">
                    <div className="font-medium text-green-800 text-sm sm:text-base">{currentDisplayJob.workplaceType}</div>
                    <div className="text-green-600 text-xs sm:text-sm leading-tight">Matches your job preferences, workplace type is {currentDisplayJob.workplaceType}.</div>
                  </div>
                </div>
              )}
              {currentDisplayJob.jobType && (
                <div className="flex items-start space-x-2 sm:space-x-3 p-2 sm:p-3 bg-blue-50 rounded-lg">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 bg-blue-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs mt-0.5 flex-shrink-0">✓</div>
                  <div className="min-w-0">
                    <div className="font-medium text-blue-800 text-sm sm:text-base">{currentDisplayJob.jobType}</div>
                    <div className="text-blue-600 text-xs sm:text-sm leading-tight">Matches your job preferences, job type is {currentDisplayJob.jobType}.</div>
                  </div>
                </div>
              )}
              {currentDisplayJob.salary_range && (
                <div className="flex items-start space-x-2 sm:space-x-3 p-2 sm:p-3 bg-yellow-50 rounded-lg">
                  <div className="w-4 h-4 sm:w-5 sm:h-5 bg-yellow-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs mt-0.5 flex-shrink-0">₹</div>
                  <div className="min-w-0">
                    <div className="font-medium text-yellow-800 text-sm sm:text-base">Salary: {currentDisplayJob.salary_range}</div>
                    <div className="text-yellow-600 text-xs sm:text-sm leading-tight">Competitive compensation package.</div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Action Buttons */}
            <div className="flex space-x-2 sm:space-x-3 mb-3 sm:mb-4">
              <button 
                className="px-4 py-2 sm:px-5 sm:py-2 lg:px-6 lg:py-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 font-medium text-sm sm:text-base w-full sm:w-auto"
                onClick={() => {
                  if (currentDisplayJob?.id) {
                    router.push(`/community/jobs/${currentDisplayJob.id}/apply`);
                  }
                }}
              >
                {currentDisplayJob?.easyApply ? 'Easy Apply' : 'Apply'}
              </button>
              <button className="px-4 py-2 sm:px-5 sm:py-2 lg:px-6 lg:py-2 border border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 font-medium text-sm sm:text-base w-full sm:w-auto">
                Save
              </button>
            </div>
            
            <div className="text-gray-500 text-xs sm:text-sm text-center sm:text-left">
              Save {currentDisplayJob.title} at {currentDisplayJob.company}
            </div>
          </div>

          {/* Job Description */}
          <div className="space-y-4 sm:space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2 sm:mb-4">About the job</h2>
              <p className="text-gray-700 leading-relaxed text-sm sm:text-base">{currentDisplayJob.description}</p>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Responsibilities Of The Role Include</h3>
              <ul className="space-y-1 sm:space-y-2 text-gray-700 text-sm sm:text-base">
                {generateResponsibilities(currentDisplayJob.description).map((responsibility, index) => (
                  <li key={index} className="flex items-start">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-1.5 sm:mt-2 mr-2 sm:mr-3 flex-shrink-0"></span>
                    <span className="flex-1">{responsibility}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Required Skills</h3>
              <ul className="space-y-1 sm:space-y-2 text-gray-700 text-sm sm:text-base">
                {generateSkills(currentDisplayJob.requirements).map((skill, index) => (
                  <li key={index} className="flex items-start">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full mt-1.5 sm:mt-2 mr-2 sm:mr-3 flex-shrink-0"></span>
                    <span className="flex-1">{skill}</span>
                  </li>
                ))}
              </ul>
            </div>

            {currentDisplayJob.experience_level && (
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Experience Level</h3>
                <p className="text-gray-700 text-sm sm:text-base capitalize">{currentDisplayJob.experience_level}</p>
              </div>
            )}

            {currentDisplayJob.benefits && (
              <div>
                <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 sm:mb-3">Benefits</h3>
                <div className="space-y-2 sm:space-y-3">
                  {currentDisplayJob.benefits.split('\n').map((benefit, index) => (
                    benefit.trim() && (
                      <div key={index} className="flex items-start">
                        <span className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 sm:mt-2 mr-2 sm:mr-3 flex-shrink-0"></span>
                        <span className="text-gray-700 text-sm sm:text-base">{benefit.trim()}</span>
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}

            {/* Dynamic Company Card */}
            {companyData && (
              <div className="mt-6 sm:mt-8">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">About the company</h2>
                
                <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                  <div className="p-4 sm:p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        {companyData.logo_url ? (
                          <img 
                            src={companyData.logo_url} 
                            alt={`${companyData.name} logo`}
                            className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg object-cover border border-gray-200"
                          />
                        ) : (
                          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center font-bold text-white text-lg sm:text-xl">
                            {companyData.name?.substring(0, 2).toUpperCase() || 'CO'}
                          </div>
                        )}
                        <div>
                          <h3 className="font-bold text-gray-900 text-lg sm:text-xl">{companyData.name}</h3>
                          {companyData.follower_count !== undefined && (
                            <p className="text-gray-600 text-sm sm:text-base mt-1">
                              {formatFollowerCount(companyData.follower_count)}
                            </p>
                          )}
                        </div>
                      </div>
                      <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-full hover:bg-gray-50 font-medium text-sm sm:text-base flex items-center space-x-2">
                        <Check size={16} />
                        <span>Following</span>
                      </button>
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                      {/* Company Details */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm text-gray-600">
                        {companyData.industry && (
                          <div className="flex items-center space-x-2">
                            <Building2 size={16} className="text-gray-400" />
                            <span>{companyData.industry}</span>
                          </div>
                        )}
                        
                        {companyData.size && (
                          <>
                            <div className="hidden sm:block w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                            <div className="flex items-center space-x-2">
                              <Users size={16} className="text-gray-400" />
                              <span>{formatEmployeeSize(companyData.size)}</span>
                            </div>
                          </>
                        )}
                        
                        {companyData.location && (
                          <>
                            <div className="hidden sm:block w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
                            <div className="flex items-center space-x-2">
                              <MapPin size={16} className="text-gray-400" />
                              <span>{companyData.location}</span>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Company Description */}
                      {companyData.tagline && (
                        <div className="pt-2">
                          <p className="text-gray-700 leading-relaxed text-sm sm:text-base">
                            {companyData.tagline}
                          </p>
                        </div>
                      )}

                      {/* Company Links */}
                      {(companyData.website || companyData.linkedin_address) && (
                        <div className="flex space-x-4 pt-2">
                          {companyData.website && (
                            <a 
                              href={companyData.website} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm sm:text-base font-medium"
                            >
                              <Globe size={16} />
                              <span>Website</span>
                            </a>
                          )}
                          {companyData.linkedin_address && (
                            <a 
                              href={companyData.linkedin_address} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm sm:text-base font-medium"
                            >
                              <ExternalLink size={16} />
                              <span>LinkedIn</span>
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Loading State */}
            {companyLoading && (
              <div className="mt-6 sm:mt-8">
                <div className="animate-pulse">
                  <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex items-center space-x-4 mb-4">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-gray-200 rounded w-full"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* No Company Data Found */}
            {!companyData && !companyLoading && currentJob && (
              <div className="mt-6 sm:mt-8">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">About the company</h2>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 sm:p-6">
                  <div className="flex items-center space-x-3">
                    <Building2 size={20} className="text-yellow-600" />
                    <div>
                      <h3 className="font-semibold text-yellow-800 text-sm sm:text-base">Company Information</h3>
                      <p className="text-yellow-700 text-xs sm:text-sm mt-1">
                        Company profile not available for {currentJob.company_name}
                      </p>
                      <p className="text-yellow-600 text-xs mt-2">
                        To see company details, add "{currentJob.company_name}" to the companypages table.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  </div>
</div>
  );
};

export default Collectionpage;