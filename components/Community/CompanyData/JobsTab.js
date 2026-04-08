// components/Community/CompanyData/JobsTab.js
"use client";
import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
  Filter,
  Edit,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  BarChart3,
  Users,
  X,
  RefreshCw,
  MapPin,
  Briefcase,
  DollarSign,
  Calendar,
  Trash2,
  Radio,
  AlertCircle,
  Save,
  Cancel
} from "lucide-react";
import { supabase } from '@/lib/supabase';
import JobPostForm from "@/components/Community/CompanyData/JobPostForm"; 
import { toast } from "sonner";

const JobsTab = () => {
  const [activeStatus, setActiveStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [jobStats, setJobStats] = useState({});
  const [updatingStatus, setUpdatingStatus] = useState({});
  const [editingJob, setEditingJob] = useState(null);
  const [editFormData, setEditFormData] = useState({
    title: '',
    company_name: '',
    location: '',
    job_type: '',
    salary_range: '',
    description: '',
    requirements: '',
    benefits: '',
    expires_at: ''
  });

  // Get job status based on is_active and expiry
  const getJobStatus = (job) => {
    // Check if job is expired
    if (isJobExpired(job)) return "expired";
    
    // Check if job is active
    if (job.is_active) return "active";
    
    return "inactive";
  };

  // Check if job is expired
  const isJobExpired = (job) => {
    if (!job.expires_at) return false;
    return new Date(job.expires_at) < new Date();
  };

  // Get status color and icon
  const getStatusInfo = (job) => {
    const status = getJobStatus(job);
    
    switch (status) {
      case "active":
        return { 
          color: "text-green-600 bg-green-100", 
          icon: CheckCircle,
          label: "Active",
          description: "Job is live and accepting applications"
        };
      case "inactive":
        return { 
          color: "text-gray-600 bg-gray-100", 
          icon: XCircle,
          label: "Inactive",
          description: "Job is paused, not accepting applications"
        };
      case "expired":
        return { 
          color: "text-red-600 bg-red-100", 
          icon: XCircle,
          label: "Expired",
          description: "Job posting has expired"
        };
      default:
        return { 
          color: "text-gray-600 bg-gray-100", 
          icon: BarChart3,
          label: "Unknown",
          description: "Status unknown"
        };
    }
  };

  // Auto-update expired jobs
  const checkAndUpdateExpiredJobs = async (jobsList) => {
    try {
      const expiredJobs = jobsList.filter(job => 
        isJobExpired(job) && job.is_active === true
      );

      if (expiredJobs.length > 0) {
        for (const job of expiredJobs) {
          const { error } = await supabase
            .from('jobs')
            .update({ 
              is_active: false,
              updated_at: new Date().toISOString()
            })
            .eq('id', job.id);
          
          if (error) {
            console.error(`Error updating expired job ${job.id}:`, error);
          }
        }

        if (expiredJobs.length > 0) {
          await fetchUserAndJobs();
          toast.info(`${expiredJobs.length} job(s) have expired and been deactivated`);
        }
      }
    } catch (error) {
      console.error('Error checking expired jobs:', error);
    }
  };

  // Toggle job active status
  const updateJobStatus = async (jobId, newStatus) => {
    if (updatingStatus[jobId]) return;
    
    try {
      setUpdatingStatus(prev => ({ ...prev, [jobId]: true }));
      
      const job = jobs.find(j => j.id === jobId);
      
      if (isJobExpired(job)) {
        toast.error("Cannot change status of an expired job");
        return;
      }
      
      const { error } = await supabase
        .from('jobs')
        .update({ 
          is_active: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', jobId);
      
      if (error) throw error;
      
      toast.success(`Job ${newStatus ? 'activated' : 'deactivated'} successfully`);
      
      setJobs(prevJobs => 
        prevJobs.map(job => 
          job.id === jobId 
            ? { ...job, is_active: newStatus }
            : job
        )
      );
      
      refreshJobs();
    } catch (error) {
      console.error('Error updating job status:', error);
      toast.error("Failed to update job status");
    } finally {
      setUpdatingStatus(prev => ({ ...prev, [jobId]: false }));
    }
  };

  // Edit job
  const handleEditJob = (job) => {
    setEditingJob(job);
    setEditFormData({
      title: job.title || '',
      company_name: job.company_name || '',
      location: job.location || '',
      job_type: job.job_type || 'full-time',
      salary_range: job.salary_range || '',
      description: job.description || '',
      requirements: job.requirements || '',
      benefits: job.benefits || '',
      expires_at: job.expires_at ? job.expires_at.split('T')[0] : ''
    });
    setIsEditModalOpen(true);
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateJob = async (e) => {
    e.preventDefault();
    
    if (!editingJob) return;
    
    try {
      const { error } = await supabase
        .from('jobs')
        .update({
          title: editFormData.title,
          company_name: editFormData.company_name,
          location: editFormData.location,
          job_type: editFormData.job_type,
          salary_range: editFormData.salary_range,
          description: editFormData.description,
          requirements: editFormData.requirements,
          benefits: editFormData.benefits,
          expires_at: editFormData.expires_at,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingJob.id);
      
      if (error) throw error;
      
      toast.success("Job updated successfully");
      setIsEditModalOpen(false);
      setEditingJob(null);
      refreshJobs();
    } catch (error) {
      console.error('Error updating job:', error);
      toast.error("Failed to update job");
    }
  };

  // Delete job
  const deleteJob = async () => {
    if (!selectedJob) return;
    
    try {
      const { error } = await supabase
        .from('jobs')
        .delete()
        .eq('id', selectedJob.id);
      
      if (error) throw error;
      
      toast.success("Job deleted successfully");
      setIsDeleteModalOpen(false);
      setSelectedJob(null);
      refreshJobs();
    } catch (error) {
      console.error('Error deleting job:', error);
      toast.error("Failed to delete job");
    }
  };

  // Fetch user and jobs data
  useEffect(() => {
    fetchUserAndJobs();
  }, []);

  const fetchUserAndJobs = async () => {
    try {
      setLoading(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        const { data: jobsData, error } = await supabase
          .from('jobs')
          .select('*')
          .eq('posted_by', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          throw error;
        }

        setJobs(jobsData || []);
        
        if (jobsData && jobsData.length > 0) {
          await checkAndUpdateExpiredJobs(jobsData);
          await fetchJobStats(jobsData.map(job => job.id));
        }
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
      toast.error("Failed to load jobs");
    } finally {
      setLoading(false);
    }
  };

  // Fetch job statistics
  const fetchJobStats = async (jobIds) => {
    try {
      const stats = {};
      
      const { data: applicantsData, error: applicantsError } = await supabase
        .from('job_applications')
        .select('job_id')
        .in('job_id', jobIds);

      if (!applicantsError && applicantsData) {
        applicantsData.forEach(application => {
          if (!stats[application.job_id]) {
            stats[application.job_id] = { applicants: 0, views: 0 };
          }
          stats[application.job_id].applicants++;
        });
      }

      const { data: viewsData, error: viewsError } = await supabase
        .from('job_views')
        .select('job_id')
        .in('job_id', jobIds);

      if (!viewsError && viewsData) {
        viewsData.forEach(view => {
          if (!stats[view.job_id]) {
            stats[view.job_id] = { applicants: 0, views: 0 };
          }
          stats[view.job_id].views++;
        });
      }

      jobIds.forEach(jobId => {
        if (!stats[jobId]) {
          stats[jobId] = { applicants: 0, views: 0 };
        }
      });

      setJobStats(stats);
    } catch (error) {
      console.error('Error fetching job stats:', error);
    }
  };

  const refreshJobs = () => {
    fetchUserAndJobs();
  };

  // Status filters
  const statusFilters = [
    { id: "all", label: "All Jobs", count: jobs.length, icon: BarChart3 },
    { id: "active", label: "Active", count: jobs.filter(job => job.is_active && !isJobExpired(job)).length, icon: CheckCircle },
    { id: "inactive", label: "Inactive", count: jobs.filter(job => !job.is_active && !isJobExpired(job)).length, icon: XCircle },
    { id: "expired", label: "Expired", count: jobs.filter(job => isJobExpired(job)).length, icon: XCircle }
  ];

  // Filter jobs
  const filteredJobs = jobs.filter(job => {
    let jobStatus = getJobStatus(job);
    
    const matchesStatus = activeStatus === "all" || jobStatus === activeStatus;
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         job.company_name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatFullDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleJobAction = async (jobId, action) => {
    try {
      const job = jobs.find(j => j.id === jobId);
      
      switch (action) {
        case "view":
          setSelectedJob(job);
          setIsViewModalOpen(true);
          break;
        
        case "edit":
          handleEditJob(job);
          break;
        
        case "delete":
          setSelectedJob(job);
          setIsDeleteModalOpen(true);
          break;
      }
    } catch (error) {
      console.error('Error performing job action:', error);
      toast.error("Failed to perform action");
    }
  };

  const handleCreateJob = () => {
    setIsJobModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsJobModalOpen(false);
  };

  const handleCloseViewModal = () => {
    setIsViewModalOpen(false);
    setSelectedJob(null);
  };

  const handleCloseDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setSelectedJob(null);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setEditingJob(null);
  };

  const handleJobPosted = () => {
    setIsJobModalOpen(false);
    refreshJobs();
    toast.success("Job posted successfully!");
  };

  const getApplicantsCount = (jobId) => {
    return jobStats[jobId]?.applicants || 0;
  };

  const getViewsCount = (jobId) => {
    return jobStats[jobId]?.views || 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading jobs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
            <p className="text-gray-600 mt-1">Manage your page's job posts.</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={refreshJobs}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={handleCreateJob}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors w-full lg:w-auto justify-center"
            >
              <Plus className="w-4 h-4" />
              <span>Post a job for free</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search jobs by title or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Filter className="w-4 h-4" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-4">
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((filter) => {
            const FilterIcon = filter.icon;
            return (
              <button
                key={filter.id}
                onClick={() => setActiveStatus(filter.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg border transition-colors ${
                  activeStatus === filter.id
                    ? "bg-blue-100 text-blue-700 border-blue-200"
                    : "text-gray-600 border-gray-200 hover:bg-gray-50"
                }`}
              >
                <FilterIcon className="w-4 h-4" />
                <span>{filter.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                  activeStatus === filter.id
                    ? "bg-blue-200 text-blue-800"
                    : "bg-gray-200 text-gray-700"
                }`}>
                  {filter.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Jobs List */}
      <div className="space-y-4">
        {filteredJobs.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-8 text-center">
            <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {jobs.length === 0 ? "No jobs posted yet" : "No jobs found"}
            </h3>
            <p className="text-gray-600 mb-4">
              {searchQuery ? "Try adjusting your search criteria" : "Get started by posting your first job"}
            </p>
            <button
              onClick={handleCreateJob}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors mx-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Post a job for free</span>
            </button>
          </div>
        ) : (
          filteredJobs.map((job) => {
            const statusInfo = getStatusInfo(job);
            const StatusIcon = statusInfo.icon;
            const expired = isJobExpired(job);
            const isActive = job.is_active && !expired;
            const canChangeStatus = !expired;
            const isUpdating = updatingStatus[job.id];
            
            return (
              <div key={job.id} className="bg-white rounded-lg shadow-sm border border-gray-300 p-6 hover:shadow-md transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  {/* Job Info */}
                  <div className="flex-1 space-y-3">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
                      <div className="flex flex-wrap gap-2 text-sm text-gray-600 mt-1">
                        <span>{job.company_name}</span>
                        <span>•</span>
                        <span>{job.location}</span>
                        <span>•</span>
                        <span className="capitalize">{job.job_type?.replace('-', ' ')}</span>
                        {job.salary_range && (
                          <>
                            <span>•</span>
                            <span className="font-medium">{job.salary_range}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Eye className="w-4 h-4" />
                        <span>{getViewsCount(job.id)} views</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Users className="w-4 h-4" />
                        <span>{getApplicantsCount(job.id)} applicants</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4" />
                        <span>Posted {formatDate(job.created_at)}</span>
                      </div>
                      {job.expires_at && (
                        <div className={`flex items-center space-x-1 ${expired ? 'text-red-500' : 'text-orange-500'}`}>
                          <Clock className="w-4 h-4" />
                          <span>
                            {expired ? 'Expired' : 'Expires'} {formatDate(job.expires_at)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    {/* Status Badge */}
                    <div className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm ${statusInfo.color}`}>
                      <StatusIcon className="w-4 h-4" />
                      <span>{statusInfo.label}</span>
                    </div>

                    {/* Radio Buttons for Active/Inactive */}
                    {canChangeStatus && (
                      <div className="flex items-center space-x-1 bg-gray-50 rounded-lg p-1 border border-gray-200">
                        <button
                          onClick={() => updateJobStatus(job.id, true)}
                          disabled={isUpdating || isActive}
                          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md transition-all text-sm ${
                            isActive
                              ? "bg-green-600 text-white shadow-sm"
                              : "text-gray-600 hover:bg-gray-200"
                          } ${isUpdating ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                          <Radio className={`w-3 h-3 ${isActive ? "text-white" : "text-gray-400"}`} />
                          <span>Active</span>
                        </button>
                        
                        <button
                          onClick={() => updateJobStatus(job.id, false)}
                          disabled={isUpdating || !isActive}
                          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md transition-all text-sm ${
                            !isActive
                              ? "bg-gray-600 text-white shadow-sm"
                              : "text-gray-600 hover:bg-gray-200"
                          } ${isUpdating ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                          <Radio className={`w-3 h-3 ${!isActive ? "text-white" : "text-gray-400"}`} />
                          <span>Inactive</span>
                        </button>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleJobAction(job.id, "view")}
                        className="flex items-center space-x-1 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        title="View job details"
                      >
                        <Eye className="w-4 h-4" />
                        <span className="hidden sm:inline">View</span>
                      </button>

                      <button
                        onClick={() => handleJobAction(job.id, "edit")}
                        className="flex items-center space-x-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit job"
                      >
                        <Edit className="w-4 h-4" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>

                      <button
                        onClick={() => handleJobAction(job.id, "delete")}
                        className="flex items-center space-x-1 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete job"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Stats Summary */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-300 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Job Posting Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">{jobs.length}</div>
            <div className="text-sm text-gray-600">Total Jobs</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-900">
              {jobs.filter(job => job.is_active && !isJobExpired(job)).length}
            </div>
            <div className="text-sm text-green-600">Active Jobs</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-2xl font-bold text-gray-900">
              {jobs.filter(job => !job.is_active && !isJobExpired(job)).length}
            </div>
            <div className="text-sm text-gray-600">Inactive Jobs</div>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-900">
              {jobs.reduce((sum, job) => sum + getApplicantsCount(job.id), 0)}
            </div>
            <div className="text-sm text-blue-600">Total Applicants</div>
          </div>
        </div>
      </div>

      {/* Job Post Modal */}
      {isJobModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={handleCloseModal}
            />
            
            <div className="relative inline-block w-full max-w-6xl my-8 overflow-hidden text-left align-middle bg-white rounded-lg shadow-xl transform transition-all">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-xl font-semibold text-gray-900">
                  Post a New Job
                </h3>
                <button
                  onClick={handleCloseModal}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="max-h-[80vh] overflow-y-auto">
                <JobPostForm 
                  onSuccess={handleJobPosted}
                  onCancel={handleCloseModal}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Job Modal */}
      {isEditModalOpen && editingJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={handleCloseEditModal}
            />
            
            <div className="relative inline-block w-full max-w-4xl my-8 overflow-hidden text-left align-middle bg-white rounded-lg shadow-xl transform transition-all">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-white">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900">Edit Job</h3>
                  <p className="text-gray-600 mt-1">Update job details</p>
                </div>
                <button
                  onClick={handleCloseEditModal}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleUpdateJob} className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Job Title *</label>
                    <input
                      type="text"
                      name="title"
                      value={editFormData.title}
                      onChange={handleEditFormChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Company Name *</label>
                    <input
                      type="text"
                      name="company_name"
                      value={editFormData.company_name}
                      onChange={handleEditFormChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Location *</label>
                    <input
                      type="text"
                      name="location"
                      value={editFormData.location}
                      onChange={handleEditFormChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Job Type *</label>
                    <select
                      name="job_type"
                      value={editFormData.job_type}
                      onChange={handleEditFormChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="full-time">Full Time</option>
                      <option value="part-time">Part Time</option>
                      <option value="contract">Contract</option>
                      <option value="internship">Internship</option>
                      <option value="remote">Remote</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Salary Range</label>
                    <input
                      type="text"
                      name="salary_range"
                      value={editFormData.salary_range}
                      onChange={handleEditFormChange}
                      placeholder="e.g., 30000-70000"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                    <textarea
                      name="description"
                      value={editFormData.description}
                      onChange={handleEditFormChange}
                      required
                      rows="4"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Requirements</label>
                    <textarea
                      name="requirements"
                      value={editFormData.requirements}
                      onChange={handleEditFormChange}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Benefits</label>
                    <textarea
                      name="benefits"
                      value={editFormData.benefits}
                      onChange={handleEditFormChange}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Expiration Date</label>
                    <input
                      type="date"
                      name="expires_at"
                      value={editFormData.expires_at}
                      onChange={handleEditFormChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleCloseEditModal}
                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center space-x-2 px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    <span>Update Job</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Job Modal */}
      {isViewModalOpen && selectedJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={handleCloseViewModal}
            />
            
            <div className="relative inline-block w-full max-w-4xl my-8 overflow-hidden text-left align-middle bg-white rounded-lg shadow-xl transform transition-all">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-white">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900">{selectedJob.title}</h3>
                  <p className="text-gray-600 mt-1">{selectedJob.company_name}</p>
                </div>
                <button
                  onClick={handleCloseViewModal}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Location</p>
                      <p className="text-gray-900">{selectedJob.location}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3">
                    <Briefcase className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Job Type</p>
                      <p className="text-gray-900 capitalize">{selectedJob.job_type?.replace('-', ' ')}</p>
                    </div>
                  </div>
                  
                  {selectedJob.salary_range && (
                    <div className="flex items-start space-x-3">
                      <DollarSign className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-500">Salary Range</p>
                        <p className="text-gray-900">{selectedJob.salary_range}</p>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-start space-x-3">
                    <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-gray-500">Posted Date</p>
                      <p className="text-gray-900">{formatFullDate(selectedJob.created_at)}</p>
                    </div>
                  </div>
                </div>

                {selectedJob.description && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-3">Job Description</h4>
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                      {selectedJob.description}
                    </div>
                  </div>
                )}

                {selectedJob.requirements && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-3">Requirements</h4>
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                      {selectedJob.requirements}
                    </div>
                  </div>
                )}

                {selectedJob.benefits && (
                  <div className="mb-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-3">Benefits</h4>
                    <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                      {selectedJob.benefits}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-200">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Status</p>
                    <div className="mt-1">
                      <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-sm ${getStatusInfo(selectedJob).color}`}>
                        {React.createElement(getStatusInfo(selectedJob).icon, { className: "w-4 h-4" })}
                        <span>{getStatusInfo(selectedJob).label}</span>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{getStatusInfo(selectedJob).description}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500">Expiration Date</p>
                    <p className="text-gray-900 mt-1">
                      {selectedJob.expires_at ? formatFullDate(selectedJob.expires_at) : 'No expiration date'}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Views</p>
                    <p className="text-gray-900 mt-1 flex items-center space-x-1">
                      <Eye className="w-4 h-4 text-gray-400" />
                      <span>{getViewsCount(selectedJob.id)} views</span>
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-gray-500">Total Applicants</p>
                    <p className="text-gray-900 mt-1 flex items-center space-x-1">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span>{getApplicantsCount(selectedJob.id)} applicants</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50">
                <button
                  onClick={() => {
                    setIsDeleteModalOpen(true);
                    handleCloseViewModal();
                  }}
                  className="flex items-center space-x-2 px-4 py-2 text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Job</span>
                </button>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => {
                      handleEditJob(selectedJob);
                      handleCloseViewModal();
                    }}
                    className="flex items-center space-x-2 px-4 py-2 text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Edit Job</span>
                  </button>
                  <button
                    onClick={handleCloseViewModal}
                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Close
                  </button>
                  {!isJobExpired(selectedJob) && (
                    <div className="flex items-center space-x-2 bg-gray-50 rounded-lg p-1 border border-gray-200">
                      <button
                        onClick={() => {
                          updateJobStatus(selectedJob.id, true);
                          handleCloseViewModal();
                        }}
                        disabled={selectedJob.is_active}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-all ${
                          selectedJob.is_active
                            ? "bg-green-600 text-white"
                            : "text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        <Radio className="w-4 h-4" />
                        <span>Active</span>
                      </button>
                      <button
                        onClick={() => {
                          updateJobStatus(selectedJob.id, false);
                          handleCloseViewModal();
                        }}
                        disabled={!selectedJob.is_active}
                        className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-all ${
                          !selectedJob.is_active
                            ? "bg-gray-600 text-white"
                            : "text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        <Radio className="w-4 h-4" />
                        <span>Inactive</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
              onClick={handleCloseDeleteModal}
            />
            
            <div className="relative inline-block w-full max-w-md my-8 overflow-hidden text-left align-middle bg-white rounded-lg shadow-xl transform transition-all">
              <div className="p-6">
                <div className="flex items-center justify-center mb-4">
                  <div className="bg-red-100 rounded-full p-3">
                    <AlertCircle className="w-8 h-8 text-red-600" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">
                  Delete Job Posting
                </h3>
                <p className="text-gray-600 text-center mb-6">
                  Are you sure you want to delete "{selectedJob.title}"? This action cannot be undone and all associated applications will be removed.
                </p>
                <div className="flex items-center justify-center space-x-3">
                  <button
                    onClick={handleCloseDeleteModal}
                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={deleteJob}
                    className="px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Delete Job
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobsTab;