"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import SectionHeader from "@/components/layout/SectionHeader"

const CommunityLayout = ({ children }) => {
  const pathname = usePathname();

  // Check if this is a sub-page of community (e.g., /community/posts)
  const pathSegments = pathname.split('/').filter(Boolean);
  const isSubPage = pathSegments.length > 1;

  return (
    <>
      {!isSubPage && (
        <Suspense fallback={<div className="h-16 bg-background border-b" />}>
          <SectionHeader />
        </Suspense>
      )}
      {children}
    </>
  )
}

export default CommunityLayout
