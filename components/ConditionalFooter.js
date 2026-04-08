// components/ConditionalFooter.jsx
"use client"

import { usePathname } from "next/navigation"
import Footer from "./Footer"

export default function ConditionalFooter() {
  const pathname = usePathname()

  // Hide footer on all community-related pages
  if (pathname.startsWith("/community")) return null

  return (
    <div className="hidden lg:block">
      <Footer />
    </div>
  )
}
