#!/usr/bin/env node

/**
 * Error and Warning Fix Script
 * This script identifies and helps fix common errors and warnings in the project
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Scanning project for errors and warnings...\n');

const issues = {
  consoleLog: [],
  consoleWarn: [],
  consoleError: [],
  deprecatedAPIs: [],
  missingErrorHandling: [],
};

// Directories to scan
const dirsToScan = [
  'app',
  'components',
  'lib',
  'hooks',
  'stores',
];

// Directories to skip
const skipDirs = ['node_modules', '.next', 'build', 'dist'];

function scanFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    lines.forEach((line, index) => {
      const lineNum = index + 1;
      
      // Check for console.log (should use logger in production)
      if (line.match(/console\.log\(/)) {
        issues.consoleLog.push({
          file: filePath,
          line: lineNum,
          content: line.trim(),
        });
      }

      // Check for console.warn
      if (line.match(/console\.warn\(/)) {
        issues.consoleWarn.push({
          file: filePath,
          line: lineNum,
          content: line.trim(),
        });
      }

      // Check for console.error without proper error handling
      if (line.match(/console\.error\(/) && !line.match(/try|catch/)) {
        issues.consoleError.push({
          file: filePath,
          line: lineNum,
          content: line.trim(),
        });
      }

      // Check for deprecated Next.js APIs
      if (line.match(/getInitialProps|next\/image|next\/link.*legacyBehavior/)) {
        issues.deprecatedAPIs.push({
          file: filePath,
          line: lineNum,
          content: line.trim(),
        });
      }

      // Check for async functions without try-catch
      if (line.match(/async\s+function/) || line.match(/async\s+\(/)) {
        const functionContent = content.substring(content.indexOf(line));
        if (!functionContent.substring(0, 500).match(/try\s*{/)) {
          issues.missingErrorHandling.push({
            file: filePath,
            line: lineNum,
            content: line.trim(),
          });
        }
      }
    });
  } catch (error) {
    console.error(`Error scanning ${filePath}:`, error.message);
  }
}

function scanDirectory(dir) {
  try {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        if (!skipDirs.includes(file)) {
          scanDirectory(filePath);
        }
      } else if (file.match(/\.(js|jsx|ts|tsx)$/)) {
        scanFile(filePath);
      }
    });
  } catch (error) {
    console.error(`Error scanning directory ${dir}:`, error.message);
  }
}

// Scan all specified directories
dirsToScan.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  if (fs.existsSync(fullPath)) {
    scanDirectory(fullPath);
  }
});

// Report findings
console.log('📊 Scan Results:\n');
console.log('================\n');

console.log(`📝 console.log statements: ${issues.consoleLog.length}`);
if (issues.consoleLog.length > 0 && issues.consoleLog.length <= 10) {
  issues.consoleLog.forEach(issue => {
    console.log(`  - ${issue.file}:${issue.line}`);
  });
} else if (issues.consoleLog.length > 10) {
  console.log(`  (Too many to list - found in ${new Set(issues.consoleLog.map(i => i.file)).size} files)`);
}

console.log(`\n⚠️  console.warn statements: ${issues.consoleWarn.length}`);
if (issues.consoleWarn.length > 0 && issues.consoleWarn.length <= 10) {
  issues.consoleWarn.forEach(issue => {
    console.log(`  - ${issue.file}:${issue.line}`);
  });
}

console.log(`\n❌ console.error statements: ${issues.consoleError.length}`);
if (issues.consoleError.length > 0 && issues.consoleError.length <= 10) {
  issues.consoleError.forEach(issue => {
    console.log(`  - ${issue.file}:${issue.line}`);
  });
}

console.log(`\n🔄 Deprecated APIs: ${issues.deprecatedAPIs.length}`);
if (issues.deprecatedAPIs.length > 0) {
  issues.deprecatedAPIs.forEach(issue => {
    console.log(`  - ${issue.file}:${issue.line}: ${issue.content.substring(0, 60)}...`);
  });
}

console.log(`\n🚨 Missing error handling: ${issues.missingErrorHandling.length}`);
if (issues.missingErrorHandling.length > 0 && issues.missingErrorHandling.length <= 5) {
  issues.missingErrorHandling.forEach(issue => {
    console.log(`  - ${issue.file}:${issue.line}`);
  });
} else if (issues.missingErrorHandling.length > 5) {
  console.log(`  (Found in ${new Set(issues.missingErrorHandling.map(i => i.file)).size} files)`);
}

console.log('\n================');
console.log('\n💡 Recommendations:\n');
console.log('1. Replace console.log with proper logging (winston/pino)');
console.log('2. Ensure all console.error calls are within try-catch blocks');
console.log('3. Update deprecated Next.js APIs');
console.log('4. Add try-catch blocks to async functions');
console.log('5. Run: npm run lint -- --fix (to auto-fix some issues)');

// Save detailed report
const report = {
  timestamp: new Date().toISOString(),
  summary: {
    consoleLog: issues.consoleLog.length,
    consoleWarn: issues.consoleWarn.length,
    consoleError: issues.consoleError.length,
    deprecatedAPIs: issues.deprecatedAPIs.length,
    missingErrorHandling: issues.missingErrorHandling.length,
  },
  details: issues,
};

fs.writeFileSync(
  path.join(process.cwd(), 'error-scan-report.json'),
  JSON.stringify(report, null, 2)
);

console.log('\n📄 Detailed report saved to: error-scan-report.json\n');
