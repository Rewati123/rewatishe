
"use client";
import React, { useState, useEffect } from "react";
import { 
  Search, 
  MapPin, 
  Briefcase, 
  Clock, 
  ChevronRight,
  Building,
  Star,
  Zap,
  Users,
  Bookmark,
  Share2,
  MoreHorizontal,
  Filter,
  Bell,
  MessageCircle,
  Eye
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import CompaniesSection from "@/components/Community/jobs/companies-section";
import JobCollections from "@/components/Community/jobs/job-collections";
import JobRecommendations from "@/components/Community/jobs/job-recommendations";
import { useRouter } from "next/navigation";

const JobsPage = () => {
 
  const [userProfile, setUserProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [savedJobs, setSavedJobs] = useState(new Set());
  const router = useRouter();
  // Fetch user profile and jobs
  useEffect(() => {
    fetchUserProfile();
    fetchJobs();
  }, []);

  const fetchUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) throw error;
        setUserProfile(profile);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const mockJobs = [
        {
          id: 1,
          title: "Full Stack Engineer",
          company: "Water",
          location: "Gurugram (On-site)",
          type: "Full-time",
          status: "Actively reviewing applicants",
          isPromoted: true,
          isEasyApply: true,
          postedAt: "2024-01-15",
          salary: "₹12L - ₹18L",
          companyLogo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=80&h=80&fit=crop",
          applicants: 45
        },
        {
          id: 2,
          title: "Frontend Developer (Remote, Full-Time)",
          company: "Water",
          location: "India (Remote)",
          type: "Full-time",
          status: "1 month ago",
          isPromoted: false,
          isEasyApply: true,
          postedAt: "2023-12-15",
          salary: "₹10L - ₹15L",
          companyLogo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=80&h=80&fit=crop",
          applicants: 32
        },
        {
          id: 3,
          title: "User Interface Engineer 💷",
          company: "Recro",
          location: "Delhi, India (Remote)",
          type: "Full-time",
          status: "Actively reviewing applicants",
          isPromoted: true,
          isEasyApply: true,
          postedAt: "2024-01-10",
          salary: "₹8L - ₹12L",
          companyLogo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=80&h=80&fit=crop",
          applicants: 28
        },
        {
          id: 4,
          title: "React.js Developer",
          company: "Water",
          location: "Noida (Hybrid)",
          type: "Full-time",
          status: "2 weeks ago",
          isPromoted: false,
          isEasyApply: false,
          postedAt: "2024-01-08",
          salary: "₹9L - ₹14L",
          companyLogo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=80&h=80&fit=crop",
          applicants: 51
        },
        {
          id: 5,
          title: "MERN Stack Developer",
          company: "Water",
          location: "Remote",
          type: "Contract",
          status: "3 days ago",
          isPromoted: true,
          isEasyApply: true,
          postedAt: "2024-01-18",
          salary: "₹15L - ₹20L",
          companyLogo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=80&h=80&fit=crop",
          applicants: 19
        }
      ];

      setJobs(mockJobs);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleSaveJob = (jobId) => {
    setSavedJobs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(jobId)) {
        newSet.delete(jobId);
      } else {
        newSet.add(jobId);
      }
      return newSet;
    });
  };


