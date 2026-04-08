"use client"

import { useState, useRef } from "react"
import { 
  Camera, 
  Edit3, 
  MapPin, 
  Calendar, 
  Building2, 
  GraduationCap,
  Award,
  Star,
  ExternalLink,
  Plus,
  X,
  Save,
  Eye,
  Share2,
  MessageCircle,
  Users,
  TrendingUp,
  Briefcase
} from "lucide-react"
import EditIcon, { ProfileEditIcon } from "@/components/ui/edit-icon"
import CopyProfileLink from "@/components/ui/copy-profile-link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const sampleProfile = {
  id: 1,
  name: "Sarah Johnson",
  title: "Senior Product Manager",
  company: "TechCorp Inc.",
  location: "San Francisco, CA",
  avatar: "/placeholder.svg",
  coverImage: "https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=200&fit=crop",
  isVerified: true,
  isPremium: true,
  headline: "Passionate about building products that solve real problems • 10+ years in tech • Mentor",
  about: "I'm a seasoned product manager with over 10 years of experience building and scaling digital products. I'm passionate about user-centered design, data-driven decisions, and leading cross-functional teams to deliver exceptional experiences.\n\nCurrently, I lead the core product team at TechCorp, where we've successfully launched 5 major features that increased user engagement by 40%. I love mentoring early-career professionals and contributing to the product management community.\n\nWhen I'm not working, you can find me hiking, reading about emerging technologies, or volunteering at local coding bootcamps.",
  experience: [
    {
      id: 1,
      title: "Senior Product Manager",
      company: "TechCorp Inc.",
      location: "San Francisco, CA",
      startDate: "Jan 2022",
      endDate: "Present",
      description: "Leading product strategy and development for core platform features serving 2M+ users. Increased user engagement by 40% and reduced churn by 25%.",
      skills: ["Product Strategy", "User Research", "A/B Testing", "SQL"]
    },
    {
      id: 2,
      title: "Product Manager",
      company: "StartupXYZ",
      location: "San Francisco, CA",
      startDate: "Mar 2019",
      endDate: "Dec 2021",
      description: "Managed end-to-end product development lifecycle for B2B SaaS platform. Successfully launched 3 major features and grew ARR by 150%.",
      skills: ["Product Management", "Agile", "Customer Development", "Analytics"]
    }
  ],
  education: [
    {
      id: 1,
      school: "Stanford University",
      degree: "MBA",
      field: "Technology & Innovation",
      startDate: "2017",
      endDate: "2019",
      description: "Focus on technology strategy and product innovation. Graduated Magna Cum Laude."
    },
    {
      id: 2,
      school: "UC Berkeley",
      degree: "Bachelor of Science",
      field: "Computer Science",
      startDate: "2013",
      endDate: "2017",
      description: "Specialized in human-computer interaction and software engineering."
    }
  ],
  skills: [
    { name: "Product Management", endorsements: 89, level: "expert" },
    { name: "User Research", endorsements: 67, level: "expert" },
    { name: "Data Analysis", endorsements: 45, level: "advanced" },
    { name: "Agile Methodology", endorsements: 52, level: "expert" },
    { name: "A/B Testing", endorsements: 38, level: "advanced" },
    { name: "SQL", endorsements: 29, level: "intermediate" }
  ],
  certifications: [
    {
      id: 1,
      name: "Certified Product Manager",
      issuer: "Product Management Institute",
      date: "2023",
      credentialId: "PM-2023-1234"
    },
    {
      id: 2,
      name: "Google Analytics Certified",
      issuer: "Google",
      date: "2023",
      credentialId: "GA-2023-5678"
    }
  ],
  stats: {
    profileViews: 1247,
    searchAppearances: 89,
    postViews: 15600,
    connections: 1205
  }
}

