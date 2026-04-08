#!/usr/bin/env node

/**
 * Script to identify all modal and dialog components that need responsive updates
 * Usage: node scripts/identify-modals.js
 */

const fs = require('fs');
const path = require('path');

const componentDir = path.join(__dirname, '../components');
const appDir = path.join(__dirname, '../app');

const modalPatterns = [
  /Modal|Dialog|Modal|Popup/i,
  /className=.*fixed.*z-50.*bg-black/i,
  /isOpen|showModal|showDialog|open/i,
];

const excludePatterns = [
  /node_modules/,
  /\.next/,
  /dist/,
];

let modalsFound = [];

function searchDirectory(dir, baseDir = '') {
  try {
    const files = fs.readdirSync(dir);

    files.forEach((file) => {
      const fullPath = path.join(dir, file);
      const relativePath = path.relative(path.join(__dirname, '..'), fullPath);

      // Skip excluded patterns
      if (excludePatterns.some((pattern) => pattern.test(relativePath))) {
        return;
      }

      const stats = fs.statSync(fullPath);

      if (stats.isDirectory()) {
        searchDirectory(fullPath);
      } else if (file.match(/\.(jsx?|tsx?)$/)) {
        try {
          const content = fs.readFileSync(fullPath, 'utf-8');
          const lines = content.split('\n');

          let hasModalPatterns = false;
          let modalName = '';

          // Check for modal/dialog patterns
          modalPatterns.forEach((pattern) => {
            if (pattern.test(content)) {
              hasModalPatterns = true;
            }
          });

          // Extract component name
          const componentNameMatch =
            content.match(/export\s+(?:default\s+)?(?:function|const)\s+(\w+Modal|\w+Dialog)/) ||
            content.match(/function\s+(\w+Modal|\w+Dialog)/) ||
            content.match(/const\s+(\w+Modal|\w+Dialog)/);

          if (hasModalPatterns && componentNameMatch) {
            modalName = componentNameMatch[1];
            const hasUseIsMobile = content.includes('useIsMobile') || content.includes('useResponsiveModal');

            modalsFound.push({
              name: modalName,
              path: relativePath,
              responsive: hasUseIsMobile,
              hasFixedClasses: /fixed\s+inset-0|fixed\s+left-\[50%\]|w-full\s+h-full/.test(content),
            });
          }
        } catch (error) {
          // Skip files that can't be read
        }
      }
    });
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error.message);
  }
}

console.log('🔍 Scanning for modal and dialog components...\n');

searchDirectory(componentDir);
searchDirectory(appDir);

if (modalsFound.length === 0) {
  console.log('❌ No modal components found\n');
  process.exit(0);
}

// Sort by responsive status
const unresponsiveModals = modalsFound.filter((m) => !m.responsive);
const responsiveModals = modalsFound.filter((m) => m.responsive);

console.log(`✅ Found ${modalsFound.length} modal components\n`);

if (responsiveModals.length > 0) {
  console.log(`✓ Already Updated (${responsiveModals.length}):`);
  responsiveModals.forEach((modal) => {
    console.log(`  ✓ ${modal.name.padEnd(40)} ${modal.path}`);
  });
  console.log();
}

if (unresponsiveModals.length > 0) {
  console.log(`⚠️  Need Responsive Update (${unresponsiveModals.length}):`);
  unresponsiveModals.forEach((modal, index) => {
    const icon = index === 0 ? '🔴' : '🟡';
    console.log(`  ${icon} ${modal.name.padEnd(40)} ${modal.path}`);
  });
  console.log();
}

// Summary
console.log('📊 Summary:');
console.log(`   Total Modals: ${modalsFound.length}`);
console.log(`   Updated: ${responsiveModals.length}`);
console.log(`   Need Update: ${unresponsiveModals.length}`);
console.log();

// Implementation steps
console.log('📝 To update a modal, follow these steps:');
console.log('   1. Import useIsMobile hook: import { useIsMobile } from "@/hooks/useMediaQuery"');
console.log('   2. Get mobile state: const isMobile = useIsMobile()');
console.log('   3. Apply responsive classes: className={`${isMobile ? "..." : "..."}`}');
console.log('   4. See docs/RESPONSIVE_MODALS_GUIDE.md for detailed examples');
console.log();

// Exit with error code if there are unresponsive modals
process.exit(unresponsiveModals.length > 0 ? 1 : 0);
