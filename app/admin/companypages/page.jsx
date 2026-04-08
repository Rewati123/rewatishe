'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Plus, Search, Building2, RefreshCw, X } from 'lucide-react'
import CompanyCard from '../components/company/CompanyCard'
import { getCompanyPages, deleteCompanyPage, searchCompanyPages } from '@/lib/companyActions'
import { toast } from 'sonner'
import { useDebounce } from 'use-debounce'

const INDUSTRY_FILTER_OPTIONS = [
  'All',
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

function CardSkeleton() {
  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <Skeleton className="h-24 w-full" />
      <div className="p-4 pt-7 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
        <div className="flex gap-2 mt-4">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 w-20" />
        </div>
      </div>
    </div>
  )
}

export default function CompanyPagesPage() {
  const [companies, setCompanies] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [industryFilter, setIndustryFilter] = useState('All')
  const [debouncedSearch] = useDebounce(searchQuery, 400)

  const fetchCompanies = useCallback(async () => {
    setIsLoading(true)
    try {
      let data
      if (debouncedSearch.trim()) {
        data = await searchCompanyPages(debouncedSearch.trim())
      } else {
        data = await getCompanyPages()
      }
      setCompanies(data || [])
    } catch (err) {
      toast.error('Failed to load company pages: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }, [debouncedSearch])

  useEffect(() => {
    fetchCompanies()
  }, [fetchCompanies])

  const handleDelete = async (id) => {
    try {
      await deleteCompanyPage(id)
      setCompanies((prev) => prev.filter((c) => c.id !== id))
      toast.success('Company page deleted successfully')
    } catch (err) {
      toast.error('Failed to delete: ' + err.message)
    }
  }

  const clearSearch = () => setSearchQuery('')

  const filteredCompanies =
    industryFilter === 'All'
      ? companies
      : companies.filter((c) => c.industry === industryFilter)

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary" />
              Company Pages
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage all company pages in your platform
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchCompanies}
              disabled={isLoading}
              className="gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button asChild size="sm" className="gap-1.5">
              <Link href="/companypages/new">
                <Plus className="h-4 w-4" />
                New Company
              </Link>
            </Button>
          </div>
        </div>

        <Separator className="my-6" />

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search by name, industry, location…"
              className="pl-9 pr-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Select value={industryFilter} onValueChange={setIndustryFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by industry" />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRY_FILTER_OPTIONS.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge variant="secondary" className="shrink-0">
            {filteredCompanies.length} result{filteredCompanies.length !== 1 ? 's' : ''}
          </Badge>
        </div>

        {/* Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
            : filteredCompanies.length > 0
            ? filteredCompanies.map((company) => (
                <CompanyCard key={company.id} company={company} onDelete={handleDelete} />
              ))
            : (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
                <Building2 className="h-12 w-12 text-muted-foreground/40 mb-4" />
                <h3 className="font-semibold text-lg">No company pages found</h3>
                <p className="text-muted-foreground text-sm mt-1 mb-4">
                  {searchQuery
                    ? `No results for "${searchQuery}". Try a different search.`
                    : 'Get started by creating your first company page.'}
                </p>
                {!searchQuery && (
                  <Button asChild size="sm">
                    <Link href="/companypages/new">
                      <Plus className="h-4 w-4 mr-1.5" />
                      Create Company Page
                    </Link>
                  </Button>
                )}
              </div>
            )}
        </div>
      </div>
    </div>
  )
}