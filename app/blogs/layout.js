/**
 * Blog section layout with default SEO metadata.
 * Individual blog post pages override this via generateMetadata in [slug]/page.js.
 */

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || "https://www.sheconomy.in";

export const metadata = {
  title: {
    default: "Blog | Sheconomy",
    template: "%s | Sheconomy Blog",
  },
  description:
    "Read the latest articles, insights, and success stories about women in business, entrepreneurship, finance, and technology on Sheconomy Blog.",
  keywords: [
    "sheconomy",
    "women empowerment",
    "women entrepreneurship",
    "business",
    "finance",
    "technology",
    "blog",
    "articles",
    "success stories",
  ],
  alternates: {
    canonical: `${BASE_URL}/blogs`,
  },
  openGraph: {
    title: "Sheconomy Blog",
    description:
      "Insights, stories, and resources for women building a new economy.",
    url: `${BASE_URL}/blogs`,
    siteName: "Sheconomy",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sheconomy Blog",
    description:
      "Insights, stories, and resources for women building a new economy.",
  },
};

export default function BlogLayout({ children }) {
  return children;
}
