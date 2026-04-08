'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ChevronLeft, Building2 } from 'lucide-react'
import CompanyPageForm from '../../components/company/CompanyPageForm'
import { createCompanyPage } from '@/lib/companyActions'
import { toast } from 'sonner'
// Import useAuth/useSession from your auth provider e.g. supabase or next-auth
// import { useSession } from 'next-auth/react'

export default function NewCompanyPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  // Replace with your actual auth user id
  // const { data: session } = useSession()
  // const userId = session?.user?.id
  const userId = null // placeholder — wire up your auth here

  const handleSubmit = async (formData) => {
    setIsLoading(true)
    try {
      const company = await createCompanyPage(formData, userId)
      toast.success(`"${company.name}" created successfully!`)
      router.push(`/companypages/${company.id}`)
    } catch (err) {
      toast.error('Failed to create company page: ' + err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="p-4">
        {/* Breadcrumb */}
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4 gap-1.5 text-muted-foreground">
          <Link href="/companypages">
            <ChevronLeft className="h-4 w-4" />
            Back to Company Pages
          </Link>
        </Button>

        <div className="flex items-center gap-2 mb-2">
          <Building2 className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-bold tracking-tight">Create Company Page</h1>
        </div>
        <p className="text-sm text-muted-foreground mb-6">
          Fill in the details below to create a new company page on the platform.
        </p>

        <Separator className="mb-6" />

        <CompanyPageForm
          onSubmit={handleSubmit}
          onCancel={() => router.push('/companypages')}
          isLoading={isLoading}
        />
      </div>
    </div>
  )
}
