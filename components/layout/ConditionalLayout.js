'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, createContext, useContext, useState, useEffect } from 'react'
import Header from '@/components/header'
import CategoryHeader from './headers/CategoryHeader'
import ProfileHeader from './headers/ProfileHeader'
import GoBackHeader from './headers/GoBackHeader'
import MyNetworkHeader from './headers/MyNetworkHeader'
import SavedHeader from './headers/SavedHeader'
import NotificationsHeader from './headers/NotificationsHeader'
import SettingsHeader from './headers/SettingsHeader'
import JobsHeader from './headers/JobsHeader'
import useAuthStore from '@/stores/authStore'

// Category context
const CategoryContext = createContext(null)

export const useCategoryContext = () => {
  const context = useContext(CategoryContext)
  if (!context) {
    throw new Error('useCategoryContext must be used within CategoryProvider')
  }
  return context
}

const CategoryProvider = ({ children, categorySlug = null, categoryName = null }) => {
  const [filters, setFilters] = useState({
    priceRange: [0, 10000],
    rating: [],
    itemType: [],
    tags: [],
    categories: [],
    variants: {},
    featured: null,
    sortBy: 'featured'
  })
  const [viewMode, setViewMode] = useState('grid')
  const [searchQuery, setSearchQuery] = useState('')
  const [availableTags, setAvailableTags] = useState([])
  const [availableCategories, setAvailableCategories] = useState([])
  const [variantOptions, setVariantOptions] = useState({})
  const [itemCount, setItemCount] = useState(0)

  // Fetch category-specific filters
  useEffect(() => {
    let mounted = true
      ; (async () => {
        try {
          const { supabase } = await import('@/lib/supabase')

          // Resolve current category by slug (seo_name) or name fallback
          let currentCategory = null
          if (categorySlug) {
            const { data: bySeo } = await supabase
              .from('categories')
              .select('category_id, category')
              .eq('seo_name', categorySlug)
              .limit(1)
            currentCategory = bySeo?.[0] || null
          }
          if (!currentCategory && categoryName) {
            const { data: byName } = await supabase
              .from('categories')
              .select('category_id, category')
              .eq('category', categoryName)
              .limit(1)
            currentCategory = byName?.[0] || null
          }

          if (!currentCategory) {
            if (mounted) {
              setAvailableTags([])
              setAvailableCategories([])
              setVariantOptions({})
              setItemCount(0)
            }
            return
          }

          // Subcategories under current category
          const { data: subCats } = await supabase
            .from('categories')
            .select('category_id, category')
            .eq('parent_id', currentCategory.category_id)
            .eq('status', 'A')
            .order('category')
            .limit(200)

          const subcategoryOptions = (subCats || []).map(c => ({ id: c.category_id, name: c.category }))
          if (mounted) setAvailableCategories(subcategoryOptions)

          // Collect category ids to include: current + direct children
          const categoryIds = [currentCategory.category_id, ...subcategoryOptions.map(c => c.id)]

          // List listings assigned to these categories
          const { data: assigned } = await supabase
            .from('category_assignments')
            .select('listing_id')
            .in('category_id', categoryIds)
            .limit(5000)

          const listingIds = Array.from(new Set((assigned || []).map(r => r.listing_id)))
          if (mounted) setItemCount(listingIds.length)

          if (listingIds.length === 0) {
            if (mounted) {
              setAvailableTags([])
              setVariantOptions({})
            }
            return
          }

          // Tags for these listings
          const { data: tagRows } = await supabase
            .from('listing_tags')
            .select('tag_name, listing_id')
            .in('listing_id', listingIds)
            .limit(5000)

          const tagCounts = new Map()
          for (const row of tagRows || []) {
            const t = (row.tag_name || '').trim()
            if (!t) continue
            tagCounts.set(t, (tagCounts.get(t) || 0) + 1)
          }
          const topTags = Array.from(tagCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 50)
            .map(([t]) => t)
          if (mounted) setAvailableTags(topTags)

          // Variant options for these listings
          const { data: vars } = await supabase
            .from('listing_variations')
            .select('variation_name, variation_value, listing_id')
            .in('listing_id', listingIds)
            .limit(10000)

          const map = {}
          for (const row of vars || []) {
            const n = row.variation_name?.trim()
            const v = row.variation_value?.trim()
            if (!n || !v) continue
            if (!map[n]) map[n] = new Set()
            map[n].add(v)
          }
          const normalized = Object.fromEntries(
            Object.entries(map).map(([k, set]) => [k, Array.from(set).slice(0, 20)])
          )
          if (mounted) setVariantOptions(normalized)
        } catch (e) {
          console.warn('Category filters fetch failed', e)
        }
      })()
    return () => { mounted = false }
  }, [categorySlug, categoryName])

  return (
    <CategoryContext.Provider value={{
      filters,
      setFilters,
      viewMode,
      setViewMode,
      searchQuery,
      setSearchQuery,
      availableTags,
      setAvailableTags,
      availableCategories,
      variantOptions,
      itemCount,
      setItemCount
    }}>
      {children}
    </CategoryContext.Provider>
  )
}

