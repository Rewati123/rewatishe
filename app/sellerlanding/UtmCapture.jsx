'use client';

// ─── UtmCapture.jsx ───────────────────────────────────────────────────────────
// Drop this as the FIRST child in your sellerlanding layout.
// Being a client component means it runs in the browser immediately on mount —
// before ApplicationForm's useEffect fires — so UTM params are safely stored
// in both sessionStorage and localStorage before anything tries to read them.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect } from "react";

export default function UtmCapture() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);

      const raw = {
        utm_source:   params.get('utm_source'),
        utm_medium:   params.get('utm_medium'),
        utm_campaign: params.get('utm_campaign'),
        utm_term:     params.get('utm_term'),
        utm_content:  params.get('utm_content'),
      };

      // ── Google Ads: gclid / gad_source → synthesize utm_* ──────────────────
      // Google Ads does NOT send utm_* by default.
      // It sends gclid (click ID) + gad_source + gad_campaignid instead.
      // We detect these and map them to standard UTM fields.
      const gclid       = params.get('gclid');
      const gadSource   = params.get('gad_source');
      const gadCampaign = params.get('gad_campaignid');

      if ((gclid || gadSource) && !raw.utm_source) {
        raw.utm_source   = 'google';
        raw.utm_medium   = raw.utm_medium || 'cpc';
        raw.utm_campaign = raw.utm_campaign || gadCampaign || 'google_ads';
        if (gclid)     raw.gclid      = gclid;
        if (gadSource) raw.gad_source = gadSource;
      }

      // ── Meta normalization: ig / an / fb / facebook / instagram → "meta" ───
      // Meta ad URLs use utm_source=ig (Instagram) or utm_source=an (Audience Network).
      // Normalize to "meta" for consistent reporting.
      const metaSources = ["ig", "an", "fb", "facebook", "instagram"];
      if (raw.utm_source && metaSources.includes(raw.utm_source.toLowerCase())) {
        raw.utm_source = 'meta';
      }

      // ── Filter out nulls / empty strings ───────────────────────────────────
      const filtered = Object.fromEntries(
        Object.entries(raw).filter(([, v]) => v && String(v).trim())
      );

      if (Object.keys(filtered).length > 0) {
        // ── Save UTM to BOTH storages ─────────────────────────────────────────
        // sessionStorage  → fast same-tab reads
        // localStorage    → survives Instagram in-app browser → Chrome/Safari switch
        const json = JSON.stringify(filtered);
        sessionStorage.setItem('utm_data', json);
        localStorage.setItem('utm_data', json);
        localStorage.setItem('utm_data_ts', Date.now().toString());

        console.log('✅ UtmCapture: UTM saved to storage:', filtered);
      } else {
        console.log('⚠️ UtmCapture: no UTM params found in URL');
      }

      // ── NEW: Save full raw landing URL ─────────────────────────────────────
      // Always save the complete URL (including fbclid, gclid, utm_* etc.)
      // so ApplicationForm can merge it into device_info on the profile.
      // This is a permanent fallback — even if UTM parsing changes in the future,
      // the raw URL is always stored and can be re-parsed manually.
      //
      // Rules:
      //  - If no landing_url exists yet → always save
      //  - If landing_url already exists but current URL has tracking params → overwrite
      //    (richer URL wins — e.g. user came from organic first, then clicked an ad)
      //  - If landing_url exists and current URL has no params → keep existing
      const fullUrl = window.location.href;
      const hasTrackingParams = /[?&](utm_|fbclid|gclid|gad_)/.test(fullUrl);
      const existingLandingUrl = localStorage.getItem('landing_url');

      if (!existingLandingUrl || hasTrackingParams) {
        localStorage.setItem('landing_url', fullUrl);
        localStorage.setItem('landing_url_ts', Date.now().toString());
        console.log('✅ UtmCapture: landing_url saved:', fullUrl.substring(0, 80) + (fullUrl.length > 80 ? '...' : ''));
      }

    } catch (e) {
      console.warn('UtmCapture error:', e);
    }
  }, []); // runs once on mount, before ApplicationForm's useEffect

  return null; // renders nothing
}