// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
// @ts-ignore
import { createClient } from "https://deno.land/x/supabase@1.0.0/mod.ts"

declare const Deno: any;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface NotificationData {
  shopId: string
  shopOwnerId: string
  shopName: string
  notificationType: 'new_product' | 'discount' | 'back_to_stock' | 'shop_update'
  productId?: string
  productName?: string
  discountDetails?: {
    discountName: string
    discountValue: number
    discountType: string
    validUntil?: string
  }
  customMessage?: string
}

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Parse request body
    const notificationData: NotificationData = await req.json()
    
    console.log('Processing shop notification:', notificationData)

    // Get all users following this shop
    const { data: followers, error: followersError } = await supabase
      .from('follows')
      .select(`
        follower_id,
        profiles!follower_id (
          id,
          full_name,
          notification_preferences
        )
      `)
      .eq('following_id', notificationData.shopOwnerId)
      .eq('status', 'active')

    if (followersError) {
      throw new Error(`Failed to fetch followers: ${followersError.message}`)
    }

    if (!followers || followers.length === 0) {
      console.log('No followers found for shop:', notificationData.shopId)
      return new Response(
        JSON.stringify({ success: true, message: 'No followers to notify' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200 
        }
      )
    }

    // Filter followers based on notification preferences
    const eligibleFollowers = followers.filter((follower: any) => {
      const prefs = follower.profiles?.notification_preferences || {}
      
      switch (notificationData.notificationType) {
        case 'new_product':
          return prefs.new_products !== false
        case 'discount':
          return prefs.discounts !== false
        case 'back_to_stock':
          return prefs.stock_updates !== false
        case 'shop_update':
          return prefs.shop_updates !== false
        default:
          return true
      }
    })

    console.log(`Found ${eligibleFollowers.length} eligible followers`)

    // Create notification content based on type
    const notificationContent = createNotificationContent(notificationData)

    // Batch create notifications
    const notifications = eligibleFollowers.map((follower: any) => ({
      user_id: follower.follower_id,
      type: getNotificationType(notificationData.notificationType),
      content: {
        ...notificationContent,
        shop_id: notificationData.shopId,
        shop_name: notificationData.shopName,
        shop_owner_id: notificationData.shopOwnerId
      },
      read: false,
      created_at: new Date().toISOString()
    }))

    // Insert notifications in batches to avoid hitting limits
    const batchSize = 100
    let successCount = 0

    for (let i = 0; i < notifications.length; i += batchSize) {
      const batch = notifications.slice(i, i + batchSize)
      
      const { data: inserted, error: insertError } = await supabase
        .from('notifications')
        .insert(batch)
        .select('id')

      if (insertError) {
        console.error(`Failed to insert batch ${i / batchSize + 1}:`, insertError)
        continue
      }

      successCount += inserted?.length || 0
    }

    // Log the notification activity
    await supabase
      .from('notification_logs')
      .insert({
        shop_id: notificationData.shopId,
        notification_type: notificationData.notificationType,
        recipients_count: successCount,
        total_followers: followers.length,
        eligible_followers: eligibleFollowers.length,
        created_at: new Date().toISOString(),
        metadata: {
          product_id: notificationData.productId,
          product_name: notificationData.productName,
          discount_details: notificationData.discountDetails
        }
      })

    console.log(`Successfully sent ${successCount} notifications`)

    return new Response(
      JSON.stringify({
        success: true,
        message: `Sent ${successCount} notifications to shop followers`,
        stats: {
          total_followers: followers.length,
          eligible_followers: eligibleFollowers.length,
          notifications_sent: successCount
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error: any) {
    console.error('Error in shop-notifications function:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})

function createNotificationContent(data: NotificationData) {
  switch (data.notificationType) {
    case 'new_product':
      return {
        title: `New Product from ${data.shopName}`,
        message: `${data.shopName} just added "${data.productName}" to their shop!`,
        action_url: `/product/${data.productId}`,
        action_text: 'View Product',
        icon: '🆕'
      }

    case 'discount':
      const discountText = data.discountDetails?.discountType === 'percentage' 
        ? `${data.discountDetails?.discountValue}% off`
        : `₹${data.discountDetails?.discountValue} off`
        
      return {
        title: `Special Offer from ${data.shopName}`,
        message: `${data.shopName} is offering ${discountText} on ${data.discountDetails?.discountName || 'selected items'}!`,
        action_url: `/shop/${data.shopId}`,
        action_text: 'Shop Now',
        icon: '🏷️',
        urgency: 'high'
      }

    case 'back_to_stock':
      return {
        title: `Back in Stock at ${data.shopName}`,
        message: `"${data.productName}" is back in stock at ${data.shopName}!`,
        action_url: `/product/${data.productId}`,
        action_text: 'Buy Now',
        icon: '📦'
      }

    case 'shop_update':
      return {
        title: `Update from ${data.shopName}`,
        message: data.customMessage || `${data.shopName} has an important update for you!`,
        action_url: `/shop/${data.shopId}`,
        action_text: 'View Shop',
        icon: '📢'
      }

    default:
      return {
        title: `Update from ${data.shopName}`,
        message: data.customMessage || `New update from ${data.shopName}`,
        action_url: `/shop/${data.shopId}`,
        action_text: 'View Shop',
        icon: '🔔'
      }
  }
}

function getNotificationType(shopNotificationType: string): string {
  const mapping = {
    'new_product': 'shop_new_product',
    'discount': 'shop_discount',
    'back_to_stock': 'shop_stock_alert',
    'shop_update': 'shop_announcement'
  }
  
  return (mapping as any)[shopNotificationType] || 'shop_update'
}
