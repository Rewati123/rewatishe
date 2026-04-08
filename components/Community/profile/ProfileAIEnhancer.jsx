"use client"

import { useState, useMemo } from "react"
import { Wand2, Loader2, CheckCircle2, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import useProfileStore from "@/stores/profilesStore"
import { profileService } from "@/lib/services/shared/profile-service"

export default function ProfileAIEnhancer({ userId }) {
  const { profile, skills, fetchProfileData, addSkill, isLoading } = useProfileStore()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [enhancements, setEnhancements] = useState(null)

  const existingSkillNames = useMemo(() => new Set((skills || []).map(s => (s.skill_name || "").toLowerCase())), [skills])

  const handleGenerate = async () => {
    if (!userId) {
      setError('Profile not loaded yet')
      return
    }
    setLoading(true)
    setError("")
    try {
      const res = await fetch('/api/ai/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'profile', userId })
      })
      const data = await res.json()
      if (data?.success && data.suggestions) {
        setEnhancements(data.suggestions)
      } else {
        setEnhancements(null)
        setError(data?.error || 'No suggestions available right now')
      }
    } catch (e) {
      setError('Failed to generate suggestions')
    } finally {
      setLoading(false)
    }
  }

  const applyHeadline = async () => {
    if (!enhancements?.headline) return
    setSaving(true)
    setError("")
    try {
      const res = await profileService.updateProfileFast(userId, { headline: enhancements.headline })
      if (res?.success === false) throw new Error(res.error || 'Update failed')
      await fetchProfileData(userId)
    } catch (e) {
      setError(e.message || 'Failed to update headline')
    } finally {
      setSaving(false)
    }
  }

  const applyBio = async () => {
    if (!enhancements?.bio) return
    setSaving(true)
    setError("")
    try {
      const res = await profileService.updateProfileFast(userId, { bio: enhancements.bio })
      if (res?.success === false) throw new Error(res.error || 'Update failed')
      await fetchProfileData(userId)
    } catch (e) {
      setError(e.message || 'Failed to update bio')
    } finally {
      setSaving(false)
    }
  }

  const applyAll = async () => {
    const updates = {}
    if (enhancements?.headline) updates.headline = enhancements.headline
    if (enhancements?.bio) updates.bio = enhancements.bio
    if (Object.keys(updates).length === 0) return
    setSaving(true)
    setError("")
    try {
      const res = await profileService.updateProfileFast(userId, updates)
      if (res?.success === false) throw new Error(res.error || 'Update failed')
      await fetchProfileData(userId)
    } catch (e) {
      setError(e.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const addSkillOne = async (name) => {
    if (!name || existingSkillNames.has(name.toLowerCase())) return
    setSaving(true)
    setError("")
    try {
      const resp = await addSkill(userId, {
        skill_name: name,
        proficiency_level: 'intermediate',
        years_of_experience: 1,
      })
      if (!resp?.success) throw new Error(resp?.error || 'Failed to add skill')
      await fetchProfileData(userId)
    } catch (e) {
      setError(e.message || 'Failed to add skill')
    } finally {
      setSaving(false)
    }
  }

  const addAllSkills = async () => {
    if (!enhancements?.skills?.length) return
    setSaving(true)
    setError("")
    try {
      for (const name of enhancements.skills) {
        if (!existingSkillNames.has(String(name).toLowerCase())) {
          const resp = await addSkill(userId, {
            skill_name: String(name),
            proficiency_level: 'intermediate',
            years_of_experience: 1,
          })
          if (!resp?.success) throw new Error(resp?.error || `Failed to add ${name}`)
        }
      }
      await fetchProfileData(userId)
    } catch (e) {
      setError(e.message || 'Failed to add some skills')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-purple-600" /> AI Profile Enhancer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Button size="sm" onClick={handleGenerate} disabled={loading || !userId}>
            {loading ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Generating</>) : (<>Generate Suggestions</>)}
          </Button>
          <Button size="sm" variant="outline" onClick={applyAll} disabled={saving || !enhancements}>
            {saving ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Applying</>) : (<>Apply All</>)}
          </Button>
        </div>

        {error && (
          <div className="text-sm text-red-600">{error}</div>
        )}

        {enhancements && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-gray-600">Suggested Headline</label>
              <div className="flex gap-2 mt-1">
                <Input value={enhancements.headline || ''} readOnly className="text-sm" />
                <Button size="sm" variant="secondary" onClick={applyHeadline} disabled={saving || !enhancements.headline}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle2 className="w-4 h-4"/>}
                </Button>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-600">Suggested Bio</label>
              <div className="flex gap-2 mt-1 items-start">
                <Textarea value={enhancements.bio || ''} readOnly className="text-sm" rows={3} />
                <Button size="sm" variant="secondary" onClick={applyBio} disabled={saving || !enhancements.bio}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle2 className="w-4 h-4"/>}
                </Button>
              </div>
            </div>

            {Array.isArray(enhancements.skills) && enhancements.skills.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-gray-600">Suggested Skills</label>
                  <Button size="sm" variant="outline" onClick={addAllSkills} disabled={saving}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <><Plus className="w-4 h-4 mr-1"/>Add All</>}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {enhancements.skills.map((s, idx) => (
                    <Badge key={idx} variant={existingSkillNames.has(String(s).toLowerCase()) ? 'secondary' : 'outline'} className="text-xs">
                      <span className="mr-2">{String(s)}</span>
                      {!existingSkillNames.has(String(s).toLowerCase()) && (
                        <button type="button" className="text-blue-600" onClick={() => addSkillOne(String(s))}>Add</button>
                      )}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
