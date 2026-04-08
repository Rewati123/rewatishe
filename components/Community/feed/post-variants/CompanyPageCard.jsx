"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Building2, Users } from "lucide-react"
import { useRouter } from "next/navigation"

export default function CompanyPageCard({ post, children }) {
  const router = useRouter()
  const company = post.company || post.page || post.organization || {}
  const goCompany = () => {
    if (company?.slug) router.push(`/company/${company.slug}`)
    else if (company?.id) router.push(`/company/${company.id}`)
  }

  return (
    <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 mb-4">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="cursor-pointer" onClick={goCompany}>
            <Avatar className="w-12 h-12 ring-2 ring-gray-100">
              <AvatarImage src={company.logo_url || "/placeholder.svg"} />
              <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                {(company.name || 'C').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900 text-sm cursor-pointer hover:underline" onClick={goCompany}>
                {company.name || 'Company'}
              </h3>
              {company.verified && (
                <Badge variant="secondary" className="text-xs">✓ Verified</Badge>
              )}
              <Badge className="bg-blue-100 text-blue-800 text-xs">Company</Badge>
            </div>
            {company.tagline && (
              <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{company.tagline}</p>
            )}
            <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
              {typeof company.followers === 'number' && (
                <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {company.followers} followers</span>
              )}
            </div>
            {company.description && (
              <p className="text-sm text-gray-700 mt-3 line-clamp-3">{company.description}</p>
            )}
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={goCompany}>
                <Building2 className="w-4 h-4 mr-1" /> View Page
              </Button>
              <Button size="sm" variant="outline">Follow</Button>
            </div>
          </div>
        </div>
        {children?.actions}
      </CardContent>
    </Card>
  )
}
