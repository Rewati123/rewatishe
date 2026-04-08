import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Fetch user behavior and preferences from Supabase
 */
async function getUserBehavior(userId) {
  try {
    if (!userId) return null;

    const { data: orders } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    const { data: viewedProducts } = await supabase
      .from("post_views")
      .select("post_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    const { data: wishlist } = await supabase
      .from("collections")
      .select("id")
      .eq("user_id", userId);

    return {
      recentOrders: orders || [],
      viewedProducts: viewedProducts || [],
      hasWishlist: (wishlist || []).length > 0,
      purchaseHistory:
        orders
          ?.map((o) => o.order_items?.map((i) => i.listing_id) || [])
          .flat() || [],
    };
  } catch (error) {
    console.error("Error fetching user behavior:", error);
    return null;
  }
}

/**
 * Fetch products from Supabase database
 */
async function fetchProductsFromDatabase(filters = {}) {
  try {
    let query = supabase
      .from("listings")
      .select(
        `
        id,
        title,
        description,
        price,
        average_rating,
        total_reviews,
        listing_images(image_url, is_primary),
        shop_id,
        category,
        slug,
        is_online,
        is_active,
        listing_status
      `,
      )
      .eq("is_active", true)
      .eq("listing_status", "active")
      .order("average_rating", { ascending: false })
      .order("total_reviews", { ascending: false });

    if (filters.category) {
      query = query.eq("category", filters.category);
    }

    if (filters.priceRange) {
      query = query
        .gte("price", filters.priceRange.min || 0)
        .lte("price", filters.priceRange.max || Infinity);
    }

    const { data: products, error } = await query.limit(50);

    if (error) throw error;

    return (
      products?.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        price: p.price,
        rating: p.average_rating || 0,
        reviews: p.total_reviews || 0,
        image: p.listing_images?.[0]?.image_url || "/placeholder.svg",
        category: p.category,
        slug: p.slug,
        shopId: p.shop_id,
      })) || []
    );
  } catch (error) {
    console.error("Error fetching products from database:", error);
    return [];
  }
}

/**
 * Use AI to rank and recommend products based on user behavior
 */
async function rankProductsWithAI(products, userBehavior, preferences) {
  if (!products.length) return [];

  try {
    const productSummary = products
      .slice(0, 20)
      .map(
        (p) =>
          `${p.title} (₹${p.price}, Rating: ${p.rating}/5, Reviews: ${p.reviews})`,
      )
      .join("\n");

    const userContext = userBehavior
      ? `User has purchased from ${userBehavior.recentOrders.length} orders and viewed ${userBehavior.viewedProducts.length} products.`
      : "New user with no purchase history.";

    const prompt = `You are a product recommendation AI. Given these products and user context, select and rank the top ${
      preferences.limit
    } products that would be most interesting and relevant to the user.

User Context: ${userContext}
User Category Interest: ${preferences.category || "All categories"}
User Budget: ₹${preferences.priceRange?.min || 0} - ₹${
      preferences.priceRange?.max || "No limit"
    }

Available Products:
${productSummary}

Return ONLY a JSON array with product titles in order of recommendation (most relevant first). Example: ["Product 1", "Product 2"]`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 500,
    });

    const responseText = completion.choices[0].message.content;
    const recommendedTitles = JSON.parse(responseText);

    const rankedProducts = recommendedTitles
      .map((title) => products.find((p) => p.title === title))
      .filter(Boolean)
      .slice(0, preferences.limit);

    return rankedProducts.length > 0
      ? rankedProducts
      : products.slice(0, preferences.limit);
  } catch (error) {
    console.error("Error ranking products with AI:", error);
    return products.slice(0, preferences.limit);
  }
}

export async function POST(request) {
  try {
    const { userId, category, priceRange, limit = 8 } = await request.json();

    const preferences = {
      category,
      priceRange: priceRange || { min: 0, max: 100000 },
      limit,
    };

    let products = await fetchProductsFromDatabase(preferences);

    if (!products.length) {
      return NextResponse.json([], { status: 200 });
    }

    let recommendations = products;

    if (userId) {
      const userBehavior = await getUserBehavior(userId);
      recommendations = await rankProductsWithAI(
        products,
        userBehavior,
        preferences,
      );
    } else {
      recommendations = products.slice(0, limit);
    }

    return NextResponse.json(recommendations, { status: 200 });
  } catch (error) {
    console.error("Product recommendations error:", error);
    return NextResponse.json(
      { error: "Failed to generate recommendations" },
      { status: 500 },
    );
  }
}
