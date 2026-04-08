export const metadata = {
  title: "Categories | SHEconomy",
  description:
    "Browse categories on SHEconomy — discover products and services across verified shops.",
  openGraph: {
    title: "Categories | SHEconomy",
    description:
      "Browse categories on SHEconomy — discover products and services across verified shops.",
    url: "https://www.sheconomy.in/category",
    siteName: "SHEconomy",
    images: [
      {
        url: "https://www.sheconomy.in/default-og-image.jpg",
        width: 1200,
        height: 630,
        alt: "SHEconomy categories",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Categories | SHEconomy",
    description:
      "Browse categories on SHEconomy — discover products and services across verified shops.",
    images: ["https://www.sheconomy.in/default-og-image.jpg"],
    creator: "@sheconomy",
    site: "@sheconomy",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://www.sheconomy.in/category",
  },
};

export default function Layout({ children }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Categories",
    description:
      "Browse categories on SHEconomy — discover products and services across verified shops.",
    url: "https://www.sheconomy.in/category",
    isPartOf: {
      "@type": "WebSite",
      name: "SHEconomy",
      url: "https://www.sheconomy.in",
    },
  };

  return (
    <section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {children}
    </section>
  );
}
