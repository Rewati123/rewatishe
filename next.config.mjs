import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },

  // ✅ FIX 1: Replaced `domains` (no wildcard support) with `remotePatterns`
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co", // ✅ double ** supports subdomains like zsaqrrzwygzwrlzgymxk.supabase.co
      },
      {
        protocol: "https",
        hostname: "dfasp73o8frrg.cloudfront.net",
      },
    ],
    formats: ["image/webp", "image/avif"],
  },

  compress: true,

  webpack: (config, { isServer }) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      bufferutil: false,
      "utf-8-validate": false,
    };

    config.cache = {
      type: "filesystem",
      compression: "gzip",
      maxMemoryGenerations: 0,
    };

    config.optimization.usedExports = false;

    if (!isServer) {
      config.optimization.splitChunks = {
        chunks: "async",
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: "vendors",
            chunks: "initial",
          },
        },
      };
    }

    return config;
  },

  async headers() {
    const protooPort = parseInt(
      process.env.NEXT_PUBLIC_MEDIASOUP_PORT || "443",
      10,
    );
    const hostname =
      process.env.NEXT_PUBLIC_MEDIASOUP_HOSTNAME || "54.251.142.118.nip.io";
    const protocol = process.env.NEXT_PUBLIC_MEDIASOUP_PROTOCOL || "wss";

    const mediasoupOrigin = `${protocol}://${hostname}${protooPort !== 80 && protooPort !== 443 ? `:${protooPort}` : ""}`;

    const headers = [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Permissions-Policy",
            value: "clipboard-read=self, clipboard-write=self",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          // ✅ FIX 2: Changed Referrer-Policy to allow referrer on cross-origin requests
          // Previously `strict-origin-when-cross-origin` stripped the referrer for cross-origin
          // image fetches, which can cause Supabase storage to block social crawler requests.
          {
            key: "Referrer-Policy",
            value: "no-referrer-when-downgrade",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.onesignal.com https://api.onesignal.com https://cdn.jsdelivr.net https://*.cloudflare.com https://maps.googleapis.com https://maps.gstatic.com https://va.vercel-scripts.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://connect.facebook.net https://www.clarity.ms https://clarity.ms https://*.clarity.ms",
              `connect-src 'self' ${mediasoupOrigin} wss://${hostname} wss://${hostname}:${protooPort} https://onesignal.com https://*.onesignal.com https://api.onesignal.com https://*.supabase.co wss://*.supabase.co https://zsaqrrzwygzwrlzgymxk.supabase.co wss://zsaqrrzwygzwrlzgymxk.supabase.co https://cdn.jsdelivr.net https://nominatim.openstreetmap.org https://*.cloudflare.com https://maps.googleapis.com https://maps.gstatic.com https://places.googleapis.com https://open.exchangerate-api.com https://v6.exchangerate-api.com https://*.exchangerate-api.com https://ipapi.co https://va.vercel-scripts.com https://vitals.vercel-insights.com https://www.google-analytics.com https://analytics.google.com https://www.google.com https://*.google.com https://stats.g.doubleclick.net https://*.doubleclick.net https://www.facebook.com https://mpc2-prod-27-is5qnl632q-uk.a.run.app https://demo-1.conversionsapigateway.com https://www.clarity.ms https://clarity.ms https://*.clarity.ms https://c.clarity.ms`,
              // ✅ FIX 3: Explicitly added Supabase storage domain to img-src
              // `https:` should cover it, but being explicit prevents any CSP ambiguity
              // for social crawlers that parse the CSP header before fetching images.
              "img-src 'self' data: https: http: blob: https://*.supabase.co https://zsaqrrzwygzwrlzgymxk.supabase.co",
              "media-src 'self' https://*.supabase.co https://zsaqrrzwygzwrlzgymxk.supabase.co https://www.youtube.com https://youtube.com https://player.vimeo.com https://vimeo.com blob: data:",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' data: https://fonts.gstatic.com",
              "worker-src 'self' blob:",
              "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.dailymotion.com https://geo.dailymotion.com",
            ].join("; "),
          },
        ],
      },
      {
        source: "/api/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, s-maxage=60, stale-while-revalidate=300",
          },
        ],
      },
      {
        source: "/_next/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/.well-known/apple-app-site-association",
        headers: [
          {
            key: "Content-Type",
            value: "application/json",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600",
          },
        ],
      },
      {
        source: "/.well-known/assetlinks.json",
        headers: [
          {
            key: "Content-Type",
            value: "application/json",
          },
          {
            key: "Cache-Control",
            value: "public, max-age=3600",
          },
        ],
      },
    ];

    if (process.env.NODE_ENV === "development") {
      headers[0].headers.push({
        key: "Cache-Control",
        value: "no-cache, no-store, must-revalidate",
      });
    }

    return headers;
  },

  experimental: {
    optimizeCss: false,
    ppr: false,
    serverActions: {
      allowedOrigins: ["localhost:3000", "localhost:48752", "127.0.0.1:48752"],
      bodySizeLimit: "2mb",
    },
    optimizePackageImports: ["lucide-react", "@headlessui/react"],
    webpackBuildWorker: true,
  },

  turbopack: {
    rules: {
      "*.svg": {
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
    },
  },

  poweredByHeader: false,

  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },

  logging: {
    fetches: {
      fullUrl: false,
    },
  },

  ...(process.env.NODE_ENV === "development" && {
    onDemandEntries: {
      maxInactiveAge: 25 * 1000,
      pagesBufferLength: 2,
    },
    logging: {
      level: "error",
    },
  }),

  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },

  async rewrites() {
    const rewrites = [
      {
        source: "/favicon.ico",
        destination: "/placeholder.svg",
      },
    ];

    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      rewrites.push({
        source: "/supabase/:path*",
        destination: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/:path*`,
      });
    }

    return rewrites;
  },

  async redirects() {
    return [
      // Mobile deep link fixes → Web routes
      {
        source: "/post/:id",
        destination: "/community/post/:id",
        permanent: true,
      },
      {
        source: "/companypage/:id",
        destination: "/community/companypage/:id",
        permanent: true,
      },
      {
        source: "/groups/:id",
        destination: "/community/groups/:id",
        permanent: true,
      },
      {
        source: "/group/:id",
        destination: "/community/groups/:id",
        permanent: true,
      },
      { source: "/products/:id", destination: "/product/:id", permanent: true },
      { source: "/products", destination: "/product", permanent: true },
      { source: "/shop/:slug", destination: "/shops/:slug", permanent: true },
      { source: "/shop", destination: "/shops", permanent: true },
    ];
  },
};

export default nextConfig;
