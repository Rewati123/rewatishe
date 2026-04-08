'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { MapPin, Users, Calendar, Pencil, Eye } from 'lucide-react'
import DeleteCompanyDialog from './DeleteCompanyDialog'

export default function CompanyCard({ company, onDelete }) {
  const initials = company.name
    ? company.name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'CO'

  return (
    <Card className="group overflow-hidden transition-shadow hover:shadow-md">
      {/* Cover */}
      <div className="relative h-24 w-full bg-muted overflow-hidden">
        {company.cover_url ? (
          <img
            src={company.cover_url}
            alt={`${company.name} cover`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/10 to-primary/5" />
        )}
        {/* Logo */}
        <div className="absolute -bottom-5 left-4">
          <Avatar className="h-12 w-12 border-2 border-background shadow-sm">
            <AvatarImage src={company.logo_url} alt={company.name} />
            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      <CardContent className="pt-7 pb-4 px-4">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <h3 className="font-semibold text-sm leading-tight truncate">{company.name}</h3>
            {company.tagline && (
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{company.tagline}</p>
            )}
          </div>
          {company.page_category && (
            <Badge variant="secondary" className="shrink-0 text-xs">
              {company.page_category}
            </Badge>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {company.industry && <span>{company.industry}</span>}
          {company.size && <span>· {company.size}</span>}
        </div>

        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {company.headquarters && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {company.headquarters}
            </span>
          )}
          {company.founded_year && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {company.founded_year}
            </span>
          )}
          {company.community_members > 0 && (
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {company.community_members.toLocaleString()}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline" className="gap-1.5 flex-1 min-w-[80px]">
            <Link href={`/admin/companypages/${company.id}`}>
              <Eye className="h-3.5 w-3.5" />
              View
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5 flex-1 min-w-[80px]">
            <Link href={`/admin/companypages/${company.id}?edit=true`}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Link>
          </Button>
          <DeleteCompanyDialog company={company} onDelete={onDelete} />
        </div>
      </CardContent>
    </Card>
  )
}