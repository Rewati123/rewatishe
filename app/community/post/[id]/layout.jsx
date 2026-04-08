// app/community/post/[id]/layout.jsx
import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";

// WHY a fresh server client instead of @/lib/supabase?
// @/lib/supabase exports createBrowserClient — a browser singleton. When used
// inside a server layout its fetch calls carry no cache directives, so Next.js
// caches the Supabase responses INDEFINITELY in the Data Cache. A post can be
// edited in the DB but the layout keeps serving the old metadata until the
// next full deployment. Using cache:'no-store' here guarantees every server
// render (or ISR rebuild) fetches fresh data.
function createServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: {
        fetch: (url, options = {}) =>
          fetch(url, { ...options, cache: "no-store" }),
      },
      auth: { persistSession: false },
    }
  );
}

async function getPostData(id) {
  try {
    // Fetch post with author profile information
    const supabase = createServerClient();
    const { data: post, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles:user_id (
          id,
          username,
          full_name,
          avatar_url,
          headline,
          is_verified
        )
      `)
      .eq('id', id)
      .eq('is_deleted', false)
      .single();

    if (error || !post) {
      return null;
    }

    return post;
  } catch (error) {
    console.error('Error fetching post:', error);
    return null;
  }
}

// ── Guaranteed fallback OG image (this file EXISTS in /public) ──
// og-default.jpg and twitter-default.jpg do NOT exist — they would 404,
// causing WhatsApp/Telegram to drop the rich preview card entirely and show
// just a plain URL. Use the hero image that's confirmed to be in /public.
const DEFAULT_OG_IMAGE = 'https://www.sheconomy.in/hero-image.jpg';

// Returns true for useless descriptions scraped from link previews
// e.g. "Visit sheconomy.in", "sheconomy.in", very short strings, etc.
function isGarbageDescription(str) {
  if (!str || typeof str !== 'string') return true;
  const s = str.trim();
  if (s.length < 30) return true;                        // too short to be meaningful
  if (/^visit\s/i.test(s)) return true;                  // "Visit sheconomy.in"
  if (/^https?:\/\//i.test(s)) return true;              // raw URL as description
  return false;
}

// Returns true for favicon / tiny icon URLs that are useless as OG images
function isFaviconUrl(url) {
  if (!url || typeof url !== 'string') return true;
  if (/favicon/i.test(url)) return true;
  if (/google\.com\/s2\/favicons/i.test(url)) return true;
  if (/\.ico(\?|$)/i.test(url)) return true;
  return false;
}

function generatePostMetadata(post) {
  // Default values
  let title = 'Community Post';
  let description = 'Check out this post on our community platform';
  let image = null;
  let videoUrl = null;    // for og:video
  let url = `https://sheconomy.in/community/post/${post.id}`;

  // Clean, readable content preview (strip markdown)
  const contentPreview = post.content 
    ? post.content.replace(/[#*`_~>]/g, '').replace(/\s+/g, ' ').trim().substring(0, 160)
    : '';

  // ── Priority 1: actual post images uploaded by the author ──
  if (post.image_urls?.length > 0) image = post.image_urls[0];

  // ── Priority 2: video posts — capture video URL + use first image as thumbnail ──
  const videos = post.video_urls || (post.video_url ? [post.video_url] : []);
  if (videos.length > 0) {
    videoUrl = videos[0];
    // If no dedicated image was uploaded, image stays null — we'll fall through
    // to the site default which is a proper 1200×630 image (better than a
    // video URL which messaging apps cannot render as a thumbnail).
  }

  // ── Priority 3: mixed media urls ──
  if (!image && post.media_urls?.length > 0) image = post.media_urls[0];

  // ── Priority 4: link_preview_data (scraped from a shared URL) ──
  if (post.link_preview_data) {
    try {
      const linkData = typeof post.link_preview_data === 'string' 
        ? JSON.parse(post.link_preview_data) 
        : post.link_preview_data;

      const linkTitleIsUseful =
        linkData.title &&
        linkData.title.trim() !== 'Visit sheconomy.in' &&
        linkData.title.trim().length > 10;

      if (linkTitleIsUseful) {
        title = `${linkData.title.trim()} | SHEconomy`;
      } else {
        title = post.profiles?.full_name
          ? `${post.profiles.full_name}'s Post | SHEconomy`
          : 'Community Post | SHEconomy';
      }

      if (!isGarbageDescription(linkData.description)) {
        description = linkData.description.trim();
      } else {
        description = contentPreview || description;
      }

      if (!image && !isFaviconUrl(linkData.image)) {
        image = linkData.image;
      }
    } catch (e) {
      console.error('Error parsing link preview:', e);
    }
  }

  // ── Priority 5: derive title/description purely from post content ──
  if (!post.link_preview_data && post.content) {
    const firstLine = post.content.replace(/[#*`_~>]/g, '').split('\n').find(l => l.trim())?.trim() || '';
    if (firstLine && firstLine.length < 80) {
      title = `${firstLine} | SHEconomy`;
    } else {
      title = post.profiles?.full_name
        ? `${post.profiles.full_name}'s Post | SHEconomy`
        : 'Community Post | SHEconomy';
    }
    description = contentPreview || description;
  }

  // ── Priority 6: author avatar ──
  if (!image && post.profiles?.avatar_url) {
    image = post.profiles.avatar_url;
  }

  // ── Priority 7: site default — ALWAYS set so og:image is never undefined ──
  // A missing og:image means WhatsApp/Telegram show a plain URL with no card.
  if (!image) {
    image = DEFAULT_OG_IMAGE;
  }

  // Extract hashtags for keywords
  const hashtags = post.tags || [];
  const keywords = hashtags.join(', ');

  return {
    title,
    description,
    image,
    videoUrl,
    url,
    keywords,
    authorName: post.profiles?.full_name || post.profiles?.username || 'Community Member',
    authorUsername: post.profiles?.username,
    isVerified: post.profiles?.is_verified || false,
    publishedTime: post.published_at || post.created_at,
    content: post.content,
    hashtags,
    isVideoPost: videos.length > 0,
  };
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const post = await getPostData(id);
  
  if (!post) {
    return {
      title: 'Post Not Found | SHEconomy',
      description: 'The requested post could not be found.'
    };
  }

  const metadata = generatePostMetadata(post);

  return {
    title: metadata.title,
    description: metadata.description,
    keywords: metadata.keywords,
    authors: [{ name: metadata.authorName }],
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      url: metadata.url,
      siteName: 'SHEconomy',
      images: [
        {
          url: metadata.image,   // always set — falls back to hero-image.jpg
          width: 1200,
          height: 630,
          alt: metadata.title,
        }
      ],
      // og:video so Facebook/LinkedIn/Telegram can embed video posts
      ...(metadata.isVideoPost && metadata.videoUrl && {
        videos: [
          {
            url: metadata.videoUrl,
            type: 'video/mp4',
          }
        ],
      }),
      locale: 'en_US',
      type: 'article',
      article: {
        publishedTime: metadata.publishedTime,
        authors: [metadata.url],
        tags: metadata.hashtags,
      },
    },
    twitter: {
      // Video posts get a player card; image posts get summary_large_image
      card: metadata.isVideoPost ? 'player' : 'summary_large_image',
      title: metadata.title,
      description: metadata.description,
      images: [metadata.image],
      ...(metadata.isVideoPost && metadata.videoUrl && {
        players: [
          {
            playerUrl: metadata.videoUrl,
            streamUrl: metadata.videoUrl,
            width: 1280,
            height: 720,
          }
        ],
      }),
      creator: '@sheconomy',
      site: '@sheconomy',
    },
    other: {
      'og:author': metadata.authorName,
      'og:author:username': metadata.authorUsername,
      'og:author:verified': metadata.isVerified ? 'true' : 'false',
      'article:author': metadata.authorName,
      'article:section': 'Community',
      'article:tag': metadata.hashtags.join(','),
    }
  };
}

export default async function PostLayout({ children, params }) {
  const { id } = await params;
  const post = await getPostData(id);
  
  if (!post) {
    notFound();
  }

  const metadata = generatePostMetadata(post);

  // Add JSON-LD structured data for better SEO
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': metadata.isVideoPost ? 'VideoObject' : 'SocialMediaPosting',
    headline: metadata.title,
    name: metadata.title,
    description: metadata.description,
    url: metadata.url,
    datePublished: metadata.publishedTime,
    author: {
      '@type': 'Person',
      name: metadata.authorName,
      url: `https://sheconomy.in/profile/${metadata.authorUsername}`,
      ...(metadata.isVerified && { description: 'Verified Member' })
    },
    image: {
      '@type': 'ImageObject',
      url: metadata.image,   // always set — never undefined
    },
    // Video-specific structured data
    ...(metadata.isVideoPost && metadata.videoUrl && {
      contentUrl: metadata.videoUrl,
      embedUrl: metadata.videoUrl,
      thumbnailUrl: metadata.image,
    }),
    publisher: {
      '@type': 'Organization',
      name: 'SHEconomy',
      logo: {
        '@type': 'ImageObject',
        url: 'https://iqdmzugmuolmzxvhpdhz.supabase.co/storage/v1/object/public/company_logo/logo.webp',
      }
    },
    mainEntityOfPage: metadata.url,
    keywords: metadata.hashtags.join(', '),
  };

  // WhatsApp/Telegram read og: and twitter: from <head> — the custom
  // og:whatsapp:preview tag is not a real spec. Keeping it harmless but the
  // real fix is having a valid og:image that isn't a 404 or favicon.
  const whatsappPreview = `${metadata.title}\n\n${metadata.description}\n\nRead more: ${metadata.url}`;

  return (
    <>
      {/* JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      
      {/* WhatsApp and other messaging apps preview meta tags */}
      <meta property="og:whatsapp:preview" content={whatsappPreview} />
      <meta name="whatsapp:preview" content={whatsappPreview} />
      <meta name="telegram:preview" content={whatsappPreview} />
      
      {/* Regular page content */}
      {children}
    </>
  );
}