"use client"

import { useState, useEffect } from "react"
import { 
  Search, 
  Users, 
  Briefcase, 
  Building2, 
  FileText,
  Hash,
  MapPin,
  Calendar,
  TrendingUp,
  Filter,
  Star,
  Eye,
  MessageCircle,
  UserPlus,
  Bookmark,
  Share2,
  Clock,
  Award
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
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

const searchSuggestions = [
  "Product Manager",
  "UX Designer", 
  "Software Engineer",
  "Data Scientist",
  "Marketing Manager",
  "React Developer",
  "Machine Learning",
  "Startup",
  "Remote Work"
]

const trendingSearches = [
  { query: "AI Engineer", trend: "+45%" },
  { query: "Product Manager", trend: "+23%" },
  { query: "Remote Jobs", trend: "+18%" },
  { query: "Startup Founder", trend: "+12%" }
]

const sampleResults = {
  people: [
    {
      id: 1,
      name: "Sarah Johnson",
      title: "Senior Product Manager",
      company: "TechCorp Inc.",
      location: "San Francisco, CA",
      avatar: "/placeholder.svg",
      mutualConnections: 23,
      isVerified: true,
      headline: "Building products that users love • 10+ years in tech",
      skills: ["Product Management", "User Research", "Strategy"]
    },
    {
      id: 2,
      name: "Michael Chen",
      title: "Full Stack Developer",
      company: "StartupXYZ",
      location: "New York, NY",
      avatar: "/placeholder.svg",
      mutualConnections: 8,
      isVerified: false,
      headline: "Passionate about building scalable web applications",
      skills: ["React", "Node.js", "Python"]
    }
  ],
  jobs: [
    {
      id: 1,
      title: "Senior Product Manager",
      company: "TechCorp Inc.",
      location: "San Francisco, CA",
      type: "Full-time",
      salary: "$150K - $200K",
      postedDate: "2 days ago",
      applicants: 47,
      easyApply: true
    },
    {
      id: 2,
      title: "Product Manager",
      company: "GrowthCo",
      location: "Remote",
      type: "Full-time", 
      salary: "$120K - $160K",
      postedDate: "1 week ago",
      applicants: 89,
      easyApply: false
    }
  ],
  companies: [
    {
      id: 1,
      name: "TechCorp Inc.",
      industry: "Technology",
      size: "1000-5000 employees",
      location: "San Francisco, CA",
      logo: "/placeholder.svg",
      followers: 25000,
      openJobs: 12,
      description: "Leading technology company building the future of digital experiences"
    },
    {
      id: 2,
      name: "StartupXYZ",
      industry: "Software",
      size: "10-50 employees", 
      location: "Austin, TX",
      logo: "/placeholder.svg",
      followers: 1200,
      openJobs: 5,
      description: "Fast-growing startup revolutionizing project management"
    }
  ],
  posts: [
    {
      id: 1,
      author: {
        name: "Sarah Johnson",
        avatar: "/placeholder.svg",
        title: "Senior Product Manager"
      },
      content: "Just launched our new AI-powered feature that reduces user onboarding time by 60%! Key learnings from this project...",
      timestamp: "2 hours ago",
      likes: 234,
      comments: 45,
      engagement: "high"
    },
    {
      id: 2,
      author: {
        name: "Michael Chen", 
        avatar: "/placeholder.svg",
        title: "Full Stack Developer"
      },
      content: "Building in public: Day 30 of creating an open-source project management tool. Progress so far...",
      timestamp: "4 hours ago",
      likes: 156,
      comments: 32,
      engagement: "medium"
    }
  ],
  hashtags: [
    { tag: "ProductManagement", posts: 12400, growth: "+15%" },
    { tag: "TechCareers", posts: 8900, growth: "+23%" },
    { tag: "RemoteWork", posts: 15600, growth: "+8%" },
    { tag: "Innovation", posts: 9800, growth: "+12%" }
  ]
}

export default function EnhancedSearch() {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [results, setResults] = useState(sampleResults)
  const [isSearching, setIsSearching] = useState(false)
  const [filters, setFilters] = useState({
    location: "",
    industry: "",
    company: "",
    experience: ""
  })
  const [showFilters, setShowFilters] = useState(false)

  const handleSearch = async (query) => {
    if (!query.trim()) return
    
    setIsSearching(true)
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 500))
    setIsSearching(false)
    
    // In a real app, you'd fetch results from your API
    // setResults(searchResults)
  }

  useEffect(() => {
    if (searchQuery) {
      const debounceTimer = setTimeout(() => {
        handleSearch(searchQuery)
      }, 300)
      return () => clearTimeout(debounceTimer)
    }
  }, [searchQuery])

  const getResultCount = (type) => {
    switch (type) {
      case "people": return results.people?.length || 0
      case "jobs": return results.jobs?.length || 0
      case "companies": return results.companies?.length || 0
      case "posts": return results.posts?.length || 0
      default:
        return (results.people?.length || 0) + 
               (results.jobs?.length || 0) + 
               (results.companies?.length || 0) + 
               (results.posts?.length || 0)
    }
  }

  const PersonCard = ({ person }) => (
    <Card className="hover:shadow-lg transition-all duration-200">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <Avatar className="w-16 h-16">
            <AvatarImage src={person.avatar} alt={person.name} />
            <AvatarFallback>
              {person.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h3 className="font-semibold text-lg text-gray-900 hover:text-pink-600 cursor-pointer">
                {person.name}
              </h3>
              {person.isVerified && (
                <Badge className="bg-blue-100 text-blue-800 text-xs">
                  ✓ Verified
                </Badge>
              )}
            </div>

            <p className="text-gray-700 font-medium mb-1">{person.title}</p>
            <p className="text-gray-600 text-sm mb-2">{person.company} • {person.location}</p>
            <p className="text-gray-700 text-sm mb-3 line-clamp-2">{person.headline}</p>

            <div className="flex flex-wrap gap-1 mb-3">
              {person.skills.slice(0, 3).map((skill, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {skill}
                </Badge>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {person.mutualConnections} mutual connections
              </p>
              <div className="flex space-x-2">
                <Button size="sm" variant="outline">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Message
                </Button>
                <Button size="sm" className="bg-pink-600 hover:bg-pink-700 text-white">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Connect
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const JobCard = ({ job }) => (
    <Card className="hover:shadow-lg transition-all duration-200">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-gray-900 hover:text-pink-600 cursor-pointer mb-1">
              {job.title}
            </h3>
            <p className="text-gray-700 font-medium mb-2">{job.company}</p>
            
            <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
              <div className="flex items-center space-x-1">
                <MapPin className="w-4 h-4" />
                <span>{job.location}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Briefcase className="w-4 h-4" />
                <span>{job.type}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>{job.postedDate}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="font-semibold text-gray-900">{job.salary}</p>
                <p className="text-sm text-gray-500">{job.applicants} applicants</p>
              </div>
              
              <div className="flex space-x-2">
                <Button variant="ghost" size="sm">
                  <Bookmark className="w-4 h-4" />
                </Button>
                <Button size="sm" className="bg-pink-600 hover:bg-pink-700 text-white">
                  {job.easyApply ? "Easy Apply" : "Apply"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const CompanyCard = ({ company }) => (
    <Card className="hover:shadow-lg transition-all duration-200">
      <CardContent className="p-6">
        <div className="flex items-start space-x-4">
          <Avatar className="w-16 h-16">
            <AvatarImage src={company.logo} alt={company.name} />
            <AvatarFallback>
              {company.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg text-gray-900 hover:text-pink-600 cursor-pointer mb-1">
              {company.name}
            </h3>
            <p className="text-gray-600 text-sm mb-2">{company.industry} • {company.size}</p>
            <p className="text-gray-600 text-sm mb-3">{company.location}</p>
            <p className="text-gray-700 text-sm mb-4 line-clamp-2">{company.description}</p>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>{company.followers.toLocaleString()} followers</span>
                <span>{company.openJobs} open jobs</span>
              </div>
              <div className="flex space-x-2">
                <Button size="sm" variant="outline">
                  Follow
                </Button>
                <Button size="sm" className="bg-pink-600 hover:bg-pink-700 text-white">
                  View Jobs
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const PostCard = ({ post }) => (
    <Card className="hover:shadow-lg transition-all duration-200">
      <CardContent className="p-6">
        <div className="flex items-start space-x-3">
          <Avatar className="w-12 h-12">
            <AvatarImage src={post?.author?.avatar_url} alt={post?.author?.full_name || post?.author?.username || 'User'} />
            <AvatarFallback>
              {(post?.author?.full_name || post?.author?.username || 'U').split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-2">
              <h4 className="font-semibold text-gray-900">{post?.author?.full_name || post?.author?.username || 'User'}</h4>
              <span className="text-gray-500">•</span>
              <span className="text-sm text-gray-500">{post.timestamp}</span>
            </div>
            
            <p className="text-gray-600 text-sm mb-3">{post.author.title}</p>
            <p className="text-gray-900 leading-relaxed mb-4 line-clamp-3">{post.content}</p>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>{post.likes} likes</span>
                <span>{post.comments} comments</span>
                <Badge 
                  variant="outline" 
                  className={cn(
                    "text-xs",
                    post.engagement === "high" && "border-green-200 text-green-700",
                    post.engagement === "medium" && "border-yellow-200 text-yellow-700"
                  )}
                >
                  {post.engagement} engagement
                </Badge>
              </div>
              
              <div className="flex space-x-2">
                <Button variant="ghost" size="sm">
                  <MessageCircle className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm">
                  <Share2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Search Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-gray-900">
          Discover Your Professional Network
        </h1>
        <p className="text-gray-600">
          Find people, jobs, companies, and content that matter to your career
        </p>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search for people, jobs, companies, or posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-14 text-lg"
            />
            {isSearching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <div className="w-5 h-5 border-2 border-pink-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>

          {/* Search Suggestions */}
          {!searchQuery && (
            <div className="mt-4">
              <p className="text-sm text-gray-600 mb-3">Popular searches:</p>
              <div className="flex flex-wrap gap-2">
                {searchSuggestions.map((suggestion, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => setSearchQuery(suggestion)}
                    className="text-sm"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Results */}
        <div className="lg:col-span-3">
          {searchQuery ? (
            <>
              {/* Filters */}
              <div className="flex items-center justify-between mb-6">
                <p className="text-gray-600">
                  Search results for "{searchQuery}"
                </p>
                <Button
                  variant="outline"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                </Button>
              </div>

              {showFilters && (
                <Card className="mb-6">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <Select value={filters.location} onValueChange={(value) => setFilters(prev => ({ ...prev, location: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Location" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">All Locations</SelectItem>
                          <SelectItem value="sf">San Francisco</SelectItem>
                          <SelectItem value="ny">New York</SelectItem>
                          <SelectItem value="remote">Remote</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select value={filters.industry} onValueChange={(value) => setFilters(prev => ({ ...prev, industry: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Industry" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">All Industries</SelectItem>
                          <SelectItem value="tech">Technology</SelectItem>
                          <SelectItem value="finance">Finance</SelectItem>
                          <SelectItem value="healthcare">Healthcare</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select value={filters.company} onValueChange={(value) => setFilters(prev => ({ ...prev, company: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Company Size" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">All Sizes</SelectItem>
                          <SelectItem value="startup">Startup (1-50)</SelectItem>
                          <SelectItem value="medium">Medium (51-500)</SelectItem>
                          <SelectItem value="large">Large (500+)</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select value={filters.experience} onValueChange={(value) => setFilters(prev => ({ ...prev, experience: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Experience" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">All Levels</SelectItem>
                          <SelectItem value="entry">Entry Level</SelectItem>
                          <SelectItem value="mid">Mid Level</SelectItem>
                          <SelectItem value="senior">Senior Level</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Results Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="all">
                    All ({getResultCount("all")})
                  </TabsTrigger>
                  <TabsTrigger value="people">
                    People ({getResultCount("people")})
                  </TabsTrigger>
                  <TabsTrigger value="jobs">
                    Jobs ({getResultCount("jobs")})
                  </TabsTrigger>
                  <TabsTrigger value="companies">
                    Companies ({getResultCount("companies")})
                  </TabsTrigger>
                  <TabsTrigger value="posts">
                    Posts ({getResultCount("posts")})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-6 mt-6">
                  {results.people?.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                        <Users className="w-5 h-5 mr-2" />
                        People
                      </h2>
                      <div className="space-y-4">
                        {results.people.slice(0, 2).map((person) => (
                          <PersonCard key={person.id} person={person} />
                        ))}
                      </div>
                    </div>
                  )}

                  {results.jobs?.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                        <Briefcase className="w-5 h-5 mr-2" />
                        Jobs
                      </h2>
                      <div className="space-y-4">
                        {results.jobs.slice(0, 2).map((job) => (
                          <JobCard key={job.id} job={job} />
                        ))}
                      </div>
                    </div>
                  )}

                  {results.companies?.length > 0 && (
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                        <Building2 className="w-5 h-5 mr-2" />
                        Companies
                      </h2>
                      <div className="space-y-4">
                        {results.companies.slice(0, 2).map((company) => (
                          <CompanyCard key={company.id} company={company} />
                        ))}
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="people" className="space-y-4 mt-6">
                  {results.people?.map((person) => (
                    <PersonCard key={person.id} person={person} />
                  ))}
                </TabsContent>

                <TabsContent value="jobs" className="space-y-4 mt-6">
                  {results.jobs?.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </TabsContent>

                <TabsContent value="companies" className="space-y-4 mt-6">
                  {results.companies?.map((company) => (
                    <CompanyCard key={company.id} company={company} />
                  ))}
                </TabsContent>

                <TabsContent value="posts" className="space-y-4 mt-6">
                  {results.posts?.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </TabsContent>
              </Tabs>
            </>
          ) : (
            /* Landing State */
            <div className="text-center py-12">
              <Search className="w-16 h-16 text-gray-300 mx-auto mb-6" />
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Start your search
              </h2>
              <p className="text-gray-600 mb-8">
                Use the search bar above to find people, jobs, companies, and content
              </p>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Trending Searches */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Trending Searches
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {trendingSearches.map((search, index) => (
                <div key={index} className="flex items-center justify-between">
                  <button
                    onClick={() => setSearchQuery(search.query)}
                    className="text-left hover:text-pink-600 transition-colors"
                  >
                    <p className="font-medium text-gray-900">{search.query}</p>
                  </button>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    {search.trend}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Popular Hashtags */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Hash className="w-5 h-5 mr-2" />
                Popular Hashtags
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {results.hashtags?.map((hashtag, index) => (
                <div key={index} className="flex items-center justify-between">
                  <button
                    onClick={() => setSearchQuery(`#${hashtag.tag}`)}
                    className="text-left hover:text-pink-600 transition-colors"
                  >
                    <p className="font-medium text-gray-900">#{hashtag.tag}</p>
                    <p className="text-sm text-gray-500">{hashtag.posts.toLocaleString()} posts</p>
                  </button>
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                    {hashtag.growth}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Search Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Search Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-gray-600">
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>Use quotes for exact phrases: "product manager"</p>
              </div>
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>Add location: designer in "New York"</p>
              </div>
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>Use hashtags: #remotework #startup</p>
              </div>
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>Company search: @google @microsoft</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
