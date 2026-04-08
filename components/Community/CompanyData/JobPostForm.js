"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from '@/lib/supabase'
import { Briefcase, MapPin, DollarSign, Clock, Award, FileText, Building, X, Eye, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

const JOB_TYPES = [
  { value: "full-time", label: "Full Time" },
  { value: "part-time", label: "Part Time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
  { value: "remote", label: "Remote" }
]

const EXPERIENCE_LEVELS = [
  { value: "entry", label: "Entry Level" },
  { value: "mid", label: "Mid Level" },
  { value: "senior", label: "Senior Level" },
  { value: "executive", label: "Executive" }
]

const INDUSTRIES = [
  "Technology",
  "Healthcare",
  "Finance",
  "Education",
  "Manufacturing",
  "Retail",
  "Hospitality",
  "Construction",
  "Marketing",
  "Design",
  "Sustainability",
  "HR",
  "easy-apply",
  "pharma-manufacturing",
  "social-impact",
  "it-government",
  "hybrid",
  "operations",
  "biotech",
  "remote-work",
  "sales",
  "Other"
]

export default function JobPostForm() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState(null)
  const [companyPages, setCompanyPages] = useState([])
  const [selectedCompany, setSelectedCompany] = useState(null)
  const [selectedIndustries, setSelectedIndustries] = useState([])
  const [customIndustry, setCustomIndustry] = useState("")

  const [formData, setFormData] = useState({
    title: "",
    company_name: "",
    location: "",
    job_type: "full-time",
    experience_level: "entry",
    salary_range: "",
    description: "",
    requirements: "",
    benefits: "",
    company_logo: "",
    is_remote: false,
    is_active: true,
    industry: ""
  })

  const [errors, setErrors] = useState({})

  // Fetch user and company pages
  useEffect(() => {
    const fetchUserAndCompanies = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        setUser(user)

        if (user) {
          // Fetch user's company pages
          const { data: pages, error } = await supabase
            .from('companypages')
            .select('*')
            .eq('created_by', user.id)
            .order('created_at', { ascending: false })

          if (!error && pages) {
            setCompanyPages(pages)
            if (pages.length > 0) {
              setSelectedCompany(pages[0])
              setFormData(prev => ({
                ...prev,
                company_name: pages[0].name,
                company_logo: pages[0].logo_url || "",
                industry: pages[0].industry || ""
              }))
              // Auto-select company industry if available
              if (pages[0].industry && INDUSTRIES.includes(pages[0].industry)) {
                setSelectedIndustries([pages[0].industry])
              }
            }
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error)
      }
    }

    fetchUserAndCompanies()
  }, [])

  const validateForm = () => {
    const newErrors = {}

    if (!formData.title.trim()) {
      newErrors.title = "Job title is required"
    }

    if (!formData.company_name.trim()) {
      newErrors.company_name = "Company name is required"
    }

    if (!formData.location.trim() && !formData.is_remote) {
      newErrors.location = "Location is required for non-remote jobs"
    }

    if (!formData.description.trim()) {
      newErrors.description = "Job description is required"
    }

    if (!formData.requirements.trim()) {
      newErrors.requirements = "Job requirements are required"
    }

    if (selectedIndustries.length === 0 && !formData.industry.trim()) {
      newErrors.industry = "Please select at least one industry or enter a custom industry"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ""
      }))
    }
  }

  const handleCompanySelect = (company) => {
    setSelectedCompany(company)
    setFormData(prev => ({
      ...prev,
      company_name: company.name,
      company_logo: company.logo_url || "",
      industry: company.industry || ""
    }))
    
    // Auto-select company industry if available
    if (company.industry && INDUSTRIES.includes(company.industry)) {
      setSelectedIndustries([company.industry])
    } else {
      setSelectedIndustries([])
    }
  }

  const handleIndustrySelect = (industry) => {
    if (selectedIndustries.includes(industry)) {
      setSelectedIndustries(prev => prev.filter(item => item !== industry))
    } else {
      setSelectedIndustries(prev => [...prev, industry])
    }
    
    // Clear custom industry when selecting from predefined list
    if (industry !== "Other") {
      setCustomIndustry("")
      setFormData(prev => ({ ...prev, industry: "" }))
    }
    
    // Clear error
    if (errors.industry) {
      setErrors(prev => ({ ...prev, industry: "" }))
    }
  }

  const handleCustomIndustryChange = (value) => {
    setCustomIndustry(value)
    setFormData(prev => ({ ...prev, industry: value }))
    
    // Clear error
    if (errors.industry) {
      setErrors(prev => ({ ...prev, industry: "" }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      toast.error("Please fix the errors before submitting")
      return
    }

    if (!user) {
      toast.error("Please sign in to post a job")
      return
    }

    setLoading(true)

    try {
      // Prepare industry data - use selected industries or custom industry
      const industryData = selectedIndustries.length > 0 ? selectedIndustries.join(", ") : formData.industry

      const { data, error } = await supabase
        .from('jobs')
        .insert([
          {
            ...formData,
            industry: industryData,
            posted_by: user.id,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
          }
        ])
        .select()

      if (error) {
        throw error
      }

      toast.success("Job posted successfully!")
      router.push('/community/jobs')
    } catch (error) {
      console.error('Error posting job:', error)
      toast.error("Failed to post job. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const addBulletPoint = (field) => {
    const newPoint = "• "
    setFormData(prev => ({
      ...prev,
      [field]: prev[field] ? prev[field] + "\n" + newPoint : newPoint
    }))
  }

  const removeIndustry = (industryToRemove) => {
    setSelectedIndustries(prev => prev.filter(industry => industry !== industryToRemove))
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Post a Job</h1>
          <p className="text-gray-600">Reach qualified candidates and grow your team</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="border-b bg-white">
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-blue-600" />
              Job Details
            </CardTitle>
            <CardDescription>
              Fill in the details about the position you're hiring for
            </CardDescription>
          </CardHeader>
          
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Company Selection */}
              {companyPages.length > 0 && (
                <div className="space-y-4">
                  <Label>Select Company</Label>
                  <div className="flex flex-wrap gap-2">
                    {companyPages.map((company) => (
                      <Badge
                        key={company.id}
                        variant={selectedCompany?.id === company.id ? "default" : "outline"}
                        className="cursor-pointer px-3 py-2"
                        onClick={() => handleCompanySelect(company)}
                      >
                        <Building className="w-3 h-3 mr-1" />
                        {company.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Job Title */}
              <div className="space-y-2">
                <Label htmlFor="title" className="flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  Job Title *
                </Label>
                <Input
                  id="title"
                  placeholder="e.g. Senior Frontend Developer"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className={errors.title ? "border-red-500" : ""}
                />
                {errors.title && (
                  <p className="text-red-500 text-sm">{errors.title}</p>
                )}
              </div>

              {/* Company Name */}
              <div className="space-y-2">
                <Label htmlFor="company_name" className="flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  Company Name *
                </Label>
                <Input
                  id="company_name"
                  placeholder="e.g. Tech Corp Inc."
                  value={formData.company_name}
                  onChange={(e) => handleInputChange('company_name', e.target.value)}
                  className={errors.company_name ? "border-red-500" : ""}
                />
                {errors.company_name && (
                  <p className="text-red-500 text-sm">{errors.company_name}</p>
                )}
              </div>

              {/* Industry Selection */}
              <div className="space-y-4">
                <Label className="flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Industry *
                </Label>
                
                {/* Selected Industries Display */}
                {selectedIndustries.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {selectedIndustries.map((industry) => (
                      <Badge key={industry} variant="secondary" className="flex items-center gap-1">
                        {industry}
                        <X 
                          className="w-3 h-3 cursor-pointer hover:text-red-500" 
                          onClick={() => removeIndustry(industry)}
                        />
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Industry Selection Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-2 border rounded-lg">
                  {INDUSTRIES.map((industry) => (
                    <div
                      key={industry}
                      className={`flex items-center space-x-2 p-2 rounded-md cursor-pointer border transition-colors ${
                        selectedIndustries.includes(industry)
                          ? "bg-blue-50 border-blue-200 text-blue-700"
                          : "bg-white border-gray-200 hover:bg-gray-50"
                      }`}
                      onClick={() => handleIndustrySelect(industry)}
                    >
                      <div className={`w-3 h-3 rounded border ${
                        selectedIndustries.includes(industry) 
                          ? "bg-blue-600 border-blue-600" 
                          : "bg-white border-gray-300"
                      }`} />
                      <span className="text-sm">{industry}</span>
                    </div>
                  ))}
                </div>

                {/* Custom Industry Input */}
                {(selectedIndustries.includes("Other") || selectedIndustries.length === 0) && (
                  <div className="space-y-2 mt-3">
                    <Label htmlFor="customIndustry">Custom Industry</Label>
                    <Input
                      id="customIndustry"
                      placeholder="Enter your industry if not listed above"
                      value={customIndustry}
                      onChange={(e) => handleCustomIndustryChange(e.target.value)}
                    />
                    <p className="text-sm text-gray-500">
                      Enter a specific industry if you don't see it in the list above
                    </p>
                  </div>
                )}

                {errors.industry && (
                  <p className="text-red-500 text-sm">{errors.industry}</p>
                )}
              </div>

              {/* Location and Remote Work */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location" className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Location {!formData.is_remote && "*"}
                  </Label>
                  <Input
                    id="location"
                    placeholder="e.g. New York, NY"
                    value={formData.location}
                    onChange={(e) => handleInputChange('location', e.target.value)}
                    disabled={formData.is_remote}
                    className={errors.location ? "border-red-500" : ""}
                  />
                  {errors.location && (
                    <p className="text-red-500 text-sm">{errors.location}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="is_remote" className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Remote Work
                  </Label>
                  <div className="flex items-center space-x-2 p-2 border rounded-lg">
                    <Switch
                      id="is_remote"
                      checked={formData.is_remote}
                      onCheckedChange={(checked) => handleInputChange('is_remote', checked)}
                    />
                    <Label htmlFor="is_remote" className="cursor-pointer">
                      This is a remote position
                    </Label>
                  </div>
                </div>
              </div>

              {/* Job Type and Experience Level */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="job_type" className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Job Type *
                  </Label>
                  <Select
                    value={formData.job_type}
                    onValueChange={(value) => handleInputChange('job_type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select job type" />
                    </SelectTrigger>
                    <SelectContent>
                      {JOB_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="experience_level" className="flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Experience Level *
                  </Label>
                  <Select
                    value={formData.experience_level}
                    onValueChange={(value) => handleInputChange('experience_level', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select experience level" />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <SelectItem key={level.value} value={level.value}>
                          {level.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Salary Range */}
              <div className="space-y-2">
                <Label htmlFor="salary_range" className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  Salary Range
                </Label>
                <Input
                  id="salary_range"
                  placeholder="e.g. $80,000 - $120,000 per year"
                  value={formData.salary_range}
                  onChange={(e) => handleInputChange('salary_range', e.target.value)}
                />
                <p className="text-sm text-gray-500">
                  Optional, but recommended to attract more applicants
                </p>
              </div>

              {/* Job Description */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="description" className="flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Job Description *
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBulletPoint('description')}
                  >
                    Add Bullet Point
                  </Button>
                </div>
                <Textarea
                  id="description"
                  placeholder="Describe the role, responsibilities, and what makes this position exciting..."
                  rows={6}
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className={errors.description ? "border-red-500" : ""}
                />
                {errors.description && (
                  <p className="text-red-500 text-sm">{errors.description}</p>
                )}
                <p className="text-sm text-gray-500">
                  Use bullet points (•) to make the description more readable
                </p>
              </div>

              {/* Requirements */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="requirements" className="flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Requirements & Qualifications *
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBulletPoint('requirements')}
                  >
                    Add Bullet Point
                  </Button>
                </div>
                <Textarea
                  id="requirements"
                  placeholder="List the required skills, education, experience, and qualifications..."
                  rows={6}
                  value={formData.requirements}
                  onChange={(e) => handleInputChange('requirements', e.target.value)}
                  className={errors.requirements ? "border-red-500" : ""}
                />
                {errors.requirements && (
                  <p className="text-red-500 text-sm">{errors.requirements}</p>
                )}
              </div>

              {/* Benefits */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="benefits" className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    Benefits & Perks
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addBulletPoint('benefits')}
                  >
                    Add Bullet Point
                  </Button>
                </div>
                <Textarea
                  id="benefits"
                  placeholder="What makes your company great to work for? (health insurance, flexible hours, professional development, etc.)"
                  rows={4}
                  value={formData.benefits}
                  onChange={(e) => handleInputChange('benefits', e.target.value)}
                />
              </div>

              {/* Company Logo URL */}
              <div className="space-y-2">
                <Label htmlFor="company_logo">Company Logo URL</Label>
                <Input
                  id="company_logo"
                  placeholder="https://example.com/logo.png"
                  value={formData.company_logo}
                  onChange={(e) => handleInputChange('company_logo', e.target.value)}
                />
                <p className="text-sm text-gray-500">
                  Optional. Add a direct link to your company logo image
                </p>
              </div>

              {/* Form Actions */}
              <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t">
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                >
                  {loading ? "Posting Job..." : "Post Job"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-500">
                  Your job will be active for 30 days and visible to our community members
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Preview Card */}
        {(formData.title || formData.company_name) && (
          <Card className="mt-8 shadow-lg">
            <CardHeader className="border-b bg-white">
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-green-600" />
                Job Preview
              </CardTitle>
              <CardDescription>
                This is how your job will appear to candidates
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    {formData.company_logo && (
                      <img
                        src={formData.company_logo}
                        alt={formData.company_name}
                        className="w-12 h-12 rounded-lg object-cover border"
                      />
                    )}
                    <div>
                      <h3 className="font-semibold text-lg text-gray-900">
                        {formData.title || "Job Title"}
                      </h3>
                      <p className="text-gray-600 font-medium">
                        {formData.company_name || "Company Name"}
                      </p>
                      
                      {/* Industry in Preview */}
                      {(selectedIndustries.length > 0 || formData.industry) && (
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <Badge variant="outline" className="flex items-center gap-1">
                            <Tag className="w-3 h-3" />
                            {selectedIndustries.length > 0 ? selectedIndustries.join(", ") : formData.industry}
                          </Badge>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <Badge variant="outline" className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {formData.is_remote ? "Remote" : formData.location || "Location"}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {JOB_TYPES.find(t => t.value === formData.job_type)?.label || "Full Time"}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Award className="w-3 h-3" />
                          {EXPERIENCE_LEVELS.find(l => l.value === formData.experience_level)?.label || "Entry Level"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                {formData.salary_range && (
                  <div className="flex items-center gap-2 text-green-600 font-medium">
                    <DollarSign className="w-4 h-4" />
                    {formData.salary_range}
                  </div>
                )}

                {formData.description && (
                  <div className="prose prose-sm max-w-none">
                    <h4 className="font-semibold text-gray-900 mb-2">Description</h4>
                    <p className="text-gray-700 whitespace-pre-line">
                      {formData.description}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}