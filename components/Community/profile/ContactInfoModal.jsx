import { 
  X, 
  Globe, 
  Phone, 
  MapPin, 
  Mail, 
  Cake,
  ExternalLink,
  Plus,
  Save,
  Pencil,
  Check,
  AlertCircle,
  Linkedin,
  Twitter,
  Github,
  Instagram,
  Youtube,
  Link2,
  Sparkles,
  Briefcase // Added for portfolio
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { useToast } from "@/components/ui/use-toast"

export default function ContactInfoModal({ show, onClose, profile = {}, isOwner = false }) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [editingField, setEditingField] = useState(null)
  const [formData, setFormData] = useState({
    phone: '',
    email: '',
    website_url: '',
    location: '',
    date_of_birth: '',
    social_links: {},
    privacy_settings: {},
    portfolio_url: '' // Added portfolio_url
  })
  const { toast } = useToast()

  // Initialize form data from profile
  useEffect(() => {
    if (profile) {
      setFormData({
        phone: profile.phone || profile.phone_number || profile.contact_number || '',
        email: profile.email || profile.contact_email || '',
        website_url: profile.website_url || profile.website || '',
        location: profile.location || profile.address || '',
        date_of_birth: profile.date_of_birth || profile.dob || profile.birthday || '',
        portfolio_url: profile.portfolio_url || '', // Added portfolio_url
        social_links: profile.social_links || {
          linkedin: '',
          twitter: '',
          github: '',
          instagram: '',
          youtube: '',
          facebook: '', // Added facebook
          portfolio: '' // Added portfolio in social_links
        },
        privacy_settings: profile.privacy_settings || {
          show_email: false,
          show_phone: false,
          profile_public: true
        }
      })
    }
  }, [profile])

  if (!show) return null

  const profileLink = formData.website_url
  const phone = formData.phone
  const address = formData.location
  const email = formData.email
  const birthday = formData.date_of_birth
  const portfolioUrl = formData.portfolio_url // Added portfolioUrl
  const socialLinks = formData.social_links
  const privacySettings = formData.privacy_settings

  // Check if contact info should be visible based on privacy settings
  const canViewPhone = isOwner || privacySettings?.show_phone
  const canViewEmail = isOwner || privacySettings?.show_email

  const handleEdit = (field) => {
    setEditingField(field)
    setError(null)
  }

  const handleCancel = () => {
    setEditingField(null)
    setError(null)
    // Reset form data to original profile values
    setFormData({
      phone: profile.phone || profile.phone_number || profile.contact_number || '',
      email: profile.email || profile.contact_email || '',
      website_url: profile.website_url || profile.website || '',
      location: profile.location || profile.address || '',
      date_of_birth: profile.date_of_birth || profile.dob || profile.birthday || '',
      portfolio_url: profile.portfolio_url || '', // Added portfolio_url
      social_links: profile.social_links || {
        linkedin: '',
        twitter: '',
        github: '',
        instagram: '',
        youtube: '',
        facebook: '', // Added facebook
        portfolio: '' // Added portfolio
      },
      privacy_settings: profile.privacy_settings || {
        show_email: false,
        show_phone: false,
        profile_public: true
      }
    })
  }

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleSocialLinkChange = (platform, value) => {
    setFormData(prev => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [platform]: value
      }
    }))
  }

  const handlePrivacyToggle = (setting) => {
    setFormData(prev => ({
      ...prev,
      privacy_settings: {
        ...prev.privacy_settings,
        [setting]: !prev.privacy_settings[setting]
      }
    }))
  }

  const handleSave = async (field) => {
    if (!isOwner) return
    
    try {
      setSaving(true)
      setError(null)

      const updateData = {}
      
      switch(field) {
        case 'phone':
          updateData.phone = formData.phone
          break
        case 'email':
          updateData.email = formData.email
          break
        case 'website_url':
          updateData.website_url = formData.website_url
          break
        case 'location':
          updateData.location = formData.location
          break
        case 'date_of_birth':
          updateData.date_of_birth = formData.date_of_birth
          break
        case 'portfolio_url': // Added case for portfolio_url
          updateData.portfolio_url = formData.portfolio_url
          break
        case 'social_links':
          updateData.social_links = formData.social_links
          // Also update individual columns
          updateData.linkedin_url = formData.social_links?.linkedin || null
          updateData.twitter_url = formData.social_links?.twitter || null
          updateData.github_url = formData.social_links?.github || null
          updateData.instagram_url = formData.social_links?.instagram || null
          updateData.youtube_url = formData.social_links?.youtube || null
          updateData.facebook_url = formData.social_links?.facebook || null
          updateData.portfolio_url = formData.social_links?.portfolio || formData.portfolio_url || null
          break
        case 'privacy_settings':
          updateData.privacy_settings = formData.privacy_settings
          break
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', profile.id)

      if (updateError) throw updateError

      toast({
        title: "Success",
        description: `${field.replace('_', ' ')} updated successfully`,
        duration: 3000
      })

      setEditingField(null)
      
    } catch (error) {
      console.error('Error updating profile:', error)
      setError(error.message)
      toast({
        title: "Error",
        description: "Failed to update. Please try again.",
        variant: "destructive",
        duration: 3000
      })
    } finally {
      setSaving(false)
    }
  }

  const handleAddSocialLink = async () => {
    if (!isOwner) return
    
    try {
      setSaving(true)
      
      const updateData = {
        social_links: formData.social_links,
        // Also update individual columns
        linkedin_url: formData.social_links?.linkedin || null,
        twitter_url: formData.social_links?.twitter || null,
        github_url: formData.social_links?.github || null,
        instagram_url: formData.social_links?.instagram || null,
        youtube_url: formData.social_links?.youtube || null,
        facebook_url: formData.social_links?.facebook || null,
        portfolio_url: formData.social_links?.portfolio || formData.portfolio_url || null
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', profile.id)

      if (updateError) throw updateError

      toast({
        title: "Success",
        description: "Social links updated successfully",
        duration: 3000
      })

      setEditingField(null)
      
    } catch (error) {
      console.error('Error updating social links:', error)
      toast({
        title: "Error",
        description: "Failed to update social links",
        variant: "destructive",
        duration: 3000
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-lg w-full p-6 relative overflow-y-auto max-h-[90vh]">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
          <Phone className="h-5 w-5" />
          Contact info
        </h2>

        {/* Phone Verification Status */}
        {profile.phone_verified && (
          <div className="mt-3 p-4 bg-green-50 rounded-md border border-green-100">
            <div className="flex items-start">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-gray-900">Phone number verified</span>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  Your phone number is verified and secure.
                  <a className="text-blue-600 hover:underline ml-1 inline-flex items-center gap-1" href="#">
                    Learn more
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="mt-3 p-3 bg-red-50 rounded-md border border-red-200 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-red-700">{error}</p>
          </div>
        )}

        <div className="mt-6">
          <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center justify-between">
            <span>Contact details</span>
            {isOwner && editingField !== 'privacy_settings' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleEdit('privacy_settings')}
                className="h-8 text-xs"
              >
                Privacy settings
              </Button>
            )}
          </h3>

          {/* Privacy Settings Editor */}
          {editingField === 'privacy_settings' && isOwner && (
            <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Privacy Settings</h4>
              <div className="space-y-3">
                <label className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Show email to connections</span>
                  <button
                    onClick={() => handlePrivacyToggle('show_email')}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      formData.privacy_settings?.show_email ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.privacy_settings?.show_email ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Show phone number to connections</span>
                  <button
                    onClick={() => handlePrivacyToggle('show_phone')}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      formData.privacy_settings?.show_phone ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.privacy_settings?.show_phone ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>
                <label className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Make profile public</span>
                  <button
                    onClick={() => handlePrivacyToggle('profile_public')}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      formData.privacy_settings?.profile_public ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        formData.privacy_settings?.profile_public ? 'translate-x-5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </label>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button 
                  size="sm" 
                  onClick={() => handleSave('privacy_settings')}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-4 text-sm">
            {/* Profile Link */}
            <div className="flex items-start justify-between group">
              <div className="flex items-center gap-2 text-gray-600">
                <Globe className="h-4 w-4" />
                Profile
              </div>
              <div className="text-right flex items-center gap-2">
                {editingField === 'website_url' && isOwner ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={formData.website_url}
                      onChange={(e) => handleInputChange('website_url', e.target.value)}
                      placeholder="https://example.com"
                      className="h-8 text-sm w-48"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSave('website_url')}
                      disabled={saving}
                      className="h-8"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      className="h-8"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {profileLink ? (
                      <a 
                        href={profileLink.startsWith("http") ? profileLink : `https://${profileLink}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        {profileLink.replace(/^https?:\/\//, '').substring(0, 25)}
                        {profileLink.length > 25 && '...'}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-gray-400">Not added</span>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => handleEdit('website_url')}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      >
                        <Pencil className="h-3 w-3 text-gray-500" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Phone */}
            <div className="flex items-start justify-between group">
              <div className="flex items-center gap-2 text-gray-600">
                <Phone className="h-4 w-4" />
                Phone
              </div>
              <div className="text-right flex items-center gap-2">
                {!canViewPhone && !isOwner ? (
                  <span className="text-gray-400 text-xs">Private</span>
                ) : editingField === 'phone' && isOwner ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={formData.phone}
                      onChange={(e) => handleInputChange('phone', e.target.value)}
                      placeholder="+1 234 567 8900"
                      className="h-8 text-sm w-40"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSave('phone')}
                      disabled={saving}
                      className="h-8"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      className="h-8"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {phone ? (
                      <a href={`tel:${phone}`} className="text-gray-900 hover:text-blue-600 flex items-center gap-1">
                        {phone}
                        <Phone className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-gray-400">Not added</span>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => handleEdit('phone')}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      >
                        <Pencil className="h-3 w-3 text-gray-500" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Email */}
            <div className="flex items-start justify-between group">
              <div className="flex items-center gap-2 text-gray-600">
                <Mail className="h-4 w-4" />
                Email
              </div>
              <div className="text-right flex items-center gap-2">
                {!canViewEmail && !isOwner ? (
                  <span className="text-gray-400 text-xs">Private</span>
                ) : editingField === 'email' && isOwner ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      placeholder="email@example.com"
                      className="h-8 text-sm w-48"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSave('email')}
                      disabled={saving}
                      className="h-8"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      className="h-8"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {email ? (
                      <a href={`mailto:${email}`} className="text-gray-900 hover:text-blue-600 flex items-center gap-1">
                        {email}
                        <Mail className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-gray-400">Not added</span>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => handleEdit('email')}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      >
                        <Pencil className="h-3 w-3 text-gray-500" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Address */}
            <div className="flex items-start justify-between group">
              <div className="flex items-center gap-2 text-gray-600">
                <MapPin className="h-4 w-4" />
                Address
              </div>
              <div className="text-right flex items-center gap-2">
                {editingField === 'location' && isOwner ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={formData.location}
                      onChange={(e) => handleInputChange('location', e.target.value)}
                      placeholder="City, Country"
                      className="h-8 text-sm w-40"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSave('location')}
                      disabled={saving}
                      className="h-8"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      className="h-8"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {address ? (
                      <span className="text-gray-900 flex items-center gap-1">
                        {address}
                        <MapPin className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="text-gray-400">Not added</span>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => handleEdit('location')}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      >
                        <Pencil className="h-3 w-3 text-gray-500" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Birthday */}
            <div className="flex items-start justify-between group">
              <div className="flex items-center gap-2 text-gray-600">
                <Cake className="h-4 w-4" />
                Birthday
              </div>
              <div className="text-right flex items-center gap-2">
                {editingField === 'date_of_birth' && isOwner ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                      className="h-8 text-sm w-40"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSave('date_of_birth')}
                      disabled={saving}
                      className="h-8"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      className="h-8"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {birthday ? (
                      <span className="text-gray-900 flex items-center gap-1">
                        {new Date(birthday).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                        <Cake className="h-3 w-3" />
                      </span>
                    ) : (
                      <span className="text-gray-400">Not added</span>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => handleEdit('date_of_birth')}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      >
                        <Pencil className="h-3 w-3 text-gray-500" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Portfolio URL - NEW SECTION */}
            <div className="flex items-start justify-between group">
              <div className="flex items-center gap-2 text-gray-600">
                <Briefcase className="h-4 w-4" />
                Portfolio
              </div>
              <div className="text-right flex items-center gap-2">
                {editingField === 'portfolio_url' && isOwner ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={formData.portfolio_url}
                      onChange={(e) => handleInputChange('portfolio_url', e.target.value)}
                      placeholder="https://myportfolio.com"
                      className="h-8 text-sm w-48"
                      autoFocus
                    />
                    <Button
                      size="sm"
                      onClick={() => handleSave('portfolio_url')}
                      disabled={saving}
                      className="h-8"
                    >
                      <Save className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCancel}
                      className="h-8"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <>
                    {portfolioUrl ? (
                      <a 
                        href={portfolioUrl.startsWith("http") ? portfolioUrl : `https://${portfolioUrl}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        {portfolioUrl.replace(/^https?:\/\//, '').substring(0, 25)}
                        {portfolioUrl.length > 25 && '...'}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-gray-400">Not added</span>
                    )}
                    {isOwner && (
                      <button
                        onClick={() => handleEdit('portfolio_url')}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      >
                        <Pencil className="h-3 w-3 text-gray-500" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Social Links Section */}
        <div className="mt-8">
          <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center justify-between">
            <span>Social profiles</span>
            {isOwner && editingField !== 'social_links' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleEdit('social_links')}
                className="h-8 text-xs"
              >
                <Plus className="h-3 w-3 mr-1" />
                Add social
              </Button>
            )}
          </h3>

          {editingField === 'social_links' && isOwner ? (
            <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
              <div className="space-y-3">
                <div>
                  <Label className="text-xs">LinkedIn</Label>
                  <Input
                    value={formData.social_links?.linkedin || ''}
                    onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Twitter</Label>
                  <Input
                    value={formData.social_links?.twitter || ''}
                    onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                    placeholder="https://twitter.com/username"
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">GitHub</Label>
                  <Input
                    value={formData.social_links?.github || ''}
                    onChange={(e) => handleSocialLinkChange('github', e.target.value)}
                    placeholder="https://github.com/username"
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Instagram</Label>
                  <Input
                    value={formData.social_links?.instagram || ''}
                    onChange={(e) => handleSocialLinkChange('instagram', e.target.value)}
                    placeholder="https://instagram.com/username"
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">YouTube</Label>
                  <Input
                    value={formData.social_links?.youtube || ''}
                    onChange={(e) => handleSocialLinkChange('youtube', e.target.value)}
                    placeholder="https://youtube.com/@username"
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Facebook</Label>
                  <Input
                    value={formData.social_links?.facebook || ''}
                    onChange={(e) => handleSocialLinkChange('facebook', e.target.value)}
                    placeholder="https://facebook.com/username"
                    className="h-8 text-sm mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Portfolio</Label>
                  <Input
                    value={formData.social_links?.portfolio || formData.portfolio_url || ''}
                    onChange={(e) => {
                      handleSocialLinkChange('portfolio', e.target.value);
                      handleInputChange('portfolio_url', e.target.value);
                    }}
                    placeholder="https://myportfolio.com"
                    className="h-8 text-sm mt-1"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleAddSocialLink}
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Social Links'}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Show regular social links */}
              {Object.entries(socialLinks).map(([platform, url]) => {
                if (!url) return null
                
                const icons = {
                  linkedin: <Linkedin className="h-4 w-4 text-[#0A66C2]" />,
                  twitter: <Twitter className="h-4 w-4 text-[#1DA1F2]" />,
                  github: <Github className="h-4 w-4 text-gray-900" />,
                  instagram: <Instagram className="h-4 w-4 text-[#E4405F]" />,
                  youtube: <Youtube className="h-4 w-4 text-[#FF0000]" />,
                  facebook: <Link2 className="h-4 w-4 text-[#1877F2]" />,
                  portfolio: <Briefcase className="h-4 w-4 text-purple-600" />
                }
                
                return (
                  <div key={platform} className="flex items-center justify-between group">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 flex items-center justify-center">
                        {icons[platform] || <Link2 className="h-4 w-4 text-gray-600" />}
                      </div>
                      <span className="text-sm capitalize text-gray-700">{platform}</span>
                    </div>
                    <a 
                      href={url.startsWith("http") ? url : `https://${url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:text-blue-700 text-xs flex items-center gap-1"
                    >
                      Visit
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )
              })}
              
              {/* Show standalone portfolio if not in social_links */}
              {portfolioUrl && !socialLinks?.portfolio && (
                <div className="flex items-center justify-between group">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 flex items-center justify-center">
                      <Briefcase className="h-4 w-4 text-purple-600" />
                    </div>
                    <span className="text-sm capitalize text-gray-700">Portfolio</span>
                  </div>
                  <a 
                    href={portfolioUrl.startsWith("http") ? portfolioUrl : `https://${portfolioUrl}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:text-blue-700 text-xs flex items-center gap-1"
                  >
                    Visit
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
              
              {Object.keys(socialLinks).filter(k => socialLinks[k]).length === 0 && !portfolioUrl && (
                <p className="text-xs text-gray-400 text-center py-2">
                  No social profiles added
                </p>
              )}
            </div>
          )}
        </div>

        {/* Account Status */}
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-600">Account status</span>
            <div className="flex items-center gap-2">
              {profile.is_verified ? (
                <span className="text-green-600 bg-green-50 px-2 py-1 rounded-full flex items-center gap-1">
                  <Check className="h-3 w-3" />
                  Verified
                </span>
              ) : (
                <span className="text-yellow-600 bg-yellow-50 px-2 py-1 rounded-full">
                  Unverified
                </span>
              )}
              <span className={`px-2 py-1 rounded-full ${
                profile.account_status === 'active' 
                  ? 'bg-green-50 text-green-700' 
                  : profile.account_status === 'pending'
                  ? 'bg-yellow-50 text-yellow-700'
                  : 'bg-red-50 text-red-700'
              }`}>
                {profile.account_status}
              </span>
            </div>
          </div>
        </div>

   
      </div>
    </div>
  )
}