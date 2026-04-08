"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Carousel, CarouselItem } from "@/components/ui/carousel"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { connectionService } from "@/lib/services/community/connection-service"
import { generateProfileSlug } from "@/lib/utils/community/slug"
import ShopFollowButton from "@/components/shop/ShopFollowButton"
import { toast } from "sonner"

export default function SuggestionCarousels() {
  const [people, setPeople] = useState([])
  const [shops, setShops] = useState([])
  const [products, setProducts] = useState([])
  const [services, setServices] = useState([])
  const [jobs, setJobs] = useState([])
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState({})
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        // People
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, headline")
          .eq("is_active", true)
          .in("role", ["U", "V"])
          .eq("gender", true)
          .limit(12)

        // Shops (pages)
        const { data: shopsData } = await supabase
          .from("shops")
          .select("id, shop_name, logo_url, verified")
          .eq("is_active", true)
          .limit(12)

        // Products (from listings, exclude services)
        const { data: listings } = await supabase
          .from("listings")
          .select("id, title, price, listing_type, listing_status, listing_images(image_url, is_primary)")
          .eq("is_active", true)
          .eq("listing_status", "active")
          .neq("listing_type", "service")
          .limit(12)

        // Services (from listings, listing_type = 'service')
        const { data: serviceListings } = await supabase
          .from("listings")
          .select("id, title, price, listing_type, listing_status, listing_images(image_url, is_primary)")
          .eq("is_active", true)
          .eq("listing_status", "active")
          .eq("listing_type", "service")
          .limit(12)

        // Jobs
        const { data: jobsData } = await supabase
          .from("jobs")
          .select("id, title, company_name, location, job_type, company_logo, is_remote, is_active, created_at")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(12)

        // Groups (conversations with type 'group')
        const { data: groupsData } = await supabase
          .from("conversations")
          .select("id, title, conversation_type, created_at")
          .eq("conversation_type", "group")
          .order("created_at", { ascending: false })
          .limit(12)

        if (!cancelled) {
          setPeople(profiles || [])
          setShops(shopsData || [])
          setProducts(listings || [])
          setServices(serviceListings || [])
          setJobs(jobsData || [])
          setGroups(groupsData || [])
        }
      } catch (e) {
        // ignore errors; simply hide sections
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const onConnect = async (id) => {
    console.log('🔗 Connect button clicked for user ID:', id)
    
    try {
      setConnecting((s) => ({ ...s, [id]: true }))
      console.log('💫 Sending connection request...')
      
      const result = await connectionService.sendConnectionRequest(id)
      console.log('📊 Connection result:', result)
      
      if (result.success) {
        console.log('✅ Connection request sent successfully')
        toast.success('Connection request sent successfully!')
      } else {
        console.error('❌ Failed to send connection request:', result.error)
        toast.error(result.error || 'Failed to send connection request')
      }
    } catch (error) {
      console.error('💥 Connection error:', error)
      toast.error('An error occurred while sending the connection request')
    }
    finally { 
      setConnecting((s) => ({ ...s, [id]: false }))
      console.log('🏁 Connection attempt finished')
    }
  }

  if (loading) return null

  return (
    <div className="space-y-6">
      {people?.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">People you may know</h3>
            <Button variant="ghost" size="sm" onClick={() => router.push("/community/network")}>See all</Button>
          </div>
          <Carousel className="px-8">
            {people.map((p) => (
              <CarouselItem key={p.id} basis={{ mobile: '1/2', tablet: '1/3', desktop: '1/4' }}>
                <div className="p-3 border rounded-lg bg-white">
                  <div className="flex items-center gap-3">
                    <Avatar onClick={() => router.push(`/profile/${generateProfileSlug(p.full_name, p.id)}`)} className="cursor-pointer">
                      <AvatarImage src={p.avatar_url || "/placeholder.svg"} />
                      <AvatarFallback>{(p.full_name||'U').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{p.full_name}</p>
                      <p className="text-xs text-gray-500 truncate">{p.headline}</p>
                    </div>
                  </div>
                  <Button className="mt-3 w-full" size="sm" onClick={() => onConnect(p.id)} disabled={!!connecting[p.id]}> {connecting[p.id] ? 'Connecting...' : 'Connect'}</Button>
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </Card>
      )}

      {shops?.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Pages you may like</h3>
            <Button variant="ghost" size="sm" onClick={() => router.push("/shops")}>See all</Button>
          </div>
          <Carousel className="px-8">
            {shops.map((s) => (
              <CarouselItem key={s.id} basis={{ mobile: '1/2', tablet: '1/3', desktop: '1/4' }}>
                <div className="p-3 border rounded-lg bg-white">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={s.logo_url || "/placeholder.svg"} />
                      <AvatarFallback>{(s.shop_name||'P').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{s.shop_name}</p>
                      {s.verified && <p className="text-xs text-blue-600">Verified</p>}
                    </div>
                  </div>
                  <div className="mt-3">
                    <ShopFollowButton shop={s} className="w-full" />
                  </div>
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </Card>
      )}

      {products?.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Products for you</h3>
            <Button variant="ghost" size="sm" onClick={() => router.push("/commerce")}>See all</Button>
          </div>
          <Carousel className="px-8">
            {products.map((l) => {
              const img = l.listing_images?.find(i => i.is_primary)?.image_url || l.listing_images?.[0]?.image_url
              return (
                <CarouselItem key={l.id} basis={{ mobile: '1/2', tablet: '1/3', desktop: '1/4' }}>
                  <div className="p-3 border rounded-lg bg-white cursor-pointer" onClick={() => router.push(`/product/${l.id}`)}>
                    {img && <img src={img} alt={l.title} className="w-full h-32 object-cover rounded" />}
                    <p className="mt-2 font-medium text-sm line-clamp-2">{l.title}</p>
                    {l.price != null && (
                      <p className="text-sm text-green-600 font-semibold mt-1">₹{l.price}</p>
                    )}
                  </div>
                </CarouselItem>
              )
            })}
          </Carousel>
        </Card>
      )}

      {services?.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Services you may need</h3>
            <Button variant="ghost" size="sm" onClick={() => router.push("/commerce?type=service")}>See all</Button>
          </div>
          <Carousel className="px-8">
            {services.map((l) => {
              const img = l.listing_images?.find(i => i.is_primary)?.image_url || l.listing_images?.[0]?.image_url
              return (
                <CarouselItem key={l.id} basis={{ mobile: '1/2', tablet: '1/3', desktop: '1/4' }}>
                  <div className="p-3 border rounded-lg bg-white cursor-pointer" onClick={() => router.push(`/product/${l.id}`)}>
                    {img && <img src={img} alt={l.title} className="w-full h-32 object-cover rounded" />}
                    <p className="mt-2 font-medium text-sm line-clamp-2">{l.title}</p>
                    {l.price != null && (
                      <p className="text-sm text-green-600 font-semibold mt-1">₹{l.price}</p>
                    )}
                  </div>
                </CarouselItem>
              )
            })}
          </Carousel>
        </Card>
      )}

      {groups?.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Groups you may like</h3>
            <Button variant="ghost" size="sm" onClick={() => router.push("/community/network")}>See all</Button>
          </div>
          <Carousel className="px-8">
            {groups.map((g) => (
              <CarouselItem key={g.id} basis={{ mobile: '1/2', tablet: '1/3', desktop: '1/4' }}>
                <div className="p-3 border rounded-lg bg-white">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={"/placeholder.svg"} />
                      <AvatarFallback>G</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{g.title || 'Group'}</p>
                      <p className="text-xs text-gray-500 truncate">Community group</p>
                    </div>
                  </div>
                  <Button className="mt-3 w-full" size="sm" onClick={() => router.push('/community/network')}>View</Button>
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </Card>
      )}

      {jobs?.length > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Jobs for you</h3>
            <Button variant="ghost" size="sm" onClick={() => router.push("/community/jobs")}>See all</Button>
          </div>
          <Carousel className="px-8">
            {jobs.map((j) => (
              <CarouselItem key={j.id} basis={{ mobile: '1/1', tablet: '1/2', desktop: '1/3' }}>
                <div className="p-3 border rounded-lg bg-white">
                  <div className="flex items-start gap-3">
                    <Avatar>
                      <AvatarImage src={j.company_logo || "/placeholder.svg"} />
                      <AvatarFallback>{(j.company_name||'C').charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{j.title}</p>
                      <p className="text-xs text-gray-600 truncate">{j.company_name}</p>
                      <p className="text-xs text-gray-500 truncate">{j.location}{j.is_remote ? ' • Remote' : ''}</p>
                    </div>
                  </div>
                  <Button className="mt-3 w-full" size="sm" onClick={() => router.push('/community/jobs')}>View job</Button>
                </div>
              </CarouselItem>
            ))}
          </Carousel>
        </Card>
      )}
    </div>
  )
}
