'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ChevronLeft,
  Pencil,
  Globe,
  Linkedin,
  MapPin,
  Calendar,
  Users,
  Building2,
  X,
} from 'lucide-react'
import CompanyPageForm from '../../components/company/CompanyPageForm'
import DeleteCompanyDialog from '../../components/company/DeleteCompanyDialog'
import { getCompanyPageById, updateCompanyPage, deleteCompanyPage } from '@/lib/companyActions'
import { toast } from 'sonner'

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-48 w-full rounded-xl" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  )
}

function InfoRow({ icon: Icon, label, value, href }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-primary hover:underline break-all"
          >
            {value}
          </a>
        ) : (
          <p className="text-sm font-medium break-words">{value}</p>
        )}
      </div>
    </div>
  )
}

export default function CompanyDetailPage({ params }) {
  const { id } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const isEditMode = searchParams.get('edit') === 'true'

  const [company, setCompany] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const load = async () => {
      setIsLoading(true)
      try {
        const data = await getCompanyPageById(id)
        setCompany(data)
      } catch (err) {
        toast.error('Failed to load company: ' + err.message)
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [id])

  const handleUpdate = async (formData) => {
    setIsSaving(true)
    try {
      const updated = await updateCompanyPage(id, formData)
      setCompany(updated)
      toast.success('Company page updated successfully!')
      router.push(`/admin/companypages/${id}`)
    } catch (err) {
      toast.error('Failed to update: ' + err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async (companyId) => {
    try {
      await deleteCompanyPage(companyId)
      toast.success('Company page deleted')
      router.push('/admin/companypages')
    } catch (err) {
      toast.error('Failed to delete: ' + err.message)
    }
  }

  const initials = company?.name
    ? company.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()
    : 'CO'

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4">
        {/* Back button - Updated to include /admin */}
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4 gap-1.5 text-muted-foreground">
          <Link href="/admin/companypages">
            <ChevronLeft className="h-4 w-4" />
            Back to Company Pages
          </Link>
        </Button>

        {isLoading ? (
          <DetailSkeleton />
        ) : !company ? (
          <div className="flex flex-col items-center py-20 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h2 className="text-lg font-semibold">Company not found</h2>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              This company page may have been deleted or the ID is invalid.
            </p>
            <Button asChild size="sm">
              <Link href="/admin/companypages">View all companies</Link>
            </Button>
          </div>
        ) : isEditMode ? (
          /* ── EDIT MODE ── */
          <>
            <div className="flex items-center gap-2 mb-2">
              <Pencil className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold tracking-tight">Edit Company Page</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              Updating: <span className="font-medium text-foreground">{company.name}</span>
            </p>
            <Separator className="mb-6" />
            <CompanyPageForm
              initialData={company}
              onSubmit={handleUpdate}
              onCancel={() => router.push(`/admin/companypages/${id}`)}
              isLoading={isSaving}
            />
          </>
        ) : (
          /* ── VIEW MODE ── */
          <>
            {/* Cover */}
            <div className="relative rounded-xl overflow-hidden h-48 bg-muted mb-6">
              {company.cover_url ? (
                <img
                  src={company.cover_url}
                  alt={`${company.name} cover`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center">
                  <Building2 className="h-16 w-16 text-primary/20" />
                </div>
              )}

              {/* Logo */}
              <div className="absolute bottom-4 left-4">
                <Avatar className="h-16 w-16 border-4 border-background shadow-md">
                  <AvatarImage src={company.logo_url} alt={company.name} />
                  <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
              </div>

              {/* Action Buttons */}
              <div className="absolute top-3 right-3 flex gap-2">
                <Button
                  asChild
                  size="sm"
                  variant="secondary"
                  className="gap-1.5 shadow-sm backdrop-blur"
                >
                  <Link href={`/admin/companypages/${id}?edit=true`}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                </Button>
                <DeleteCompanyDialog company={company} onDelete={handleDelete} />
              </div>
            </div>

            {/* Header Info */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold tracking-tight">{company.name}</h1>
                  {company.page_category && (
                    <Badge variant="secondary">{company.page_category}</Badge>
                  )}
                </div>
                {company.tagline && (
                  <p className="text-muted-foreground mt-1">{company.tagline}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  {company.industry && <Badge variant="outline">{company.industry}</Badge>}
                  {company.type && <Badge variant="outline">{company.type}</Badge>}
                  {company.size && (
                    <Badge variant="outline" className="text-xs">
                      {company.size}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Details */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">Company Details</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InfoRow icon={MapPin} label="Headquarters" value={company.headquarters} />
                  <InfoRow icon={MapPin} label="Location" value={company.location} />
                  <InfoRow icon={Calendar} label="Founded" value={company.founded_year?.toString()} />
                  <InfoRow
                    icon={Users}
                    label="Community Members"
                    value={company.community_members?.toLocaleString()}
                  />
                  <InfoRow
                    icon={Globe}
                    label="Website"
                    value={company.website}
                    href={company.website}
                  />
                  <InfoRow
                    icon={Linkedin}
                    label="LinkedIn"
                    value={company.linkedin_address ? 'View Profile' : null}
                    href={company.linkedin_address}
                  />
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Quick Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Followers</span>
                    <span className="font-semibold">—</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Members</span>
                    <span className="font-semibold">
                      {company.community_members?.toLocaleString() || '—'}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Founded</span>
                    <span className="font-semibold">{company.founded_year || '—'}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Created</span>
                    <span className="font-semibold">
                      {new Date(company.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  )
}