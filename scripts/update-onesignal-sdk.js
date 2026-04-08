#!/usr/bin/env node

/**
 * Update OneSignal SDK Script
 *
 * This script downloads the latest OneSignal SDK files and saves them locally
 * to avoid ad-blocker issues (ERR_BLOCKED_BY_CLIENT).
 *
 * Usage: npm run update-onesignal-sdk
 */

const https = require("https");
const fs = require("fs");
const path = require("path");

const SDK_VERSION = "v16";
const SDK_BASE_URL = `https://cdn.onesignal.com/sdks/web/${SDK_VERSION}`;
const OUTPUT_DIR = path.join(__dirname, "..", "public", "onesignal-sdk");

const FILES_TO_DOWNLOAD = [
  "OneSignalSDK.page.es6.js", // Main ES6 implementation
  "OneSignalSDK.sw.js", // Service Worker implementation
];

/**
 * Download a file from URL and save it locally
 */
function downloadFile(url, outputPath) {
  return new Promise((resolve, reject) => {
    console.log(`📥 Downloading: ${url}`);

    https
      .get(url, (response) => {
        if (response.statusCode === 302 || response.statusCode === 301) {
          // Handle redirects
          return downloadFile(response.headers.location, outputPath)
            .then(resolve)
            .catch(reject);
        }

        if (response.statusCode !== 200) {
          reject(
            new Error(
              `Failed to download ${url}: ${response.statusCode} ${response.statusMessage}`
            )
          );
          return;
        }

        const fileStream = fs.createWriteStream(outputPath);
        response.pipe(fileStream);

        fileStream.on("finish", () => {
          fileStream.close();
          console.log(`✅ Downloaded: ${path.basename(outputPath)}`);
          resolve();
        });

        fileStream.on("error", (err) => {
          fs.unlink(outputPath, () => {}); // Delete partial file
          reject(err);
        });
      })
      .on("error", reject);
  });
}

/**
 * Main function
 */
async function main() {
  console.log("🚀 OneSignal SDK Update Script");
  console.log("================================\n");

  // Create output directory if it doesn't exist
  if (!fs.existsSync(OUTPUT_DIR)) {
    console.log(`📁 Creating directory: ${OUTPUT_DIR}`);
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Download all SDK files
  try {
    for (const filename of FILES_TO_DOWNLOAD) {
      const url = `${SDK_BASE_URL}/${filename}`;
      const outputPath = path.join(OUTPUT_DIR, filename);
      await downloadFile(url, outputPath);
    }

    console.log("\n✅ OneSignal SDK files updated successfully!");
    console.log(`📂 Location: ${OUTPUT_DIR}`);
    console.log("\n📝 Files updated:");
    FILES_TO_DOWNLOAD.forEach((file) => console.log(`   - ${file}`));

    // Create custom loader that references self-hosted ES6 file
    console.log("\n📝 Creating custom loader...");
    const loaderContent = `/**
 * OneSignal SDK Loader (Self-Hosted)
 * Modified to load from self-hosted files instead of CDN
 * This prevents ad-blocker issues (ERR_BLOCKED_BY_CLIENT)
 */
!function(){"use strict";
  "undefined"!=typeof PushSubscriptionOptions&&PushSubscriptionOptions.prototype.hasOwnProperty("applicationServerKey")||void 0!==window.safari&&void 0!==window.safari.pushNotification?
  function(){
    const n=document.createElement("script");
    // Load from self-hosted ES6 file instead of CDN
    n.src="/onesignal-sdk/OneSignalSDK.page.es6.js",
    n.defer=!0,
    document.head.appendChild(n)
  }():
  function(){
    let n="Incompatible browser.";
    "Apple Computer, Inc."===navigator.vendor&&navigator.maxTouchPoints>0&&(n+=" Try these steps: https://tinyurl.com/bdh2j9f7"),
    console.info(n)
  }()
}();
`;
    const loaderPath = path.join(OUTPUT_DIR, "OneSignalSDK.page.js");
    fs.writeFileSync(loaderPath, loaderContent);
    console.log("   ✅ Created OneSignalSDK.page.js (custom loader)");

    // Add version info
    const versionFile = path.join(OUTPUT_DIR, "VERSION.txt");
    const versionInfo = `OneSignal SDK ${SDK_VERSION}\nUpdated: ${new Date().toISOString()}\n`;
    fs.writeFileSync(versionFile, versionInfo);
    console.log(
      "\n💡 Tip: Restart your development server to use the updated SDK"
    );
  } catch (error) {
    console.error("\n❌ Update failed:", error.message);
    process.exit(1);
  }
}

// Run the script
main();
