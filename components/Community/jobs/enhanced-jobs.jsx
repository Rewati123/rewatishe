"use client"

import { useState, useEffect } from "react"
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  Building2, 
  DollarSign,
  Search,
  Filter,
  Bookmark,
  ExternalLink,
  Users,
  Star,
  TrendingUp,
  Calendar,
  CheckCircle,
  Heart,
  Share2,
  AlertCircle,
  Globe
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import useAuthStore from "@/stores/authStore"
import { supabase } from "@/lib/supabase"

const sampleJobs = [
  {
    id: 1,
    title: "Senior Product Manager",
    company: {
      name: "TechCorp Inc.",
      logo: "/placeholder.svg",
      size: "1000-5000 employees",
      industry: "Technology"
    },
    location: "San Francisco, CA",
    type: "Full-time",
    workMode: "Hybrid",
    salary: {
      min: 150000,
      max: 200000,
      currency: "USD"
    },
    postedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    applicants: 47,
    description: "We're looking for a Senior Product Manager to lead our core platform initiatives. You'll work with cross-functional teams to define product strategy, prioritize features, and drive execution.",
    requirements: [
      "5+ years of product management experience",
      "Experience with B2B SaaS products",
      "Strong analytical and communication skills",
      "Experience with user research and data analysis"
    ],
    benefits: [
      "Competitive salary and equity",
      "Health, dental, and vision insurance",
      "Flexible work arrangements",
      "Professional development budget"
    ],
    skills: ["Product Management", "User Research", "Data Analysis", "Strategy"],
    isPromoted: true,
    isSaved: false,
    matchScore: 95,
    easyApply: true
  },
  {
    id: 2,
    title: "UX Design Lead",
    company: {
      name: "DesignStudio",
      logo: "/placeholder.svg",
      size: "50-200 employees",
      industry: "Design"
    },
    location: "New York, NY",
    type: "Full-time",
    workMode: "Remote",
    salary: {
      min: 120000,
      max: 160000,
      currency: "USD"
    },
    postedDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    applicants: 23,
    description: "Join our design team to lead UX initiatives for innovative digital products. You'll mentor junior designers and collaborate with product and engineering teams.",
    requirements: [
      "7+ years of UX design experience",
      "Portfolio showcasing design process",
      "Experience leading design teams",
      "Proficiency in Figma and design systems"
    ],
    benefits: [
      "Remote-first culture",
      "Top-tier equipment",
      "Unlimited PTO",
      "Conference and learning budget"
    ],
    skills: ["UX Design", "Design Systems", "Leadership", "Figma"],
    isPromoted: false,
    isSaved: true,
    matchScore: 88,
    easyApply: false
  },
  {
    id: 3,
    title: "Full Stack Developer",
    company: {
      name: "StartupXYZ",
      logo: "/placeholder.svg",
      size: "10-50 employees",
      industry: "Technology"
    },
    location: "Austin, TX",
    type: "Full-time",
    workMode: "On-site",
    salary: {
      min: 90000,
      max: 130000,
      currency: "USD"
    },
    postedDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    applicants: 89,
    description: "We're seeking a Full Stack Developer to help build our next-generation platform. You'll work on both frontend and backend development using modern technologies.",
    requirements: [
      "3+ years of full stack development",
      "Experience with React and Node.js",
      "Knowledge of databases and APIs",
      "Startup experience preferred"
    ],
    benefits: [
      "Equity package",
      "Flexible hours",
      "Catered meals",
      "Learning stipend"
    ],
    skills: ["React", "Node.js", "JavaScript", "MongoDB"],
    isPromoted: false,
    isSaved: false,
    matchScore: 72,
    easyApply: true
  }
]

const jobAlerts = [
  {
    id: 1,
    keywords: "Product Manager",
    location: "San Francisco",
    frequency: "Daily",
    newJobs: 3
  },
  {
    id: 2,
    keywords: "UX Designer",
    location: "Remote",
    frequency: "Weekly",
    newJobs: 7
  }
]

