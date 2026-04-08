import { createServerSupabaseClient, getServerUser } from '@/lib/supabase-server'

export async function GET(_request, { params }) {
  try {
    const { orderNumber: rawOrderNumber } = await params
    const orderNumber = decodeURIComponent(rawOrderNumber)
    if (!orderNumber || typeof orderNumber !== 'string') {
      return Response.json({ success: false, error: 'Order number is required' }, { status: 400 })
    }

    const supabase = await createServerSupabaseClient()
    const { user } = await getServerUser()

    const pattern = `%${orderNumber}%`

    // Basic order lookup by order_number; if user is authenticated, ensure it belongs to them
    let query = supabase
      .from('orders')
      .select('id, user_id, order_number, order_status, total_amount, currency, created_at, confirmed_at, shipped_at, delivered_at, customer_notes')
      .ilike('order_number', pattern)
      .limit(1)

    if (user?.id) {
      query = query.eq('user_id', user.id)
    }

    const { data, error } = await (query.maybeSingle ? query.maybeSingle() : query.single())

    if (data) {
      return Response.json({ success: true, order: data })
    }

    // If not found in orders, try sales_analytics as fallback (case-insensitive)
    const { data: sa, error: saError } = await supabase
      .from('sales_analytics')
      .select('order_id, order_number, order_total_amount, currency, ordered_at, delivered_at, sale_status')
      .ilike('order_number', pattern)
      .limit(1)
      .maybeSingle()

    if (sa) {
      const mapped = {
        id: sa.order_id || null,
        user_id: null,
        order_number: sa.order_number,
        order_status: sa.sale_status || 'completed',
        total_amount: sa.order_total_amount,
        currency: sa.currency,
        created_at: sa.ordered_at,
        delivered_at: sa.delivered_at,
        confirmed_at: null,
        shipped_at: null,
        customer_notes: null,
      }
      return Response.json({ success: true, order: mapped })
    }

    const msg = error?.message || saError?.message || 'Order not found'
    return Response.json({ success: false, error: msg }, { status: 404 })

    // Optionally include a couple of recent tracking/fulfillment details if available later
  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 })
  }
}
