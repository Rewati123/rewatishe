import { supabase } from "@/lib/supabase";

// ===================================
// ISR Configuration - Revalidate every 1 hour
// ===================================
export const revalidate = 3600;

// ===================================
// Pre-generate top 100 verified shops at build time
// ===================================
export async function generateStaticParams() {
  try {
    const { data: shops } = await supabase
      .from("shops")
      .select("slug")
      .eq("is_active", true)
      .eq("verified", true)
      .not("slug", "is", null)
      .limit(100);

    if (!shops) return [];

    return shops.map((shop) => ({
      slug: shop.slug,
    }));
  } catch (error) {
    console.error("Error generating static params for shops:", error);
    return [];
  }
}

// ===================================
// Shared function to fetch shop data with all SEO fields
// ===================================
async function fetchShopData(slug) {
  const { data, error } = await supabase
    .from("shops")
    .select(
      `
      *,
      addresses (
        street_address,
        city,
        state,
        postal_code,
        country
      )
    `,
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (error) {
    console.error("Error fetching shop data:", error);
    return null;
  }

  return data;
}

// ===================================
// Generate metadata for shop pages using database SEO fields
// ===================================
export async function generateMetadata({ params }) {
  try {
    const { slug } = await params;
    const shop = await fetchShopData(slug);

    if (!shop) {
      return {
        title: "Shop Not Found | SHEconomy",
        description: "The shop you are looking for does not exist.",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    console.log("Shop data for SEO:", {
      shopName: shop.shop_name,
      hasLogo: !!shop.logo_url,
      hasOpenGraphImage: !!shop.open_graph_image,
      openGraphImage: shop.open_graph_image,
      hasTwitterImage: !!shop.twitter_image,
      twitterImage: shop.twitter_image,
    });

    // Use database SEO fields or generate fallbacks
    const title =
      shop.seo_title || shop.meta_title || `${shop.shop_name} | SHEconomy`;
    const description =
      shop.seo_description ||
      shop.meta_description ||
      cleanHtml(shop.shop_description || "").substring(0, 160) ||
      `Shop at ${shop.shop_name} on SHEconomy - Discover unique products and services from women entrepreneurs.`;

    // FIXED: Check image URLs properly with truthy checks and ensure they're valid URLs
    const getValidImageUrl = (imageUrl) => {
      if (!imageUrl || imageUrl.trim() === "") return null;

      // Check if it's a valid URL
      try {
        new URL(imageUrl);
        return imageUrl;
      } catch (e) {
        console.warn(`Invalid image URL: ${imageUrl}`);
        return null;
      }
    };

    // Try images in order of priority
    let shopImage = null;

    // 1. Try Open Graph image
    shopImage = getValidImageUrl(shop.open_graph_image);

    // 2. Try Twitter image if Open Graph not available
    if (!shopImage) {
      shopImage = getValidImageUrl(shop.twitter_image);
    }

    // 3. Try logo URL
    if (!shopImage) {
      shopImage = getValidImageUrl(shop.logo_url);
    }

    // 4. Default image as fallback
    if (!shopImage) {
      shopImage = "https://www.sheconomy.in/default-og-image.jpg";
    }

    console.log("Selected shop image:", shopImage);

    const canonicalUrl =
      shop.canonical_url || `https://www.sheconomy.in/shops/${shop.slug}`;

    // Prepare keywords
    let keywords = [
      "sheconomy",
      "women entrepreneurs",
      "online shop",
      "indian business",
    ];

    // Use seo_keywords from database if available
    if (
      shop.seo_keywords &&
      Array.isArray(shop.seo_keywords) &&
      shop.seo_keywords.length > 0
    ) {
      keywords = [...shop.seo_keywords, ...keywords];
    }
    // Try to get keywords from shop_categories
    else if (shop.shop_categories) {
      try {
        // shop_categories is already a JSONB array, no need to parse
        if (Array.isArray(shop.shop_categories)) {
          const categoryKeywords = shop.shop_categories
            .filter((cat) => typeof cat === "string")
            .map((cat) => cat.toLowerCase().replace(/[^a-z0-9]/g, "-"));
          keywords = [...categoryKeywords, ...keywords];
        }
      } catch (e) {
        console.warn("Error parsing shop categories for keywords:", e);
      }
    }

    // Get valid Open Graph image
    const ogImageUrl = getValidImageUrl(shop.open_graph_image) || shopImage;

    // Open Graph metadata
    const openGraph = {
      title: shop.open_graph_title || title,
      description: shop.open_graph_description || description,
      url: canonicalUrl,
      siteName: "SHEconomy",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: shop.open_graph_title || shop.shop_name,
        },
      ],
      type: "website",
    };

    // Get valid Twitter image
    const twitterImageUrl = getValidImageUrl(shop.twitter_image) || shopImage;

    // Extract Twitter handle properly
    let twitterCreator = "@sheconomy";
    if (shop.social_links?.twitter) {
      const twitterUrl = shop.social_links.twitter;
      // Handle different Twitter URL formats
      if (twitterUrl.includes("twitter.com/")) {
        const handle = twitterUrl
          .split("twitter.com/")[1]
          ?.replace(/^@/, "")
          .split("/")[0];
        if (handle) {
          twitterCreator = `@${handle}`;
        }
      } else if (twitterUrl.startsWith("@")) {
        twitterCreator = twitterUrl;
      }
    }

    // Twitter metadata
    const twitter = {
      card: shop.twitter_card_type || "summary_large_image",
      title: shop.twitter_title || title,
      description: shop.twitter_description || description,
      images: twitterImageUrl ? [twitterImageUrl] : [shopImage],
      creator: twitterCreator,
      site: "@sheconomy",
    };

    // Robots settings from database (default to true if not set)
    const robots = {
      index: shop.robots_index !== false,
      follow: shop.robots_follow !== false,
      googlebot: {
        index: shop.robots_index !== false,
        follow: shop.robots_follow !== false,
      },
    };

    // Additional metadata
    const metadata = {
      title,
      description,
      keywords: keywords.join(", "),
      openGraph,
      twitter,
      robots,
      alternates: {
        canonical: canonicalUrl,
      },
      other: {},
    };

    // Add currency info if available
    if (shop.shop_currency) {
      metadata.other["og:price:currency"] = shop.shop_currency;
    }

    // Add viewport if needed
    metadata.viewport = "width=device-width, initial-scale=1";

    console.log("Generated metadata:", {
      title,
      descriptionLength: description.length,
      image: shopImage,
      robots,
      canonical: canonicalUrl,
    });

    return metadata;
  } catch (error) {
    console.error("Error generating shop metadata:", error);
    return {
      title: "Shop | SHEconomy",
      description: "Browse shops on SHEconomy",
      robots: {
        index: true,
        follow: true,
      },
    };
  }
}

// ===================================
// Generate JSON-LD structured data for rich snippets
// ===================================
function generateStructuredData(shop) {
  if (!shop) return null;

  const baseStructuredData = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: shop.shop_name,
    description: cleanHtml(shop.shop_description || "") || shop.shop_name,
    image: shop.logo_url || "",
    url: shop.canonical_url || `https://www.sheconomy.in/shops/${shop.slug}`,
    foundingDate: shop.created_at,
    priceRange: "₹₹",
    currenciesAccepted: shop.shop_currency || "INR",
    paymentAccepted: "Cash, Credit Card, Debit Card, UPI, Online Payment",
    openingHoursSpecification: shop.shop_hours || {},
    telephone: shop.shop_phone_number,
    email: shop.shop_email,
    sameAs: [],
  };

  // Add address if available
  if (shop.addresses) {
    baseStructuredData.address = {
      "@type": "PostalAddress",
      streetAddress: shop.addresses.street_address || "",
      addressLocality: shop.addresses.city || "",
      addressRegion: shop.addresses.state || "",
      postalCode: shop.addresses.postal_code || "",
      addressCountry: shop.addresses.country || "",
    };
  }

  // Add social links to sameAs
  if (shop.social_links) {
    const socialLinks = shop.social_links;
    if (socialLinks.facebook && isValidUrl(socialLinks.facebook))
      baseStructuredData.sameAs.push(socialLinks.facebook);
    if (socialLinks.instagram && isValidUrl(socialLinks.instagram))
      baseStructuredData.sameAs.push(socialLinks.instagram);
    if (socialLinks.twitter && isValidUrl(socialLinks.twitter))
      baseStructuredData.sameAs.push(socialLinks.twitter);
    if (socialLinks.linkedin && isValidUrl(socialLinks.linkedin))
      baseStructuredData.sameAs.push(socialLinks.linkedin);
  }

  // Add review/rating data if available
  if (shop.average_rating && shop.total_reviews > 0) {
    baseStructuredData.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: shop.average_rating,
      reviewCount: shop.total_reviews,
      bestRating: "5",
      worstRating: "1",
    };
  }

  // Add breadcrumb structured data
  const breadcrumbStructuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://www.sheconomy.in",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Shops",
        item: "https://www.sheconomy.in/shops",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: shop.shop_name,
        item:
          shop.canonical_url || `https://www.sheconomy.in/shops/${shop.slug}`,
      },
    ],
  };

  // Add FAQ structured data if shop has FAQ in metadata
  let faqStructuredData = null;
  if (shop.shop_metadata?.faqs && Array.isArray(shop.shop_metadata.faqs)) {
    faqStructuredData = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: shop.shop_metadata.faqs.map((faq, index) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    };
  }

  // Add organization structured data for Sheconomy
  const organizationStructuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "SHEconomy",
    url: "https://www.sheconomy.in",
    logo: "https://www.sheconomy.in/logo.png",
    sameAs: [
      "https://twitter.com/sheconomy",
      "https://facebook.com/sheconomy",
      "https://instagram.com/sheconomy",
      "https://linkedin.com/company/sheconomy",
    ],
  };

  return [
    baseStructuredData,
    breadcrumbStructuredData,
    organizationStructuredData,
    ...(faqStructuredData ? [faqStructuredData] : []),
  ];
}

