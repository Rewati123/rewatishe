export default function robots() {
  // Get base URL from environment or default to production
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL || "https://www.sheconomy.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/settings/",
          "/vendor/",
          "/orders/",
          "/cart/",
          "/checkout/",
          "/auth/",
          "/oauth/",
          "/tracking/",
          "/account-deletion-guide/",
          "/_next/",
          "/static/",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/api/",
          "/admin/",
          "/settings/",
          "/vendor/",
          "/orders/",
          "/cart/",
          "/checkout/",
          "/auth/",
        ],
      },
      {
        userAgent: "Googlebot-Image",
        allow: "/",
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