// Career insights will be fetched dynamically

export default function EnhancedJobs() {
  const { user } = useAuthStore()
  const [jobs, setJobs] = useState(sampleJobs)
  const [careerInsights, setCareerInsights] = useState({
    profileViews: 0,
    searchAppearances: 0,
    recruiterViews: 0,
    skillsInDemand: ["Product Management", "User Research", "Data Analysis"],
    loading: true
  })
  const [activeTab, setActiveTab] = useState("browse")
  const [searchQuery, setSearchQuery] = useState("")
  const [locationFilter, setLocationFilter] = useState("")
  const [jobTypeFilter, setJobTypeFilter] = useState("")
  const [selectedJob, setSelectedJob] = useState(null)

  // Fetch real career insights
  useEffect(() => {
    const fetchCareerInsights = async () => {
      if (!user?.id) return

      try {
        setCareerInsights(prev => ({ ...prev, loading: true }))

        // Fetch profile views
        const { count: profileViewsCount } = await supabase
          .from('profile_views')
          .select('*', { count: 'exact', head: true })
          .eq('profile_user_id', user.id)

        // For now, we'll use profile views as a base for other metrics
        // In a real application, you would have separate tables for these
        const searchAppearances = Math.floor((profileViewsCount || 0) * 0.3)
        const recruiterViews = Math.floor((profileViewsCount || 0) * 0.1)

        setCareerInsights({
          profileViews: profileViewsCount || 0,
          searchAppearances,
          recruiterViews,
          skillsInDemand: ["Product Management", "User Research", "Data Analysis"],
          loading: false
        })
      } catch (error) {
        console.error('Error fetching career insights:', error)
        setCareerInsights(prev => ({ ...prev, loading: false }))
      }
    }

    fetchCareerInsights()
  }, [user?.id])

  const toggleSaveJob = (jobId) => {
    setJobs(prev =>
      prev.map(job =>
        job.id === jobId ? { ...job, isSaved: !job.isSaved } : job
      )
    )
  }

  const applyToJob = (jobId) => {
    console.log("Applying to job:", jobId)
    // Application logic here
  }

  const formatSalary = (salary) => {
    const format = (amount) => {
      if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`
      if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`
      return `$${amount.toLocaleString()}`
    }
    
    return `${format(salary.min)} - ${format(salary.max)}`
  }

  const getTimeAgo = (date) => {
    const days = Math.floor((Date.now() - date) / (1000 * 60 * 60 * 24))
    if (days === 0) return "Today"
    if (days === 1) return "Yesterday"
    return `${days} days ago`
  }

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         job.company.name.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesLocation = !locationFilter || job.location.toLowerCase().includes(locationFilter.toLowerCase())
    const matchesType = !jobTypeFilter || job.type === jobTypeFilter

    return matchesSearch && matchesLocation && matchesType
  })

  const JobCard = ({ job, isCompact = false }) => (
    <Card className={cn(
      "hover:shadow-lg transition-all duration-200 cursor-pointer border-l-4 border-l-transparent hover:border-l-pink-500",
      job.isPromoted && "border-yellow-200 bg-yellow-50/30"
    )}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-4 flex-1">
            <Avatar className="w-12 h-12">
              <AvatarImage src={job.company.logo} alt={job.company.name} />
              <AvatarFallback>
                {job.company.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="font-semibold text-lg text-gray-900 hover:text-pink-600">
                  {job.title}
                </h3>
                {job.isPromoted && (
                  <Badge className="bg-yellow-100 text-yellow-800 text-xs">
                    Promoted
                  </Badge>
                )}
                {job.easyApply && (
                  <Badge variant="secondary" className="bg-green-100 text-green-700 text-xs">
                    Easy Apply
                  </Badge>
                )}
              </div>

              <p className="text-gray-700 font-medium mb-2">{job.company.name}</p>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-3">
                <div className="flex items-center space-x-1">
                  <MapPin className="w-4 h-4" />
                  <span>{job.location}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Briefcase className="w-4 h-4" />
                  <span>{job.type}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Globe className="w-4 h-4" />
                  <span>{job.workMode}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <DollarSign className="w-4 h-4" />
                  <span>{formatSalary(job.salary)}</span>
                </div>
              </div>

              {!isCompact && (
                <p className="text-gray-700 leading-relaxed mb-4 line-clamp-2">
                  {job.description}
                </p>
              )}

              <div className="flex flex-wrap gap-1 mb-4">
                {job.skills.slice(0, 4).map((skill, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {skill}
                  </Badge>
                ))}
                {job.skills.length > 4 && (
                  <Badge variant="outline" className="text-xs">
                    +{job.skills.length - 4} more
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 text-sm text-gray-500">
                  <div className="flex items-center space-x-1">
                    <Clock className="w-4 h-4" />
                    <span>{getTimeAgo(job.postedDate)}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Users className="w-4 h-4" />
                    <span>{job.applicants} applicants</span>
                  </div>
                  {job.matchScore && (
                    <div className="flex items-center space-x-1">
                      <Star className="w-4 h-4 text-yellow-500" />
                      <span className="text-green-600 font-medium">{job.matchScore}% match</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end space-y-2 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                toggleSaveJob(job.id)
              }}
              className={cn("h-8 w-8 p-0", job.isSaved && "text-pink-600")}
            >
              <Bookmark className={cn("w-4 h-4", job.isSaved && "fill-current")} />
            </Button>

            <div className="flex space-x-2">
              <Dialog>
                <DialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    View Details
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <JobDetails job={job} onApply={() => applyToJob(job.id)} />
                </DialogContent>
              </Dialog>

              {job.easyApply ? (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    applyToJob(job.id)
                  }}
                  className="bg-pink-600 hover:bg-pink-700 text-white"
                >
                  Easy Apply
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation()
                    applyToJob(job.id)
                  }}
                >
                  Apply
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const JobDetails = ({ job, onApply }) => (
    <div className="space-y-6">
      <DialogHeader>
        <div className="flex items-start space-x-4">
          <Avatar className="w-16 h-16">
            <AvatarImage src={job.company.logo} alt={job.company.name} />
            <AvatarFallback>
              {job.company.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <DialogTitle className="text-2xl">{job.title}</DialogTitle>
            <p className="text-lg text-gray-700">{job.company.name}</p>
            <div className="flex items-center space-x-4 text-sm text-gray-600 mt-2">
              <span>{job.location}</span>
              <span>•</span>
              <span>{job.type}</span>
              <span>•</span>
              <span>{job.workMode}</span>
            </div>
          </div>
        </div>
      </DialogHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Job Description</h3>
            <p className="text-gray-700 leading-relaxed">{job.description}</p>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Requirements</h3>
            <ul className="space-y-2">
              {job.requirements.map((req, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">{req}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Benefits</h3>
            <ul className="space-y-2">
              {job.benefits.map((benefit, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <Star className="w-4 h-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="p-4">
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">Salary Range</p>
                  <p className="font-semibold text-lg">{formatSalary(job.salary)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Company Size</p>
                  <p className="font-medium">{job.company.size}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Industry</p>
                  <p className="font-medium">{job.company.industry}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Posted</p>
                  <p className="font-medium">{getTimeAgo(job.postedDate)}</p>
                </div>
                {job.matchScore && (
                  <div>
                    <p className="text-sm text-gray-600 mb-2">Profile Match</p>
                    <div className="space-y-2">
                      <Progress value={job.matchScore} className="h-2" />
                      <p className="text-sm font-medium text-green-600">{job.matchScore}% match</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Button onClick={onApply} className="w-full bg-pink-600 hover:bg-pink-700 text-white">
              {job.easyApply ? "Easy Apply" : "Apply Now"}
            </Button>
            <Button variant="outline" className="w-full">
              <Share2 className="w-4 h-4 mr-2" />
              Share Job
            </Button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <Briefcase className="w-8 h-8 mr-3 text-pink-600" />
            Jobs & Opportunities
          </h1>
          <p className="text-gray-600 mt-1">Discover your next career opportunity</p>
        </div>

        <div className="flex items-center space-x-3">
          <Button variant="outline">
            <AlertCircle className="w-4 h-4 mr-2" />
            Job Alerts
          </Button>
          <Button className="bg-pink-600 hover:bg-pink-700 text-white">
            <Heart className="w-4 h-4 mr-2" />
            Career Preferences
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-3">
          {/* Search and Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      placeholder="Job title, skills, or company"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Input
                    placeholder="Location"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                  />
                  <Select value={jobTypeFilter} onValueChange={setJobTypeFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="Job Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All Types</SelectItem>
                      <SelectItem value="Full-time">Full-time</SelectItem>
                      <SelectItem value="Part-time">Part-time</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                      <SelectItem value="Freelance">Freelance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="browse">Browse Jobs</TabsTrigger>
              <TabsTrigger value="saved">
                Saved Jobs
                <Badge className="ml-2 bg-pink-100 text-pink-700">
                  {jobs.filter(j => j.isSaved).length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="applied">Applied</TabsTrigger>
              <TabsTrigger value="alerts">Job Alerts</TabsTrigger>
            </TabsList>

            <TabsContent value="browse" className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-gray-600">
                  {filteredJobs.length} jobs found
                </p>
                <Select defaultValue="relevance">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="relevance">Most Relevant</SelectItem>
                    <SelectItem value="date">Most Recent</SelectItem>
                    <SelectItem value="salary">Highest Salary</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {filteredJobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </TabsContent>

            <TabsContent value="saved" className="space-y-4">
              {jobs.filter(j => j.isSaved).map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </TabsContent>

            <TabsContent value="applied">
              <Card>
                <CardContent className="p-8 text-center">
                  <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No applications yet</h3>
                  <p className="text-gray-600">Start applying to jobs to track your applications here.</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="alerts">
              <div className="space-y-4">
                {jobAlerts.map((alert) => (
                  <Card key={alert.id}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-gray-900">{alert.keywords}</h3>
                          <p className="text-sm text-gray-600">{alert.location} • {alert.frequency}</p>
                          {alert.newJobs > 0 && (
                            <Badge className="mt-2 bg-green-100 text-green-700">
                              {alert.newJobs} new jobs
                            </Badge>
                          )}
                        </div>
                        <div className="flex space-x-2">
                          <Button variant="outline" size="sm">Edit</Button>
                          <Button variant="outline" size="sm" className="text-red-600">Delete</Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                <Button className="w-full bg-pink-600 hover:bg-pink-700 text-white">
                  Create New Alert
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Career Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Career Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-pink-600">
                  {careerInsights.loading ? '...' : careerInsights.profileViews.toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Profile views this week</div>
              </div>
              <Separator />
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Search appearances</span>
                  <span className="font-semibold">
                    {careerInsights.loading ? '...' : careerInsights.searchAppearances.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Recruiter views</span>
                  <span className="font-semibold text-green-600">
                    {careerInsights.loading ? '...' : careerInsights.recruiterViews.toLocaleString()}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skills in Demand */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Skills in Demand</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {careerInsights.skillsInDemand.map((skill, index) => (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-900">{skill}</span>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    High Demand
                  </Badge>
                </div>
              ))}
              <Button variant="outline" size="sm" className="w-full mt-3">
                View All Skills
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Calendar className="w-4 h-4 mr-2" />
                Schedule Career Call
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Star className="w-4 h-4 mr-2" />
                Improve Profile
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Users className="w-4 h-4 mr-2" />
                Find Mentors
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
