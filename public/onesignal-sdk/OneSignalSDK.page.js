/**
 * OneSignal SDK Loader (Self-Hosted)
 * Modified to load from self-hosted files instead of CDN
 * This prevents ad-blocker issues (ERR_BLOCKED_BY_CLIENT)
 */
!(function () {
  "use strict";
  ("undefined" != typeof PushSubscriptionOptions &&
    PushSubscriptionOptions.prototype.hasOwnProperty("applicationServerKey")) ||
  (void 0 !== window.safari && void 0 !== window.safari.pushNotification)
    ? (function () {
        const n = document.createElement("script");
        // Load from self-hosted ES6 file instead of CDN
        (n.src = "/onesignal-sdk/OneSignalSDK.page.es6.js"),
          (n.defer = !0),
          document.head.appendChild(n);
      })()
    : (function () {
        let n = "Incompatible browser.";
        "Apple Computer, Inc." === navigator.vendor &&
          navigator.maxTouchPoints > 0 &&
          (n += " Try these steps: https://tinyurl.com/bdh2j9f7"),
          console.info(n);
      })();
})();