const myjobs = ()=>{
router.push('/community/my-item/saved-jobs');
}



  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    return `${Math.ceil(diffDays / 30)} months ago`;
  };

  const filteredJobs = jobs.filter(job => 
    job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
    job.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto">
          {/* Main Grid Container - All sections in one row */}
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            
            {/* Left Sidebar - Fixed width */}
            <div className="hidden lg:block lg:w-72 flex-shrink-0">
              <div className="sticky top-16 space-y-4">
                {/* Profile Card */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300 overflow-hidden">
                  {/* Cover Photo */}
                  <div className="h-20 bg-gradient-to-r from-blue-500 to-purple-600"></div>
                  
                  {/* Profile Info */}
                  <div className="px-4 pb-4">
                    {/* Avatar */}
                    <div className="flex justify-center -mt-8 mb-3">
                      <div className="relative">
                        <img 
                          src={userProfile?.avatar_url || "/api/placeholder/80/80"} 
                          alt={userProfile?.full_name}
                          className="w-16 h-16 rounded-full border-4 border-white bg-white"
                        />
                        {userProfile?.is_online && (
                          <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                        )}
                      </div>
                    </div>

                    {/* Name and Headline */}
                    <div className="text-center mb-3">
                      <h2 className="font-semibold text-gray-900 text-lg">
                        {userProfile?.full_name || "Rewati Raman"}
                      </h2>
                      <p className="text-sm text-gray-600 mb-1">
                        {userProfile?.bio || "React JS [IMERN || NEXT.Js Fullstack || MongoDB || Vercel || Redux || Redux Toolkit || JavaScript || ..."}
                      </p>
                      <div className="flex items-center justify-center text-xs text-gray-500">
                        <MapPin className="w-3 h-3 mr-1" />
                        <span>{userProfile?.location || "Noida, Uttar Pradesh"}</span>
                      </div>
                    </div>

                    {/* Company/Status */}
                    <div className="text-center mb-4">
                      <p className="text-sm font-medium text-gray-900">
                        {userProfile?.business_name || "The Media Maker"}
                      </p>
                    </div>

                    {/* Stats */}
                    <div className="flex justify-around border-t border-b border-gray-200 py-3 mb-4">
                      <div className="text-center">
                        <div className="font-semibold text-gray-900">
                          {userProfile?.connections_count || 0}
                        </div>
                        <div className="text-xs text-gray-500">Connections</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-gray-900">
                          {userProfile?.follower_count || 0}
                        </div>
                        <div className="text-xs text-gray-500">Followers</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-gray-900">
                          {userProfile?.following_count || 0}
                        </div>
                        <div className="text-xs text-gray-500">Following</div>
                      </div>
                    </div>

                    {/* Premium Badge */}
                    <div className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-sm font-medium py-2 px-3 rounded-lg text-center mb-4">
                      ⚡ Try Premium for ₹0
                    </div>
                  </div>
                </div>

                {/* Preferences Section */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300">
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">Preferences</h3>
                    <div className="space-y-2">
                      <button className="flex items-center w-full p-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors" onClick={myjobs}>
                        <Briefcase className="w-4 h-4 mr-3 text-gray-500" />
                        My jobs
                      </button>
                      <button className="flex items-center w-full p-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
                        <Star className="w-4 h-4 mr-3 text-gray-500" />
                        My Career Insights
                      </button>
                      <button className="flex items-center w-full p-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors">
                        <Zap className="w-4 h-4 mr-3 text-gray-500" />
                        Hire with AI
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content - Flexible width */}
            <div className="flex-1 min-w-0 space-y-6">
              {/* Search Bar */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
                <div className="flex space-x-3">
                  <div className="flex-1 relative">
                    <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search jobs, companies, or keywords"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                    <Filter className="w-4 h-4" />
                    <span className="hidden sm:inline">Filters</span>
                  </button>
                </div>
              </div>

              {/* Jobs Based on Activity */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-300">
                <div className="p-4 border-b border-gray-200">
                  <h2 className="font-semibold text-gray-900">
                    Jobs based on your activity
                  </h2>
                  <p className="text-sm text-gray-600">
                    Including applies, searches, and saves
                  </p>
                </div>

                <div className="divide-y divide-gray-200">
                  {filteredJobs.map((job) => (
                    <div key={job.id} className="p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex space-x-3">
                        {/* Company Logo - Rounded */}
                        <div className="flex-shrink-0">
                          <img
                            src={job.companyLogo}
                            alt={job.company}
                            className="w-12 h-12 rounded-full border border-gray-200 object-cover"
                          />
                        </div>

                        {/* Job Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-1">
                            <div>
                              <h3 className="font-semibold text-gray-900 text-lg hover:text-blue-600 cursor-pointer">
                                {job.title}
                              </h3>
                              <div className="flex items-center text-sm text-gray-600 mb-1">
                                <Building className="w-4 h-4 mr-1" />
                                <span className="mr-2">{job.company}</span>
                                <MapPin className="w-4 h-4 mr-1" />
                                <span>{job.location}</span>
                              </div>
                            </div>
                            <button
                              onClick={() => toggleSaveJob(job.id)}
                              className="flex-shrink-0 text-gray-400 hover:text-blue-600 transition-colors"
                            >
                              <Bookmark 
                                className={`w-5 h-5 ${savedJobs.has(job.id) ? 'fill-blue-600 text-blue-600' : ''}`}
                              />
                            </button>
                          </div>

                          {/* Job Status */}
                          <div className="flex items-center flex-wrap gap-2 mb-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              job.status.includes('reviewing') 
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {job.status}
                            </span>
                            {job.isPromoted && (
                              <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full">
                                Promoted
                              </span>
                            )}
                            {job.isEasyApply && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                                Easy Apply
                              </span>
                            )}
                          </div>

                          {/* Additional Info */}
                          <div className="flex items-center text-sm text-gray-500 space-x-4">
                            <span className="flex items-center">
                              <Clock className="w-4 h-4 mr-1" />
                              {formatDate(job.postedAt)}
                            </span>
                            <span className="flex items-center">
                              <Users className="w-4 h-4 mr-1" />
                              {job.applicants} applicants
                            </span>
                            {job.salary && (
                              <span>{job.salary}</span>
                            )}
                          </div>

                          {/* Action Buttons - Smaller Apply Button */}
                          <div className="flex space-x-2 mt-3">
                            <button className="bg-blue-600 text-white py-2 px-6 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors whitespace-nowrap">
                              Apply
                            </button>
                            <button className="flex items-center justify-center w-10 h-10 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors">
                              <Share2 className="w-4 h-4" />
                            </button>
                            <button className="flex items-center justify-center w-10 h-10 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors">
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Show All Button */}
                <div className="p-4 border-t border-gray-200">
                  <button className="flex items-center justify-center w-full py-2 text-blue-600 font-medium hover:bg-blue-50 rounded-lg transition-colors">
                    Show all
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </button>
                </div>
              </div>

              {/* Additional Sections */}
              <CompaniesSection />
              <JobCollections />
              <JobRecommendations />
            </div>

            {/* Right Sidebar - Fixed width */}
            <div className="hidden lg:block lg:w-72 flex-shrink-0">
              <div className="sticky top-16 space-y-6">
                {/* Recent Searches */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-900">Recent searches</h3>
                  </div>
                  <div className="p-4">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-700">react developer</span>
                        <span className="text-gray-500">2d ago</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-700">frontend remote</span>
                        <span className="text-gray-500">1w ago</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-700">mern stack</span>
                        <span className="text-gray-500">2w ago</span>
                      </div>
                    </div>
                    <button className="w-full mt-3 text-center text-blue-600 text-sm font-medium hover:underline">
                      Clear all
                    </button>
                  </div>
                </div>

                {/* Recommended Companies */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-900">Recommended companies</h3>
                  </div>
                  <div className="p-4 space-y-4">
                    {[
                      { name: "Google", followers: "2.3M", jobs: 234 },
                      { name: "Microsoft", followers: "1.8M", jobs: 189 },
                      { name: "Amazon", followers: "1.5M", jobs: 312 }
                    ].map((company, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <img
                          src={`https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=80&h=80&fit=crop`}
                          alt={company.name}
                          className="w-10 h-10 rounded-full border border-gray-200 object-cover"
                        />
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{company.name}</div>
                          <div className="text-xs text-gray-500">
                            {company.followers} followers • {company.jobs} jobs
                          </div>
                        </div>
                        <button className="text-blue-600 text-sm font-medium hover:underline">
                          Follow
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-300">
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-900 mb-3">Quick actions</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button className="flex flex-col items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                        <Bell className="w-6 h-6 text-gray-600 mb-1" />
                        <span className="text-xs text-gray-700">Job alerts</span>
                      </button>
                      <button className="flex flex-col items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                        <MessageCircle className="w-6 h-6 text-gray-600 mb-1" />
                        <span className="text-xs text-gray-700">Message</span>
                      </button>
                      <button className="flex flex-col items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                        <Eye className="w-6 h-6 text-gray-600 mb-1" />
                        <span className="text-xs text-gray-700">Who viewed</span>
                      </button>
                      <button className="flex flex-col items-center p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                        <Users className="w-6 h-6 text-gray-600 mb-1" />
                        <span className="text-xs text-gray-700">My network</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JobsPage;