export default function EnhancedProfile({ isOwner = true, userId }) {
  const [profile, setProfile] = useState(sampleProfile)
  const [isEditing, setIsEditing] = useState(false)
  const [editingSection, setEditingSection] = useState(null)
  const [formData, setFormData] = useState(profile)
  const avatarInputRef = useRef(null)
  const coverInputRef = useRef(null)

  const profileCompleteness = 85

  const handleSave = () => {
    setProfile(formData)
    setIsEditing(false)
    setEditingSection(null)
  }

  const handleCancel = () => {
    setFormData(profile)
    setIsEditing(false)
    setEditingSection(null)
  }

  const handleImageUpload = (type, event) => {
    const file = event.target.files?.[0]
    if (file) {
      const url = URL.createObjectURL(file)
      setFormData(prev => ({
        ...prev,
        [type]: url
      }))
    }
  }

  const addExperience = () => {
    const newExperience = {
      id: Date.now(),
      title: "",
      company: "",
      location: "",
      startDate: "",
      endDate: "",
      description: "",
      skills: []
    }
    setFormData(prev => ({
      ...prev,
      experience: [newExperience, ...prev.experience]
    }))
  }

  const updateExperience = (id, updates) => {
    setFormData(prev => ({
      ...prev,
      experience: prev.experience.map(exp => 
        exp.id === id ? { ...exp, ...updates } : exp
      )
    }))
  }

  const removeExperience = (id) => {
    setFormData(prev => ({
      ...prev,
      experience: prev.experience.filter(exp => exp.id !== id)
    }))
  }

  const EditSection = ({ section, children }) => (
    <div>
      {editingSection === section ? (
        <div className="space-y-4">
          {children}
          <div className="flex space-x-2">
            <Button size="sm" onClick={handleSave} className="bg-pink-600 text-white">
              <Save className="w-4 h-4 mr-2" />
              Save
            </Button>
            <Button size="sm" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="relative group">
          {children}
          {isOwner && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <ProfileEditIcon
                onEdit={() => setEditingSection(section)}
                section={section}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Profile Header */}
      <Card className="overflow-hidden">
        <div className="relative">
          {/* Cover Image */}
          <div className="h-48 bg-gradient-to-r from-pink-500 via-purple-600 to-blue-600 relative">
            {profile.coverImage && (
              <img
                src={profile.coverImage}
                alt="Cover"
                className="w-full h-full object-cover"
              />
            )}
            {isOwner && editingSection === "cover" && (
              <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                <input
                  type="file"
                  ref={coverInputRef}
                  onChange={(e) => handleImageUpload("coverImage", e)}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  onClick={() => coverInputRef.current?.click()}
                  className="bg-white text-gray-900"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Update Cover
                </Button>
              </div>
            )}
            {isOwner && editingSection !== "cover" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setEditingSection("cover")}
                className="absolute top-4 right-4 bg-white bg-opacity-90"
              >
                <Camera className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* Profile Info */}
          <div className="px-6 pb-6">
            <div className="flex flex-col md:flex-row md:items-end md:space-x-6 -mt-16 relative">
              {/* Avatar */}
              <div className="relative">
                <Avatar className="w-32 h-32 border-4 border-white shadow-lg">
                  <AvatarImage src={formData.avatar} alt={formData.name} />
                  <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold text-4xl">
                    {formData.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                {isOwner && (
                  <Button
                    size="sm"
                    onClick={() => avatarInputRef.current?.click()}
                    className="absolute bottom-2 right-2 w-8 h-8 p-0 rounded-full bg-white text-gray-700 hover:bg-gray-50"
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
                )}
                <input
                  type="file"
                  ref={avatarInputRef}
                  onChange={(e) => handleImageUpload("avatar", e)}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              {/* Basic Info */}
              <div className="flex-1 mt-4 md:mt-0">
                <EditSection section="basic">
                  {editingSection === "basic" ? (
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="title">Professional Title</Label>
                        <Input
                          id="title"
                          value={formData.title}
                          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="company">Company</Label>
                        <Input
                          id="company"
                          value={formData.company}
                          onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="location">Location</Label>
                        <Input
                          id="location"
                          value={formData.location}
                          onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="headline">Professional Headline</Label>
                        <Textarea
                          id="headline"
                          value={formData.headline}
                          onChange={(e) => setFormData(prev => ({ ...prev, headline: e.target.value }))}
                          rows={2}
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <h1 className="text-3xl font-bold text-gray-900">{profile.name}</h1>
                        {profile.isVerified && (
                          <Badge className="bg-blue-100 text-blue-800">
                            ✓ Verified
                          </Badge>
                        )}
                        {profile.isPremium && (
                          <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white">
                            ⭐ Premium
                          </Badge>
                        )}
                      </div>
                      <p className="text-xl text-gray-700 mb-2">{profile.title}</p>
                      <div className="flex items-center space-x-4 text-gray-600 mb-3">
                        <div className="flex items-center space-x-1">
                          <Building2 className="w-4 h-4" />
                          <span>{profile.company}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <MapPin className="w-4 h-4" />
                          <span>{profile.location}</span>
                        </div>
                      </div>
                      <p className="text-gray-700 leading-relaxed">{profile.headline}</p>
                    </div>
                  )}
                </EditSection>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2 mt-4 md:mt-0">
                {!isOwner ? (
                  <>
                    <Button className="bg-pink-600 text-white">
                      <Plus className="w-4 h-4 mr-2" />
                      Connect
                    </Button>
                    <Button variant="outline">
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Message
                    </Button>
                  </>
                ) : (
                  <>
                    <CopyProfileLink 
                      profileId={userId || profile.id}
                      username={profile.name}
                    />
                    <Button variant="outline">
                      <Eye className="w-4 h-4 mr-2" />
                      Public View
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* About Section */}
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <EditSection section="about">
                {editingSection === "about" ? (
                  <Textarea
                    value={formData.about}
                    onChange={(e) => setFormData(prev => ({ ...prev, about: e.target.value }))}
                    rows={6}
                    placeholder="Tell your professional story..."
                  />
                ) : (
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {profile.about}
                  </p>
                )}
              </EditSection>
            </CardContent>
          </Card>

          {/* Experience Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center">
                <Briefcase className="w-5 h-5 mr-2" />
                Experience
              </CardTitle>
              {isOwner && (
                <Button size="sm" onClick={addExperience}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Experience
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {formData.experience.map((exp, index) => (
                <div key={exp.id}>
                  <EditSection section={`experience-${exp.id}`}>
                    {editingSection === `experience-${exp.id}` ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor={`title-${exp.id}`}>Job Title</Label>
                            <Input
                              id={`title-${exp.id}`}
                              value={exp.title}
                              onChange={(e) => updateExperience(exp.id, { title: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label htmlFor={`company-${exp.id}`}>Company</Label>
                            <Input
                              id={`company-${exp.id}`}
                              value={exp.company}
                              onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label htmlFor={`location-${exp.id}`}>Location</Label>
                            <Input
                              id={`location-${exp.id}`}
                              value={exp.location}
                              onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label htmlFor={`start-${exp.id}`}>Start Date</Label>
                            <Input
                              id={`start-${exp.id}`}
                              value={exp.startDate}
                              onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                              placeholder="MMM YYYY"
                            />
                          </div>
                          <div>
                            <Label htmlFor={`end-${exp.id}`}>End Date</Label>
                            <Input
                              id={`end-${exp.id}`}
                              value={exp.endDate}
                              onChange={(e) => updateExperience(exp.id, { endDate: e.target.value })}
                              placeholder="MMM YYYY or Present"
                            />
                          </div>
                        </div>
                        <div>
                          <Label htmlFor={`description-${exp.id}`}>Description</Label>
                          <Textarea
                            id={`description-${exp.id}`}
                            value={exp.description}
                            onChange={(e) => updateExperience(exp.id, { description: e.target.value })}
                            rows={3}
                          />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => removeExperience(exp.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <X className="w-4 h-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-6 h-6 text-gray-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{exp.title}</h3>
                          <p className="text-gray-700">{exp.company}</p>
                          <p className="text-sm text-gray-500">
                            {exp.startDate} - {exp.endDate} • {exp.location}
                          </p>
                          <p className="text-gray-700 mt-2 leading-relaxed">{exp.description}</p>
                          {exp.skills && exp.skills.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-3">
                              {exp.skills.map((skill, skillIndex) => (
                                <Badge key={skillIndex} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </EditSection>
                  {index < formData.experience.length - 1 && <Separator className="mt-6" />}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Education Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <GraduationCap className="w-5 h-5 mr-2" />
                Education
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.education.map((edu, index) => (
                <div key={edu.id}>
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <GraduationCap className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{edu.school}</h3>
                      <p className="text-gray-700">{edu.degree} in {edu.field}</p>
                      <p className="text-sm text-gray-500">{edu.startDate} - {edu.endDate}</p>
                      <p className="text-gray-700 mt-2">{edu.description}</p>
                    </div>
                  </div>
                  {index < profile.education.length - 1 && <Separator className="mt-4" />}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Profile Strength */}
          {isOwner && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Profile Strength</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Completion</span>
                    <span className="text-sm text-gray-600">{profileCompleteness}%</span>
                  </div>
                  <Progress value={profileCompleteness} className="h-2" />
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center text-green-600">
                      <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                      Profile photo added
                    </div>
                    <div className="flex items-center text-green-600">
                      <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                      Contact info added
                    </div>
                    <div className="flex items-center text-yellow-600">
                      <div className="w-2 h-2 bg-yellow-600 rounded-full mr-2"></div>
                      Add 2+ skills
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Profile Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Profile Analytics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Profile views</span>
                <span className="font-semibold text-pink-600">{profile.stats.profileViews}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Search appearances</span>
                <span className="font-semibold text-blue-600">{profile.stats.searchAppearances}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Post views</span>
                <span className="font-semibold text-green-600">{profile.stats.postViews}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Connections</span>
                <span className="font-semibold text-purple-600">{profile.stats.connections}</span>
              </div>
            </CardContent>
          </Card>

          {/* Skills Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Star className="w-5 h-5 mr-2" />
                Skills
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.skills.slice(0, 6).map((skill, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-gray-900">{skill.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {skill.endorsements} endorsements
                    </Badge>
                  </div>
                  <Progress 
                    value={skill.level === 'expert' ? 100 : skill.level === 'advanced' ? 75 : 50} 
                    className="h-1"
                  />
                </div>
              ))}
              {isOwner && (
                <Button variant="outline" size="sm" className="w-full mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Skill
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Certifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Award className="w-5 h-5 mr-2" />
                Certifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.certifications.map((cert) => (
                <div key={cert.id} className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Award className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 text-sm">{cert.name}</h4>
                    <p className="text-sm text-gray-600">{cert.issuer}</p>
                    <p className="text-xs text-gray-500">Issued {cert.date}</p>
                    <Button variant="ghost" size="sm" className="p-0 h-auto text-blue-600 hover:text-blue-700">
                      <ExternalLink className="w-3 h-3 mr-1" />
                      View Credential
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
