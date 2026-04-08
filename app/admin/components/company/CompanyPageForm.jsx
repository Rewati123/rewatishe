'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Building2, Globe, Linkedin, MapPin, Calendar, Users, Loader2, ImageIcon } from 'lucide-react'
import { toast } from 'sonner'

const INDUSTRY_OPTIONS = [
  'E-Learning',
  'Technology',
  'Finance',
  'Healthcare',
  'Education',
  'Retail',
  'Manufacturing',
  'Media & Entertainment',
  'Real Estate',
  'Consulting',
  'Other',
]

const SIZE_OPTIONS = [
  '1-10 employees',
  '11-50 employees',
  '51-200 employees',
  '201-500 employees',
  '501-1000 employees',
  '1001-5000 employees',
  '5001+ employees',
]

const TYPE_OPTIONS = [
  'Public Company',
  'Private Company',
  'Non-Profit',
  'Government',
  'Community College',
  'University',
  'Partnership',
  'Sole Proprietorship',
]

const CATEGORY_OPTIONS = ['Company', 'School', 'Non-Profit', 'Government Agency']

const defaultForm = {
  name: '',
  linkedin_address: '',
  website: '',
  industry: '',
  size: '',
  type: '',
  logo_url: '',
  cover_url: '',
  tagline: '',
  page_category: '',
  headquarters: '',
  founded_year: '',
  community_members: '',
  location: '',
}

