import { supabase } from "@/lib/supabase";

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    // Fetch class data
    let { data } = await supabase
      .from("programs_seo_view")
      .select("*")
      .eq("seo_slug", slug)
      .maybeSingle();

    // Fallback to ID if slug not found
    if (!data) {
      const { data: dataById } = await supabase
        .from("programs_seo_view")
        .select("*")
        .eq("id", slug)
        .maybeSingle();
      data = dataById;
    }

    if (!data) {
      return {
        title: "Class Not Found",
        description: "The requested class could not be found.",
      };
    }

    const title = data.seo_title || data.meta_title || data.title;
    const description =
      data.seo_description || data.meta_description || data.description;
    const keywords = data.seo_keywords || [];
    const ogImage = data.open_graph_image || data.image_url;
    const twitterImage = data.twitter_image || data.image_url;
    const canonicalUrl =
      data.canonical_url || `https://sheconomy.in/classes/${slug}`;

    return {
      title: title,
      description: description,
      keywords: keywords,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: data.open_graph_title || title,
        description: data.open_graph_description || description,
        url: canonicalUrl,
        siteName: "SHEconomy",
        images: ogImage
          ? [
              {
                url: ogImage,
                width: 1200,
                height: 630,
                alt: title,
              },
            ]
          : [],
        locale: "en_US",
        type: "video.other",
      },
      twitter: {
        card: data.twitter_card_type || "summary_large_image",
        title: data.twitter_title || title,
        description: data.twitter_description || description,
        images: twitterImage ? [twitterImage] : [],
      },
      robots: {
        index: data.robots_index !== false,
        follow: data.robots_follow !== false,
        googleBot: {
          index: data.robots_index !== false,
          follow: data.robots_follow !== false,
        },
      },
      other: {
        "video:duration": data.duration,
        "article:published_time": data.published_at,
        "article:modified_time": data.updated_at,
        "article:section": data.category,
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: "Class",
      description: "Watch educational classes on SHEconomy",
    };
  }
}

export default function ClassLayout({ children }) {
  return children;
}