// ===================================
// Generate sitemap entries for shops
// ===================================
export async function generateSitemaps() {
  try {
    const { data: shops } = await supabase
      .from("shops")
      .select("slug, updated_at, seo_priority")
      .eq("is_active", true)
      .eq("verified", true)
      .not("slug", "is", null)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (!shops) return [];

    return shops.map((shop) => ({
      id: shop.slug,
      url: `https://www.sheconomy.in/shops/${shop.slug}`,
      lastModified: shop.updated_at || new Date().toISOString(),
      changeFrequency: "weekly",
      priority: shop.seo_priority || 0.7,
    }));
  } catch (error) {
    console.error("Error generating sitemaps for shops:", error);
    return [];
  }
}

// ===================================
// Main layout component
// ===================================
export default async function ShopLayout({ children, params }) {
  const { slug } = await params;
  const shopData = await fetchShopData(slug);

  // Generate all structured data
  const structuredDataArray = generateStructuredData(shopData);

  return (
    <>
      {/* Add all structured data scripts */}
      {structuredDataArray?.map((data, index) => (
        <script
          key={`structured-data-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}

      {/* Add canonical link in head */}
      {shopData?.canonical_url && (
        <link rel="canonical" href={shopData.canonical_url} />
      )}

      {/* Add alternate links if shop has multiple URLs */}
      {shopData?.shop_metadata?.alternate_urls &&
        Array.isArray(shopData.shop_metadata.alternate_urls) &&
        shopData.shop_metadata.alternate_urls.map((url, index) => (
          <link key={`alternate-${index}`} rel="alternate" href={url} />
        ))}

      {children}
    </>
  );
}

// ===================================
// Helper function to clean HTML from descriptions
// ===================================
function cleanHtml(text) {
  if (!text) return "";
  return text
    .replace(/<[^>]*>/g, "") // Remove HTML tags
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();
}

// ===================================
// Helper function to validate URLs
// ===================================
function isValidUrl(string) {
  if (!string) return false;
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

// ===================================
// Helper function to truncate text for SEO
// ===================================
function truncateForSeo(text, maxLength = 160) {
  if (!text) return "";
  const cleaned = cleanHtml(text);
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.substring(0, maxLength).trim() + "...";
}
