"use client"

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Store } from 'lucide-react'

export default function VendorSetupPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to create-shop page immediately
    router.replace('/create-shop')
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <Store className="w-12 h-12 text-brand mx-auto mb-4" />
        <Loader2 className="w-6 h-6 animate-spin text-brand mx-auto mb-2" />
        <p className="text-muted-foreground">Redirecting to shop creation...</p>
      </div>
    </div>
  )
}