// Profile Provider for fetching user data from profiles table
const ProfileProvider = ({ profileSlug, children }) => {
  const [profileData, setProfileData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const fetchProfileData = async () => {
      try {
        setLoading(true)
        const { supabase } = await import('@/lib/supabase')

        // Directly fetch from profiles table using username or ID
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('*')
          .or(`username.eq.${profileSlug},id.eq.${profileSlug}`)
          .single()

        if (error) {
          console.warn('Profile fetch error:', error)
          // If not found, create a fallback object
          if (mounted) {
            setProfileData({
              full_name: profileSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
              username: profileSlug
            })
          }
        } else {
          if (mounted) {
            setProfileData(profileData)
          }
        }
      } catch (error) {
        console.warn('Error fetching profile:', error)
        if (mounted) {
          setProfileData({
            full_name: profileSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            username: profileSlug
          })
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    if (profileSlug) {
      fetchProfileData()
    }

    return () => { mounted = false }
  }, [profileSlug])

  return children({ profileData, loading })
}

export const ConditionalLayout = ({ children }) => {
  return (
    <Suspense fallback={<div className="flex-1 w-full flex items-center justify-center min-h-screen"><div>Loading...</div></div>}>
      <ConditionalLayoutContent>{children}</ConditionalLayoutContent>
    </Suspense>
  )
}

const ConditionalLayoutContent = ({ children }) => {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [mounted, setMounted] = useState(false)
  const { profile: currentUser } = useAuthStore()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <main className="flex-1 w-full">{children}</main>
  }

  const exceptionRoutes = [
    '/shepay', '/commerce', '/community',
    '/vendor/setup', '/vendor/dashboard',
    '/vendor/products', '/vendor/services',
    '/vendor/settings', '/chat', '/radio', '/co-work',
    '/meeting'
  ]
  const navigationTabRoutes = [
    '/commerce', '/community', '/curate-shop',
    '/chat', '/radio', '/vendor'
  ]
  const subPageHeaderRoutes = [
    '/commerce', '/community', '/curate-shop',
    '/chat', '/radio'
  ]

  const isNavigationTab = navigationTabRoutes.some(route => pathname.startsWith(route))
  const isAdminPage = pathname.startsWith('/admin')
  const isExceptionRoute = exceptionRoutes.some(route => pathname.startsWith(route))
  const isMainRoute = pathname === '/' || pathname === '/home'

  // Check if this is a sub-page of commerce, community, curate-shop, chat, or radio
  const isSubPageOfMainSection = subPageHeaderRoutes.some(route => {
    const pathSegments = pathname.split('/').filter(Boolean)
    const routeSegments = route.split('/').filter(Boolean)
    // Must have more segments than just the main route (e.g., /commerce/something)
    return pathname.startsWith(route) && pathSegments.length > routeSegments.length
  })

  // Show GoBackHeader for sub-pages of main sections
  if (isSubPageOfMainSection) {
    return (
      <>
        <GoBackHeader />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (isAdminPage || isNavigationTab || isExceptionRoute) {
    return <main className="flex-1 w-full">{children}</main>
  }

  if (pathname.startsWith('/product/') || pathname.startsWith('/service/')) {
    return (
      <>
        <GoBackHeader />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (pathname.startsWith('/category/')) {
    const slug = pathname.split('/').pop() || ''
    const categoryName = slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
    return (
      <CategoryProvider categorySlug={slug} categoryName={categoryName}>
        <CategoryLayoutContent categoryName={categoryName}>{children}</CategoryLayoutContent>
      </CategoryProvider>
    )
  }

  if (pathname.startsWith('/profile/')) {
    const profileSlug = pathname.split('/').pop() || ''

    return (
      <ProfileProvider profileSlug={profileSlug}>
        {({ profileData, loading }) => {
          // Check if this is the user's own profile
          const isOwnProfile = currentUser && (
            currentUser.username === profileSlug ||
            currentUser.id === profileSlug ||
            (profileData && currentUser.id === profileData.id) ||
            (profileData && currentUser.username === profileData.username)
          )

          // ✅ FIXED: Get display name WITHOUT serial number
          let displayName = 'User Profile'

          if (profileData) {
            if (profileData.full_name && profileData.full_name.trim()) {
              // ✅ Remove any serial number from full_name (e.g., "Ritu Singh #1" -> "Ritu Singh")
              displayName = profileData.full_name.trim().replace(/\s*#\d+$/, '')
            } else if (profileData.business_name && profileData.business_name.trim()) {
              displayName = profileData.business_name.trim()
            } else if (profileData.username) {
              // Format username nicely if no full_name available
              displayName = profileData.username
                .replace(/-/g, ' ')
                .replace(/\b\w/g, l => l.toUpperCase())
            }
          } else if (!loading) {
            // Fallback if no profile data found
            displayName = profileSlug
              .replace(/-/g, ' ')
              .replace(/\b\w/g, l => l.toUpperCase())
          }

          return (
            <>
              <ProfileHeader
                profileName={displayName} // ✅ Clean name without serial number
                isOwnProfile={isOwnProfile}
                isLoading={loading}
              />
              <main className="flex-1 w-full">{children}</main>
            </>
          )
        }}
      </ProfileProvider>
    )
  }
  if (pathname.startsWith('/my-network') || pathname.startsWith('/network')) {
    return (
      <>
        <MyNetworkHeader />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (pathname.startsWith('/saved')) {
    return (
      <>
        <SavedHeader />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (pathname.startsWith('/notifications')) {
    return (
      <>
        <NotificationsHeader />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (pathname.startsWith('/settings')) {
    return (
      <>
        <SettingsHeader />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (pathname.startsWith('/jobs')) {
    return (
      <>
        {/* <JobsHeader /> */}
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  if (isMainRoute) {
    return (
      <>
        <Header />
        <main className="flex-1 w-full">{children}</main>
      </>
    )
  }

  return (
    <>
      <GoBackHeader />
      <main className="flex-1 w-full">{children}</main>
    </>
  )
}

const CategoryLayoutContent = ({ categoryName, children }) => {
  const { filters, setFilters, viewMode, setViewMode, searchQuery, setSearchQuery, availableTags, availableCategories, variantOptions, itemCount } = useCategoryContext()

  return (
    <>
      <CategoryHeader
        categoryName={categoryName}
        itemCount={itemCount}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onSearch={setSearchQuery}
        filters={filters}
        onFiltersChange={setFilters}
        availableTags={availableTags}
        availableCategories={availableCategories}
        variantOptions={variantOptions}
        onSortChange={sortBy => setFilters({ ...filters, sortBy })}
      />
      <main className="flex-1 w-full">{children}</main>
    </>
  )
}

export default ConditionalLayout
