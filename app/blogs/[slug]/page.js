import { CmsContentService, CmsSeoService } from "@/lib/services/cms-service";
import { buildMetaTags } from "@/lib/utils/cms-utils";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://www.sheconomy.in";

/**
 * Dynamic SEO metadata for individual blog posts.
 * Uses the CMS SEO fields + content data.
 */
export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const result = await CmsContentService.getBySlug(slug);
    if (!result.success || !result.data) {
      return {
        title: "Blog Post Not Found | Sheconomy",
        description: "The requested blog post could not be found.",
      };
    }

    const content = result.data;

    // Merge with dedicated SEO record if it exists
    let seoData = {};
    if (content.id) {
      const seoResult = await CmsSeoService.getByContentId(content.id);
      if (seoResult.success && seoResult.data) {
        seoData = seoResult.data;
      }
    }

    const merged = { ...content, ...seoData };
    const meta = buildMetaTags(merged, BASE_URL);
    const canonical = `${BASE_URL}/blogs/${slug}`;
    const coverUrl = content.cover_media?.public_url;

    return {
      title: meta.title || content.title,
      description: meta.description || content.excerpt,
      keywords: meta.keywords,
      alternates: {
        canonical,
      },
      robots: meta.robots,
      openGraph: {
        title: meta.openGraph.title,
        description: meta.openGraph.description,
        url: canonical,
        type: "article",
        publishedTime: content.published_at,
        modifiedTime: content.updated_at,
        authors: [content.author_id],
        images: coverUrl
          ? [
              {
                url: coverUrl,
                width: content.cover_media?.width || 1200,
                height: content.cover_media?.height || 630,
                alt: content.cover_media?.alt_text || content.title,
              },
            ]
          : [],
        siteName: "Sheconomy",
      },
      twitter: {
        card: meta.twitter.card || "summary_large_image",
        title: meta.twitter.title,
        description: meta.twitter.description,
        images: coverUrl ? [coverUrl] : [],
      },
    };
  } catch (error) {
    console.error("[BlogPost:generateMetadata]", error);
    return {
      title: "Blog | Sheconomy",
      description: "Read the latest articles on Sheconomy.",
    };
  }
}

export { default } from "./BlogPostPageClient";
