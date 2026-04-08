import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Users,
  Clock,
  Share2,
  Briefcase,
  IndianRupee,
  Calendar,
  Eye,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";

const JobRecommendations = () => {
  const [jobs, setJobs] = useState([]);
  const [visibleJobs, setVisibleJobs] = useState(4);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(null);
  const observerRef = useRef(null);
  const router = useRouter();

  // Check if job is expired
  const isJobExpired = (job) => {
    if (!job.expires_at) return false;
    const expiryDate = new Date(job.expires_at);
    const currentDate = new Date();
    return expiryDate < currentDate;
  };

  // Get job status based on expiry date
  const getJobStatus = (job) => {
    // Agar expiry date aa gayi hai to inactive
    if (isJobExpired(job)) {
      return "inactive";
    }
    // Agar expiry date nahi aayi hai to active
    return "active";
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return "Recently";
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  // Auto-update expired jobs in database
  const updateExpiredJobsInDB = async (jobsList) => {
    try {
      const expiredJobs = jobsList.filter(job => isJobExpired(job) && job.status === 'active');
      
      if (expiredJobs.length > 0) {
        console.log(`Found ${expiredJobs.length} expired jobs to update`);
        
        for (const job of expiredJobs) {
          const { error } = await supabase
            .from('jobs')
            .update({ 
              status: 'inactive',
              is_active: false,
              updated_at: new Date().toISOString()
            })
            .eq('id', job.id);
          
          if (error) {
            console.error(`Error updating expired job ${job.id}:`, error);
          } else {
            console.log(`Job ${job.title} marked as inactive (expired)`);
          }
        }
        
        if (expiredJobs.length > 0) {
          toast.info(`${expiredJobs.length} job(s) have expired and been deactivated`);
        }
      }
    } catch (error) {
      console.error('Error updating expired jobs:', error);
    }
  };

  // Fetch Jobs from DB
  const loadJobs = async () => {
    try {
      setInitialLoading(true);
      setError(null);
      
      console.log("Fetching jobs from Supabase...");
      
      // Pehle saare jobs fetch karo
      const { data: allJobs, error: fetchError } = await supabase
        .from("jobs")
        .select("*")
        .order("created_at", { ascending: false });

      if (fetchError) {
        console.error("Supabase Error:", fetchError);
        setError(fetchError.message);
        toast.error("Failed to load jobs");
        return;
      }

      console.log("Total jobs fetched:", allJobs?.length || 0);
      
      if (allJobs && allJobs.length > 0) {
        // Update expired jobs in database
        await updateExpiredJobsInDB(allJobs);
        
        // Ab sirf active jobs filter karo (jo expire nahi hui)
        const activeJobs = allJobs.filter(job => {
          const expired = isJobExpired(job);
          const isActiveInDB = job.is_active === true;
          const hasActiveStatus = job.status === 'active';
          
          // Sirf woh jobs dikhao jo expire nahi hui
          const shouldShow = !expired && isActiveInDB && hasActiveStatus;
          
          console.log(`Job: ${job.title} - Expired: ${expired}, Show: ${shouldShow}`);
          
          return shouldShow;
        });
        
        console.log("Active jobs to show:", activeJobs.length);
        setJobs(activeJobs);
      } else {
        console.log("No jobs found in database");
        setJobs([]);
      }
    } catch (error) {
      console.error("Error loading jobs:", error);
      setError(error.message);
      toast.error("Failed to load jobs");
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    
    // Har 1 minute mein expiry check karo
    const interval = setInterval(() => {
      loadJobs();
    }, 60000);
    
    return () => clearInterval(interval);
  }, []);

  // Lazy Loading
  useEffect(() => {
    if (jobs.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && visibleJobs < jobs.length) {
          setLoading(true);
          setTimeout(() => {
            setVisibleJobs((prev) => Math.min(prev + 4, jobs.length));
            setLoading(false);
          }, 700);
        }
      },
      { threshold: 0.1 }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => {
      if (observerRef.current) {
        observer.unobserve(observerRef.current);
      }
    };
  }, [visibleJobs, loading, jobs.length]);

  const handleApply = (jobId) => {
    router.push(`/community/jobs/${jobId}/apply`);
  };

  // const handleViewDetails = (jobId) => {
  //   router.push(`/community/jobs/${jobId}`);
  // };

  const handleShare = async (job) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/community/jobs/${job.id}`);
      toast.success("Job link copied to clipboard!");
    } catch (error) {
      console.error("Error copying link:", error);
      toast.error("Failed to copy link");
    }
  };

  if (initialLoading) {
    return (
      <div className="bg-white rounded-lg border border-gray-300 shadow-sm p-6">
        <h2 className="text-xl font-bold mb-4">More jobs for you</h2>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-4 rounded-lg border animate-pulse">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-300 shadow-sm p-6">
        <h2 className="text-xl font-bold mb-4">More jobs for you</h2>
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <p className="text-gray-600">Error loading jobs</p>
          <p className="text-sm text-gray-500 mt-1">{error}</p>
          <button
            onClick={loadJobs}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-gray-300 shadow-sm p-6">
        <h2 className="text-xl font-bold mb-4">More jobs for you</h2>
        <div className="text-center py-8">
          <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">No active jobs available at the moment</p>
          <p className="text-sm text-gray-500 mt-1">Check back later for new opportunities</p>
          <button
            onClick={loadJobs}
            className="mt-4 flex items-center gap-2 px-4 py-2 text-blue-600 hover:text-blue-700 transition-colors mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Jobs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-300 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">More jobs for you</h2>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            {jobs.length} job{jobs.length !== 1 ? 's' : ''} available
          </span>
          <button
            onClick={loadJobs}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {jobs.slice(0, visibleJobs).map((job) => {
          const expired = isJobExpired(job);
          
          return (
            <div
              key={job.id}
              className="p-4 rounded-lg border border-gray-200 hover:shadow-md transition-all duration-200 bg-white hover:border-blue-200"
            >
              <div className="flex items-start gap-4">
                {/* Company Logo */}
                <div className="flex-shrink-0">
                  <img
                    src={job.company_logo || "https://via.placeholder.com/60x60?text=Company"}
                    className="w-14 h-14 rounded-lg object-cover border border-gray-200"
                    alt={job.company_name}
                    onError={(e) => {
                      e.target.src = "https://via.placeholder.com/60x60?text=Company";
                    }}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  {/* Job Title */}
                  <h3 
                    className="text-lg font-semibold text-gray-900 hover:text-blue-600 cursor-pointer" 
                    onClick={() => handleViewDetails(job.id)}
                  >
                    {job.title}
                  </h3>

                  {/* Company Name */}
                  <div className="text-sm text-gray-600 mt-1">
                    <span className="font-medium">{job.company_name}</span>
                  </div>

                  {/* Location and Remote */}
                  <div className="flex items-center text-sm text-gray-600 gap-4 mt-1 flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin size={16} className="text-gray-400" />
                      {job.location || "Remote"}
                    </span>

                    {job.is_remote && (
                      <span className="text-green-700 font-semibold text-xs bg-green-50 px-2 py-0.5 rounded-full">
                        Remote
                      </span>
                    )}
                  </div>

                  {/* Tags */}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {job.is_promoted && (
                      <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-full text-xs font-medium">
                        Promoted
                      </span>
                    )}

                    {job.is_easy_apply && (
                      <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-medium">
                        Easy Apply
                      </span>
                    )}

                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs capitalize">
                      {job.job_type?.replace('-', ' ')}
                    </span>

                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs capitalize">
                      {job.experience_level} level
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="flex flex-wrap items-center text-xs text-gray-500 gap-4 mt-3">
                    <span className="flex items-center gap-1">
                      <Clock size={14} className="text-gray-400" />
                      Posted {formatDate(job.created_at)}
                    </span>

                    <span className="flex items-center gap-1">
                      <Users size={14} className="text-gray-400" />
                      {job.applicants_count || 0} applicants
                    </span>

                    {job.salary_range && (
                      <span className="flex items-center gap-1 font-medium text-green-700">
                        <IndianRupee size={14} />
                        {job.salary_range}
                      </span>
                    )}

                    {job.expires_at && !expired && (
                      <span className="flex items-center gap-1 text-orange-600">
                        <Calendar size={14} />
                        Expires {formatDate(job.expires_at)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 mt-4 pt-3 border-t border-gray-100">
                <button
                  onClick={() => handleShare(job)}
                  className="flex items-center gap-2 px-3 py-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-sm"
                >
                  <Share2 size={16} />
                  Share
                </button>
                
                {/* <button
                  onClick={() => handleViewDetails(job.id)}
                  className="flex items-center gap-2 px-3 py-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-sm"
                >
                  <Eye size={16} />
                  View Details
                </button> */}
                
                <button
                  onClick={() => handleApply(job.id)}
                  className="bg-blue-600 text-white px-5 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm"
                >
                  Apply Now
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Loader */}
      {loading && (
        <div className="flex justify-center py-6">
          <div className="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full"></div>
        </div>
      )}

      {/* Observer Trigger */}
      {visibleJobs < jobs.length && (
        <div ref={observerRef} className="h-6" />
      )}

      {/* View More Button */}
      {visibleJobs < jobs.length && !loading && (
        <div className="text-center mt-6">
          <button
            onClick={() => setVisibleJobs((prev) => Math.min(prev + 4, jobs.length))}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View More Jobs ({jobs.length - visibleJobs} remaining)
          </button>
        </div>
      )}

      {/* Total Jobs Count */}
      {jobs.length > 0 && (
        <div className="text-center text-xs text-gray-500 mt-4 pt-4 border-t border-gray-100">
          Showing {Math.min(visibleJobs, jobs.length)} of {jobs.length} jobs
        </div>
      )}
    </div>
  );
};

export default JobRecommendations;