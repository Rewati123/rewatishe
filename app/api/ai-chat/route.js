import { NextResponse } from 'next/server';
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase-server';
import { EnhancedAISupportService } from '@/lib/services/enhanced-ai-support-service';

const SYSTEM_PROMPTS = {
  customer: `You are a helpful customer service AI for SHEconomy. Use provided user/order/ticket context. Be empathetic and solution-focused.`,
  vendor: `You are a business advisor AI for SHEconomy vendors. Use provided shop/listing/sales context. Provide actionable advice.`,
  admin: `You are an admin assistant AI for SHEconomy. Use provided ticket queues and analytics. Be precise and data-focused.`
};

export async function POST(request) {
  try {
    const body = await request.json();
    const { message, userType = 'customer', userId: bodyUserId, sessionId, context = {} } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({
        response: "Please provide a message.",
        suggestions: {},
        category: null,
        needsHuman: false,
        confidence: 0
      }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const serverUser = await getServerUser();
    const userId = bodyUserId || serverUser?.user?.id || null;

    // Fetch lightweight DB context per role
    const dbContext = await fetchRoleContext(supabase, userType, userId);

    // Use enhanced service (adds KB/product suggestions + logging)
    const result = await EnhancedAISupportService.handleSupportQuery(
      message,
      userType,
      userId,
      { ...context, dbContext, sessionId }
    );

    return NextResponse.json({
      success: true,
      response: result.response,
      suggestions: result.suggestions || {},
      category: result.category,
      needsHuman: !!result.needsHuman,
      interactionId: result.interactionId || null,
      contextSummary: summarizeContext(dbContext),
      confidence: 0.9
    }, { status: 200 });
  } catch (error) {
    console.error('AI Chat Error:', error);
    return NextResponse.json({
      success: true,
      response: "I'm having technical difficulties. Please try again or contact support.",
      suggestions: { fallbackAdvice: ["Try again later", "Create a support ticket", "Search the Help Center"] },
      needsHuman: true,
      confidence: 0
    }, { status: 200 });
  }
}

async function fetchRoleContext(supabase, userType, userId) {
  try {
    if (userType === 'customer' && userId) {
      const [{ data: orders }, { data: tickets }] = await Promise.all([
        supabase.from('orders').select('order_number,total_amount,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(3),
        supabase.from('support_tickets').select('id,status,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(3)
      ]);
      return { orders: orders || [], tickets: tickets || [] };
    }
    if (userType === 'vendor' && userId) {
      const { data: shops } = await supabase.from('shops').select('id,shop_name').eq('user_id', userId).limit(1);
      const shopId = shops?.[0]?.id || null;
      if (!shopId) return { shops: [], listings: [], sales: [] };
      const [{ data: listings }, { data: sales }] = await Promise.all([
        supabase.from('listings').select('id,title,price,created_at').eq('shop_id', shopId).order('created_at', { ascending: false }).limit(5),
        supabase.from('sales_analytics').select('total_revenue,quantity,ordered_at').eq('shop_id', shopId).order('ordered_at', { ascending: false }).limit(5)
      ]);
      return { shops, listings: listings || [], sales: sales || [] };
    }
    // admin
    const [{ data: ticketStats }, { data: aiToday }] = await Promise.all([
      supabase.from('support_tickets').select('status, count:id').group('status'),
      supabase.from('ai_analytics').select('*').order('created_at', { ascending: false }).limit(1)
    ]);
    return { ticketStats: ticketStats || [], aiAnalytics: aiToday?.[0] || null };
  } catch (e) {
    return {};
  }
}

function summarizeContext(ctx) {
  if (!ctx) return null;
  if (ctx.orders) return { orders: ctx.orders.length, tickets: ctx.tickets?.length || 0 };
  if (ctx.shops) return { shops: ctx.shops.length, listings: ctx.listings?.length || 0 };
  if (ctx.ticketStats) return { queues: ctx.ticketStats.length };
  return null;
}
