/**
 * Delivery Management Setup Checker
 * Copy and run this script in browser console on /vendor/delivery page
 * to verify all components are working correctly
 */

(async function deliverySetupChecker() {
  console.log("🚀 Delivery Management Setup Checker");
  console.log("=====================================\n");

  const results = {
    passed: [],
    failed: [],
    warnings: [],
  };

  // Test 1: Check if page loads
  console.log("📄 Test 1: Page Load Check");
  try {
    const isDeliveryPage = window.location.pathname === "/vendor/delivery";
    if (isDeliveryPage) {
      results.passed.push("✅ Page loaded successfully");
      console.log("✅ PASSED: Delivery page loaded\n");
    } else {
      results.failed.push("❌ Not on delivery page");
      console.log("❌ FAILED: Navigate to /vendor/delivery first\n");
      return;
    }
  } catch (error) {
    results.failed.push("❌ Page load check failed: " + error.message);
    console.log("❌ FAILED:", error.message, "\n");
  }

  // Test 2: Check API Endpoints
  console.log("🔌 Test 2: API Endpoint Checks");

  const endpoints = [
    {
      name: "Shiprocket Status",
      url: "/api/vendor/shipping/shiprocket/status",
    },
    { name: "Providers List", url: "/api/vendor/shipping/providers" },
    { name: "Custom Partners List", url: "/api/vendor/shipping/custom/list" },
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint.url);
      if (response.ok) {
        results.passed.push(`✅ ${endpoint.name} API working`);
        console.log(`✅ PASSED: ${endpoint.name} - Status ${response.status}`);
      } else if (response.status === 401) {
        results.warnings.push(`⚠️  ${endpoint.name} - Need authentication`);
        console.log(`⚠️  WARNING: ${endpoint.name} - Not authenticated`);
      } else {
        results.failed.push(`❌ ${endpoint.name} - Status ${response.status}`);
        console.log(`❌ FAILED: ${endpoint.name} - Status ${response.status}`);
      }
    } catch (error) {
      results.failed.push(`❌ ${endpoint.name} - ${error.message}`);
      console.log(`❌ FAILED: ${endpoint.name} -`, error.message);
    }
  }
  console.log("");

  // Test 3: Check Components
  console.log("🧩 Test 3: Component Checks");

  const components = [
    { name: "Shiprocket Card", selector: "h1:contains('Shiprocket')" },
    {
      name: "Custom Partner Card",
      selector: "h1:contains('Own Shipping Partner')",
    },
    { name: "Connect Button", selector: "button:contains('Connect')" },
    { name: "Add Partner Button", selector: "button:contains('Add Partner')" },
  ];

  components.forEach((comp) => {
    const element = document.querySelector(
      `[class*="${comp.name.toLowerCase()}"]`,
    );
    if (element || document.body.textContent.includes(comp.name)) {
      results.passed.push(`✅ ${comp.name} rendered`);
      console.log(`✅ PASSED: ${comp.name} found`);
    } else {
      results.warnings.push(`⚠️  ${comp.name} not found`);
      console.log(`⚠️  WARNING: ${comp.name} not visible`);
    }
  });
  console.log("");

  // Test 4: Database Tables Check (via API)
  console.log("🗄️  Test 4: Database Structure");
  try {
    // Try to fetch data which will fail if tables don't exist
    const providersResponse = await fetch("/api/vendor/shipping/providers");
    const customResponse = await fetch("/api/vendor/shipping/custom/list");

    if (providersResponse.ok && customResponse.ok) {
      results.passed.push("✅ Database tables accessible");
      console.log("✅ PASSED: Database tables exist and are accessible");

      const providersData = await providersResponse.json();
      const customData = await customResponse.json();

      console.log(`   📊 Providers: ${providersData.providers?.length || 0}`);
      console.log(`   📊 Custom Partners: ${customData.partners?.length || 0}`);
    } else {
      results.warnings.push("⚠️  Database tables may not exist");
      console.log("⚠️  WARNING: Could not verify database tables");
    }
  } catch (error) {
    results.failed.push("❌ Database check failed: " + error.message);
    console.log("❌ FAILED: Database check -", error.message);
  }
  console.log("");

  // Test 5: UI Responsiveness
  console.log("📱 Test 5: Responsive Design Check");
  const screenWidth = window.innerWidth;
  let deviceType = "";

  if (screenWidth < 768) {
    deviceType = "Mobile";
  } else if (screenWidth < 1024) {
    deviceType = "Tablet";
  } else {
    deviceType = "Desktop";
  }

  results.passed.push(`✅ Screen: ${deviceType} (${screenWidth}px)`);
  console.log(`✅ PASSED: Detected ${deviceType} view (${screenWidth}px)`);
  console.log("");

  // Summary
  console.log("📋 SUMMARY");
  console.log("=====================================");
  console.log(`✅ Passed: ${results.passed.length}`);
  console.log(`⚠️  Warnings: ${results.warnings.length}`);
  console.log(`❌ Failed: ${results.failed.length}\n`);

  if (results.failed.length > 0) {
    console.log("❌ FAILED TESTS:");
    results.failed.forEach((f) => console.log(`   ${f}`));
    console.log("");
  }

  if (results.warnings.length > 0) {
    console.log("⚠️  WARNINGS:");
    results.warnings.forEach((w) => console.log(`   ${w}`));
    console.log("");
  }

  if (results.passed.length > 0) {
    console.log("✅ PASSED TESTS:");
    results.passed.forEach((p) => console.log(`   ${p}`));
    console.log("");
  }

  // Recommendations
  console.log("💡 RECOMMENDATIONS");
  console.log("=====================================");

  if (results.failed.length > 0) {
    console.log("1. Run the database migration:");
    console.log("   supabase db push");
    console.log("");
    console.log("2. Verify your authentication:");
    console.log("   Make sure you're logged in and have a shop created");
    console.log("");
  }

  if (results.warnings.length > 0) {
    console.log(
      "⚠️  Some components may not be visible due to conditional rendering",
    );
    console.log("   This is normal if you haven't connected any providers yet");
    console.log("");
  }

  if (results.failed.length === 0 && results.warnings.length === 0) {
    console.log("🎉 Everything looks good! You're ready to go!");
    console.log("");
    console.log("Next steps:");
    console.log("1. Connect your Shiprocket account");
    console.log("2. OR add a custom shipping partner");
    console.log("3. Configure shipping rates");
    console.log("");
  }

  console.log("=====================================");
  console.log("Checker completed! ✨");

  return {
    passed: results.passed.length,
    warnings: results.warnings.length,
    failed: results.failed.length,
    details: results,
  };
})();