export default function CompanyPageForm({ initialData = null, onSubmit, onCancel, isLoading = false }) {
  const isEdit = Boolean(initialData)
  const [form, setForm] = useState(initialData ? { ...defaultForm, ...initialData } : defaultForm)
  const [errors, setErrors] = useState({})

  const set = (field) => (e) => {
    const value = e && e.target ? e.target.value : e
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const validate = () => {
    const newErrors = {}
    if (!form.name?.trim()) newErrors.name = 'Company name is required'
    if (!form.industry) newErrors.industry = 'Industry is required'
    if (!form.size) newErrors.size = 'Company size is required'
    if (!form.type) newErrors.type = 'Company type is required'
    if (!form.page_category) newErrors.page_category = 'Page category is required'
    if (form.website && !/^https?:\/\/.+/.test(form.website)) {
      newErrors.website = 'Must be a valid URL starting with http:// or https://'
    }
    if (form.linkedin_address && !/^https?:\/\/(www\.)?linkedin\.com\/.+/.test(form.linkedin_address)) {
      newErrors.linkedin_address = 'Must be a valid LinkedIn URL'
    }
    if (form.founded_year && (isNaN(form.founded_year) || form.founded_year < 1800 || form.founded_year > new Date().getFullYear())) {
      newErrors.founded_year = `Year must be between 1800 and ${new Date().getFullYear()}`
    }
    if (form.community_members && (isNaN(form.community_members) || form.community_members < 0)) {
      newErrors.community_members = 'Must be a positive number'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) {
      toast.error('Please fix the errors before submitting')
      return
    }
    const payload = {
      ...form,
      founded_year: form.founded_year ? parseInt(form.founded_year) : null,
      community_members: form.community_members ? parseInt(form.community_members) : null,
    }
    onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-primary" />
            Basic Information
          </CardTitle>
          <CardDescription>Core details about the company page</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2 space-y-1.5">
            <Label htmlFor="name">
              Company Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="name"
              placeholder="e.g. The Media Makers"
              value={form.name}
              onChange={set('name')}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              placeholder="A short catchy tagline"
              value={form.tagline || ''}
              onChange={set('tagline')}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="page_category">
              Page Category <span className="text-destructive">*</span>
            </Label>
            <Select value={form.page_category} onValueChange={set('page_category')}>
              <SelectTrigger id="page_category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_OPTIONS.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.page_category && <p className="text-xs text-destructive">{errors.page_category}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="industry">
              Industry <span className="text-destructive">*</span>
            </Label>
            <Select value={form.industry} onValueChange={set('industry')}>
              <SelectTrigger id="industry">
                <SelectValue placeholder="Select industry" />
              </SelectTrigger>
              <SelectContent>
                {INDUSTRY_OPTIONS.map((i) => (
                  <SelectItem key={i} value={i}>{i}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.industry && <p className="text-xs text-destructive">{errors.industry}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="size">
              Company Size <span className="text-destructive">*</span>
            </Label>
            <Select value={form.size} onValueChange={set('size')}>
              <SelectTrigger id="size">
                <SelectValue placeholder="Select size" />
              </SelectTrigger>
              <SelectContent>
                {SIZE_OPTIONS.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.size && <p className="text-xs text-destructive">{errors.size}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="type">
              Company Type <span className="text-destructive">*</span>
            </Label>
            <Select value={form.type} onValueChange={set('type')}>
              <SelectTrigger id="type">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {TYPE_OPTIONS.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && <p className="text-xs text-destructive">{errors.type}</p>}
          </div>
        </CardContent>
      </Card>

      {/* Location & Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="h-4 w-4 text-primary" />
            Location & Stats
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="headquarters">Headquarters</Label>
            <Input
              id="headquarters"
              placeholder="e.g. Noida"
              value={form.headquarters || ''}
              onChange={set('headquarters')}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              placeholder="e.g. India"
              value={form.location || ''}
              onChange={set('location')}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="founded_year" className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> Founded Year
            </Label>
            <Input
              id="founded_year"
              type="number"
              placeholder="e.g. 2003"
              value={form.founded_year || ''}
              onChange={set('founded_year')}
              min={1800}
              max={new Date().getFullYear()}
            />
            {errors.founded_year && <p className="text-xs text-destructive">{errors.founded_year}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="community_members" className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> Community Members
            </Label>
            <Input
              id="community_members"
              type="number"
              placeholder="e.g. 50"
              value={form.community_members || ''}
              onChange={set('community_members')}
              min={0}
            />
            {errors.community_members && <p className="text-xs text-destructive">{errors.community_members}</p>}
          </div>
        </CardContent>
      </Card>

      {/* Links */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="h-4 w-4 text-primary" />
            Links & Social
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="website" className="flex items-center gap-1">
              <Globe className="h-3.5 w-3.5" /> Website
            </Label>
            <Input
              id="website"
              placeholder="https://example.com"
              value={form.website || ''}
              onChange={set('website')}
            />
            {errors.website && <p className="text-xs text-destructive">{errors.website}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="linkedin_address" className="flex items-center gap-1">
              <Linkedin className="h-3.5 w-3.5" /> LinkedIn URL
            </Label>
            <Input
              id="linkedin_address"
              placeholder="https://linkedin.com/company/..."
              value={form.linkedin_address || ''}
              onChange={set('linkedin_address')}
            />
            {errors.linkedin_address && <p className="text-xs text-destructive">{errors.linkedin_address}</p>}
          </div>
        </CardContent>
      </Card>

      {/* Media */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ImageIcon className="h-4 w-4 text-primary" />
            Media
          </CardTitle>
          <CardDescription>Paste public image URLs for the logo and cover</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="logo_url">Logo URL</Label>
            <Input
              id="logo_url"
              placeholder="https://..."
              value={form.logo_url || ''}
              onChange={set('logo_url')}
            />
            {form.logo_url && (
              <img
                src={form.logo_url}
                alt="logo preview"
                className="mt-2 h-14 w-14 rounded-md object-cover border"
                onError={(e) => { e.target.style.display = 'none' }}
              />
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cover_url">Cover Image URL</Label>
            <Input
              id="cover_url"
              placeholder="https://..."
              value={form.cover_url || ''}
              onChange={set('cover_url')}
            />
            {form.cover_url && (
              <img
                src={form.cover_url}
                alt="cover preview"
                className="mt-2 h-14 w-full rounded-md object-cover border"
                onError={(e) => { e.target.style.display = 'none' }}
              />
            )}
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isEdit ? 'Update Company Page' : 'Create Company Page'}
        </Button>
      </div>
    </form>
  )
}