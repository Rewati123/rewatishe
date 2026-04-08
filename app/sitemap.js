import { supabase } from "@/lib/supabase";

// Force fresh data on every request (important for dynamic sitemap)
export const revalidate = 3600; // Revalidate every 1 hour

// ===================================
// HELPER - Days since a date
// ===================================
function daysSince(dateStr) {
  if (!dateStr) return 999;
  return (new Date() - new Date(dateStr)) / (1000 * 60 * 60 * 24);
}

// ===================================
// HELPER - Smart changeFrequency based on last update
// ===================================
function getChangeFrequency(updatedAt, type = "product") {
  if (type === "service") return "monthly";

  const days = daysSince(updatedAt);
  if (days < 7) return "daily";
  if (days < 30) return "weekly";
  return "monthly";
}

// ===================================
// PAGINATION HELPER - Fetch all records
// ===================================
async function fetchAllPaginated(query, pageSize = 1000) {
  let allData = [];
  let from = 0;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await query.range(from, from + pageSize - 1);

    if (error) {
      console.error("Pagination error:", error);
      break;
    }

    if (data && data.length > 0) {
      allData = [...allData, ...data];
      from += pageSize;
      hasMore = data.length === pageSize;
    } else {
      hasMore = false;
    }
  }

  return allData;
}

export default async function sitemap() {
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL || "https://www.sheconomy.in";

  try {
    // ===================================
    // 1. STATIC PAGES
    // ===================================
    const staticPages = [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1.0,
      },
      {
        url: `${baseUrl}/commerce`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/category`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/shops`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/community`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      },
      {
        url: `${baseUrl}/about`,
        lastModified: new Date("2025-01-01"), // ✅ Fixed date, not dynamic
        changeFrequency: "monthly",
        priority: 0.5,
      },
      {
        url: `${baseUrl}/create-shop`,
        lastModified: new Date("2025-01-01"),
        changeFrequency: "monthly",
        priority: 0.6,
      },
      {
        url: `${baseUrl}/create-listing`,
        lastModified: new Date("2025-01-01"),
        changeFrequency: "monthly",
        priority: 0.6,
      },
      {
        url: `${baseUrl}/contact`,
        lastModified: new Date("2025-01-01"),
        changeFrequency: "monthly",
        priority: 0.5,
      },
      {
        url: `${baseUrl}/terms`,
        lastModified: new Date("2025-01-01"),
        changeFrequency: "yearly",
        priority: 0.3,
      },
      {
        url: `${baseUrl}/privacy`,
        lastModified: new Date("2025-01-01"),
        changeFrequency: "yearly",
        priority: 0.3,
      },
    ];

    // ===================================
    // 2. CATEGORY PAGES
    // ===================================
    const categoriesQuery = supabase
      .from("categories")
      .select("seo_name, updated_at, product_count, level")
      .eq("status", "A")
      .order("level", { ascending: true })
      .order("position", { ascending: true });

    const categories = await fetchAllPaginated(categoriesQuery);

    const categoryPages = categories.map((cat) => ({
      url: `${baseUrl}/category/${cat.seo_name}`,
      lastModified: cat.updated_at ? new Date(cat.updated_at) : new Date(),
      changeFrequency: "weekly",
      priority: cat.level === 0 ? 0.85 : cat.product_count > 0 ? 0.75 : 0.65,
    }));

    // ===================================
    // 3. SHOP PAGES
    // ===================================
    const shopsQuery = supabase
      .from("shops")
      .select("slug, updated_at, verified, created_at")
      .eq("is_active", "true")
      .not("slug", "is", null)
      .order("verified", { ascending: false })
      .order("created_at", { ascending: false });

    const shops = await fetchAllPaginated(shopsQuery);

    const shopPages = shops.map((shop) => {
      const isVerified = shop.verified === true || shop.verified === "true"; // ✅ Handle both types

      const days = daysSince(shop.updated_at);

      return {
        url: `${baseUrl}/shops/${shop.slug}`,
        lastModified: shop.updated_at ? new Date(shop.updated_at) : new Date(),
        // ✅ Smart frequency: verified shops crawled more often
        changeFrequency: isVerified
          ? days < 7
            ? "daily"
            : "weekly"
          : days < 30
            ? "weekly"
            : "monthly",
        priority: isVerified ? 0.75 : 0.65,
      };
    });

    // ===================================
    // 4. PRODUCT / LISTING PAGES
    // ===================================
    const listingsQuery = supabase
      .from("listings")
      .select(
        "slug, updated_at, listing_type, is_featured, average_rating, total_reviews",
      )
      .eq("is_active", true)
      .eq("listing_status", "active")
      .not("slug", "is", null)
      .order("is_featured", { ascending: false })
      .order("updated_at", { ascending: false });

    const listings = await fetchAllPaginated(listingsQuery);

    const listingPages = listings.map((listing) => {
      // ✅ Smart priority calculation
      let priority = 0.7;
      if (listing.is_featured) priority = 0.8;
      if (listing.average_rating >= 4 && listing.total_reviews > 5)
        priority += 0.05;

      return {
        url: `${baseUrl}/product/${listing.slug}`,
        lastModified: listing.updated_at
          ? new Date(listing.updated_at)
          : new Date(),
        // ✅ Smart changeFrequency based on type + last update date
        changeFrequency: getChangeFrequency(
          listing.updated_at,
          listing.listing_type,
        ),
        priority: Math.min(priority, 0.85),
      };
    });

    // ===================================
    // 5. COMBINE ALL PAGES
    // ===================================
    const allPages = [
      ...staticPages,
      ...categoryPages,
      ...shopPages,
      ...listingPages,
    ];

    console.log(`✅ Sitemap generated: ${allPages.length} URLs`);
    console.log(`   - Static pages: ${staticPages.length}`);
    console.log(`   - Categories: ${categoryPages.length}`);
    console.log(`   - Shops: ${shopPages.length}`);
    console.log(`   - Listings: ${listingPages.length}`);

    // ===================================
    // 6. HANDLE GOOGLE'S 50K URL LIMIT
    // ===================================
    if (allPages.length > 50000) {
      console.warn(
        `⚠️  Sitemap has ${allPages.length} URLs — exceeds Google's 50K limit.`,
      );
      console.warn(
        "   Action needed: implement generateSitemaps() for sitemap index splitting.",
      );
      // Return top 50K by priority (already ordered: featured/verified first)
      return allPages.slice(0, 50000);
    }

    return allPages;
  } catch (error) {
    console.error("❌ Error generating sitemap:", error);

    // Fallback to static pages only
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 1.0,
      },
      {
        url: `${baseUrl}/commerce`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.95,
      },
      {
        url: `${baseUrl}/category`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.9,
      },
      {
        url: `${baseUrl}/shops`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.9,
      },
    ];
  }
}
