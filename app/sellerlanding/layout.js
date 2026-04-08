import Header from "../../components/sellerlanding/Header";
import ClarityProvider from "../../components/sellerlanding/ClarityProvider";
import UtmCapture from "./UtmCapture";
import Script from "next/script";

export default function RootLayout({ children }) {
  return (
    <>
      {/* UtmCapture MUST be first — captures gclid/gad_source (Google Ads)   */}
      {/* and utm_* (Meta/others) into sessionStorage + localStorage           */}
      {/* before ApplicationForm mounts and tries to read them.                */}
      <UtmCapture />

      <ClarityProvider />
      <Header />

      {/* Google Analytics */}
      <Script
        strategy="afterInteractive"
        src="https://www.googletagmanager.com/gtag/js?id=G-8RJ5BC14BJ"
      />
      <Script
        id="google-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-8RJ5BC14BJ');
          `,
        }}
      />

      {children}
    </>
  );
}
