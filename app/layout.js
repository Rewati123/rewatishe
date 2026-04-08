// app/layout.js (complete updated version with Google Tag Manager)
import "./globals.css";
import Script from "next/script";

import AuthProvider from "@/components/AuthProvider";
import LayoutProvider from "@/components/layout/LayoutProvider";
import ConditionalLayout from "@/components/layout/ConditionalLayout";
import ConditionalFooter from "@/components/layout/ConditionalFooter";
import BottomNav from "@/components/layout/BottomNav";
import { Toaster } from "sonner";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ClientLayout from "./ClientLayout";
import GlobalLoginModal from "@/components/auth/GlobalLoginModal";
import ChatWidget from "@/components/support/ChatWidget";
// import ErrorHandlerProvider from "@/components/ErrorHandlerProvider";
import ComprehensiveRealtimeProvider from "@/components/providers/comprehensive-realtime-provider";
// import RealtimeDataProvider from "@/components/realtime/RealtimeDataProvider";
import OneSignalProvider from "@/components/providers/OneSignalProvider";
import NotificationToastHandler from "@/components/NotificationToastHandler";
import NotificationPermissionBanner from "@/components/notifications/NotificationPermissionBanner";
import CartAuthListener from "@/components/cart/CartAuthListener";
import MobileAppBanner from "@/components/mobile/MobileAppBanner";

// Vercel Analytics and Speed Insights
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata = {
  title: "SHEconomy: Free E-commerce Platform for Women Entrepreneurs",
  description:
    "SHEconomy is trusted by millions of women worldwide. The one-stop solution to build and buy from women-owned businesses globally. 0% Commissions. 100% Results.",
  generator: "SHEconomy Platform",
  keywords: [
    "free e-commerce platform",
    "women entrepreneurs",
    "0% commission",
    "women-owned businesses",
    "female business marketplace",
    "women empowerment",
    "global marketplace",
    "trusted platform",
  ],
  authors: [{ name: "SHEconomy Team" }],
  creator: "SHEconomy",
  publisher: "SHEconomy",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    other: [
      {
        rel: "android-chrome-192x192",
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "SHEconomy: Free E-commerce Platform for Women Entrepreneurs",
    description:
      "SHEconomy is trusted by millions of women worldwide. The one-stop solution to build and buy from women-owned businesses globally. 0% Commissions. 100% Results.",
    type: "website",
    locale: "en_US",
    siteName: "SHEconomy",
  },
  twitter: {
    card: "summary_large_image",
    title: "SHEconomy: Free E-commerce Platform for Women Entrepreneurs",
    description:
      "SHEconomy is trusted by millions of women worldwide. The one-stop solution to build and buy from women-owned businesses globally. 0% Commissions. 100% Results.",
  },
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
  verification: {
    google: "-NBqtpzczzj-BY1yV4J8jtUZZAjChrU5HUFYuYIcMtI",
  },
};

export function generateViewport() {
  return {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    themeColor: "#e91e63",
    colorScheme: "light",
  };
}

export default function RootLayout({ children }) {
  // Check if this is a 404 page by looking for the notFound prop
  // Note: In Next.js 13+, 404 pages might come as children with a specific structure
  const is404Page = false; // We'll handle 404 pages separately in app/not-found.js

  return (
    <html lang="en">
      <head>
        {/* Google Tag Manager - Added in head */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-5Q46HTDR');`,
          }}
        />
        {/* End Google Tag Manager */}
      </head>
      <body
        className="flex flex-col min-h-screen relative sm:pb-0 md:pb-0 w-full "
        suppressHydrationWarning={true}
      >
        {/* Google Tag Manager (noscript) - Added immediately after body opening */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-5Q46HTDR"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          ></iframe>
        </noscript>
        {/* End Google Tag Manager (noscript) */}

        {/* Main Content with Providers */}
        <AuthProvider>
          <OneSignalProvider>
            <ComprehensiveRealtimeProvider>
              <LayoutProvider>
                <div className="min-h-screen flex flex-col xl:pb-0 bg-background text-foreground transition-colors duration-300">
                  {/* Conditional Layout (includes Header) */}
                  <ConditionalLayout>
                    <ClientLayout>
                      <main className="flex-grow w-full">{children}</main>
                    </ClientLayout>
                  </ConditionalLayout>

                  {/* Footer Components */}
                  <ConditionalFooter />
                  <BottomNav />
                </div>

                {/* Global Login Modal */}
                <GlobalLoginModal />
              </LayoutProvider>
            </ComprehensiveRealtimeProvider>
          </OneSignalProvider>
        </AuthProvider>

        {/* Toast Notifications */}
        <Toaster />
        <ToastContainer
          position="top-right"
          autoClose={5000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
          className="z-[9999]"
        />
        <NotificationToastHandler />
        <NotificationPermissionBanner />

        {/* Cart Authentication Listener */}
        <CartAuthListener />

        {/* Mobile App Smart Banner */}
        <MobileAppBanner />

        {/* AI Chat Widget */}
        <ChatWidget />

        {/* Google Analytics (GA4) */}
        <Script
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtag/js?id=G-ZQWD6CCEPY"
        />
        <Script
          id="google-analytics"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-ZQWD6CCEPY');
            `,
          }}
        />

        {/* Facebook Pixel / Meta Pixel Code */}
        <Script
          id="facebook-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '871397487664970');
              fbq('track', 'PageView');
            `,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=871397487664970&ev=PageView&noscript=1"
          />
        </noscript>

        {/* Vercel Analytics and Speed Insights */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
