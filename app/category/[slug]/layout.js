import { supabase } from "@/lib/supabase";

// ===================================
// ISR Configuration - Revalidate every 1 hour
// ===================================
export const revalidate = 3600;

// ===================================
// Pre-generate ALL active categories at build time
// ===================================
export async function generateStaticParams() {
  try {
    const { data: categories } = await supabase
      .from("categories")
      .select("seo_name")
      .eq("status", "A");

    if (!categories) return [];

    return categories.map((cat) => ({
      slug: cat.seo_name,
    }));
  } catch (error) {
    console.error("Error generating static params for categories:", error);
    return [];
  }
}

export async function generateMetadata({ params }) {
  try {
    // ✅ Await params before accessing slug
    const { slug } = await params;

    // Fetch category data for metadata
    const { data: category } = await supabase
      .from("categories")
      .select(
        "category, description, meta_keywords, meta_description, page_title, meta_title, og_image, category_image_url, seo_name, category_meta"
      )
      .eq("seo_name", slug)
      .eq("status", "A")
      .single();

    if (!category) {
      return {
        title: "Category Not Found | SHEconomy",
        description: "The category you are looking for does not exist.",
      };
    }

    // Extract fallback data from category_meta if needed
    const categoryMeta = category.category_meta?.original_data || {};

    // Prepare metadata values with fallbacks
    const title =
      category.meta_title ||
      category.page_title ||
      categoryMeta.page_title ||
      category.category ||
      "Category";

    const description =
      category.meta_description ||
      categoryMeta.meta_description ||
      category.description?.replace(/<[^>]*>/g, "").substring(0, 160) ||
      `Browse ${category.category} products and services on SHEconomy`;

    const keywords = category.meta_keywords || categoryMeta.meta_keywords || "";

    const ogImage =
      category.og_image ||
      category.category_image_url ||
      categoryMeta.main_pair?.detailed?.image_path ||
      "https://www.sheconomy.in/default-og-image.jpg";

    const url = `https://www.sheconomy.in/category/${category.seo_name}`;

    return {
      title: `${title} | SHEconomy`,
      description,
      keywords,

      // Open Graph (Facebook)
      openGraph: {
        title: `${title} | SHEconomy`,
        description,
        url,
        siteName: "SHEconomy",
        images: [
          {
            url: ogImage,
            width: 1200,
            height: 630,
            alt: category.category,
          },
        ],
        locale: "en_IN",
        type: "website",
      },

      // Twitter Card
      twitter: {
        card: "summary_large_image",
        title: `${title} | SHEconomy`,
        description,
        images: [ogImage],
        creator: "@sheconomy",
        site: "@sheconomy",
      },

      // Additional SEO
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-video-preview": -1,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      },

      // Canonical URL
      alternates: {
        canonical: url,
      },
    };
  } catch (error) {
    console.error("Error generating category metadata:", error);
    return {
      title: "Category | SHEconomy",
      description: "Explore products and services on SHEconomy",
    };
  }
}

export default async function CategorySlugLayout({ children, params }) {
  // ✅ Await params before accessing slug
  const { slug } = await params;

  // Fetch category for structured data
  let categoryData = null;
  try {
    const { data } = await supabase
      .from("categories")
      .select(
        "category, description, category_image_url, seo_name, product_count"
      )
      .eq("seo_name", slug)
      .eq("status", "A")
      .single();
    categoryData = data;
  } catch (error) {
    console.error("Error fetching category for structured data:", error);
  }

  // Generate JSON-LD structured data
  const structuredData = categoryData
    ? {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: categoryData.category,
        description:
          categoryData.description?.replace(/<[^>]*>/g, "") ||
          `Browse ${categoryData.category} on SHEconomy`,
        url: `https://www.sheconomy.in/category/${categoryData.seo_name}`,
        image: categoryData.category_image_url,
        numberOfItems: categoryData.product_count || 0,
        isPartOf: {
          "@type": "WebSite",
          name: "SHEconomy",
          url: "https://www.sheconomy.in",
        },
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
