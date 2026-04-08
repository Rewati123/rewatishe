import { createClient } from "@supabase/supabase-js";

export const revalidate = 1800;

function createServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: {
        fetch: (url, options = {}) =>
          fetch(url, {
            ...options,
            cache: "no-store",
          }),
      },
      auth: { persistSession: false },
    },
  );
}

export async function generateStaticParams() {
  try {
    const supabase = createServerClient();
    const { data: products } = await supabase
      .from("listings")
      .select("slug")
      .eq("is_active", true)
      .eq("is_featured", true)
      .not("slug", "is", null)
      .limit(50);

    if (!products) return [];

    return products.map((product) => ({
      id: product.slug,
    }));
  } catch (error) {
    console.error("Error generating static params for products:", error);
    return [];
  }
}

const LISTING_SELECT = `
  title,
  description,
  slug,
  price,
  meta_title,
  meta_description,
  average_rating,
  total_reviews,
  listing_images (
    image_url,
    is_primary
  ),
  shops (
    shop_currency
  )
`;

// ===================================
// Shared function to fetch product data
// Strategy:
//   1. Try exact slug match
//   2. If not found, try slug LIKE 'input-%' (handles -600 suffix appended during migration)
//   3. If not found, try matching listing_metadata->seo_data->original_seo_name
// ===================================
async function fetchProductData(slug) {
  const supabase = createServerClient();

  // 1. Exact match
  const { data, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle(); // use maybeSingle so missing row doesn't throw

  if (data) return data;

  if (error) {
    console.error("Error on exact slug fetch:", error);
  }

  // 2. Fallback: slug starts with the given string (e.g. "my-product" → "my-product-600")
  const { data: likeData, error: likeError } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .like("slug", `${slug}-%`) // matches "handcrafted-macram-...-600"
    .eq("is_active", true)
    .order("slug", { ascending: true }) // pick the first match
    .limit(1)
    .maybeSingle();

  if (likeData) {
    console.log(
      `[slug-fallback] Resolved "${slug}" → "${likeData.slug}" via LIKE`,
    );
    return likeData;
  }

  if (likeError) {
    console.error("Error on LIKE slug fetch:", likeError);
  }

  // 3. Fallback: match original_seo_name inside listing_metadata JSON
  const { data: metaData, error: metaError } = await supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("listing_metadata->seo_data->original_seo_name", slug)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (metaData) {
    console.log(
      `[slug-fallback] Resolved "${slug}" → "${metaData.slug}" via original_seo_name`,
    );
    return metaData;
  }

  if (metaError) {
    console.error("Error on metadata seo_name fetch:", metaError);
  }

  return null;
}

export async function generateMetadata({ params }) {
  try {
    const { id } = await params;
    const product = await fetchProductData(id);

    if (!product) {
      return {
        title: "Product Not Found | SHEconomy",
        description: "The product you are looking for does not exist.",
      };
    }

    const title = product.meta_title?.trim() || product.title;
    const description =
      product.meta_description?.trim() ||
      product.description?.replace(/<[^>]*>/g, "").substring(0, 160) ||
      product.title;

    const primaryImage =
      product.listing_images?.find((img) => img.is_primary)?.image_url ||
      product.listing_images?.[0]?.image_url ||
      "https://www.sheconomy.in/default-og-image.jpg";

    // Always use the CANONICAL slug (the one stored in DB), not the URL param
    const url = `https://www.sheconomy.in/product/${product.slug}`;

    return {
      title: `${title} | SHEconomy`,
      description,

      openGraph: {
        title: `${title} | SHEconomy`,
        description,
        url,
        siteName: "SHEconomy",
        images: [
          {
            url: primaryImage,
            width: 1200,
            height: 630,
            alt: product.title,
          },
        ],
        type: "website",
      },

      twitter: {
        card: "summary_large_image",
        title: `${title} | SHEconomy`,
        description,
        images: [primaryImage],
        creator: "@sheconomy",
        site: "@sheconomy",
      },

      robots: {
        index: true,
        follow: true,
      },

      alternates: {
        canonical: url, // canonical always points to the slug with -600
      },

      other: {
        "product:price:amount": product.price || "0",
        "product:price:currency": product.shops?.shop_currency || "INR",
        "og:availability": "instock",
      },
    };
  } catch (error) {
    console.error("Error generating product metadata:", error);
    return {
      title: "Product | SHEconomy",
      description: "Shop on SHEconomy",
    };
  }
}

export default async function ProductLayout({ children, params }) {
  const { id } = await params;
  const productData = await fetchProductData(id);

  const structuredData = productData
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: productData.title,
        description:
          productData.description?.replace(/<[^>]*>/g, "") || productData.title,
        image:
          productData.listing_images?.find((img) => img.is_primary)
            ?.image_url ||
          productData.listing_images?.[0]?.image_url ||
          "",
        offers: {
          "@type": "Offer",
          price: productData.price || 0,
          priceCurrency: productData.shops?.shop_currency || "INR",
          availability: "https://schema.org/InStock",
          url: `https://www.sheconomy.in/product/${productData.slug}`,
        },
        aggregateRating:
          productData.total_reviews > 0
            ? {
                "@type": "AggregateRating",
                ratingValue: productData.average_rating || 0,
                reviewCount: productData.total_reviews || 0,
              }
            : undefined,
      }
    : null;

  return (
    <>
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}
      {children}
    </>
  );
}
