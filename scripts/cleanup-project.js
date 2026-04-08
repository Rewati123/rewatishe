#!/usr/bin/env node

/**
 * Project Cleanup Script
 * Identifies and removes unwanted files, folders, and code
 */

const fs = require('fs');
const path = require('path');

const DRY_RUN = !process.argv.includes('--confirm');

console.log('🧹 Project Cleanup Script\n');
console.log('========================\n');

if (DRY_RUN) {
  console.log('⚠️  DRY RUN MODE - No files will be deleted');
  console.log('Run with --confirm to actually delete files\n');
} else {
  console.log('⚠️  DELETE MODE - Files will be permanently removed!\n');
}

const itemsToRemove = {
  // Temporary and cache files
  tempFiles: [],
  
  // Log files (keep recent, remove old)
  logFiles: [],
  
  // Old/backup files
  oldFiles: [],
  
  // Duplicate documentation
  duplicateDocs: [],
  
  // Unused scripts
  unusedScripts: [],
  
  // Empty folders
  emptyFolders: [],
};

// Files to definitely remove
const REMOVE_PATTERNS = [
  // Temporary files
  '*.log',
  '*.bak',
  '*.tmp',
  '*~',
  '.DS_Store',
  
  // Debug files
  'debug*.js',
  '*debug*.log',
  
  // Backup files
  '*.backup',
  '*old.js',
  '*old.jsx',
];

// Root level files to review
const rootFiles = [
  'add-profile-columns.js',
  'apply-enhanced-posts.js',
  'apply-performance-indexes.sql',
  'fix-400-errors-direct.js',
  'fix-400-errors.js',
  'fix-runtime-errors.js',
  'fix-user-creation-error.sql',
];

// Documentation files to potentially consolidate
const docFiles = [
  './AUTHENTICATION_PERFORMANCE_FIX.md',
  './DEBUG_PROFILE_MODAL.md',
  './LIVENESS_DETECTION_IMPROVEMENTS.md',
  './NOTIFICATION_ERROR_FIX.md',
  './README-PERFORMANCE.md',
  './SOLUTION_GUIDE.md',
];

console.log('🔍 Scanning for unwanted files...\n');

// 1. Log files in logs/ directory
try {
  const logFiles = fs.readdirSync('./logs');
  logFiles.forEach(file => {
    const filePath = path.join('./logs', file);
    const stats = fs.statSync(filePath);
    
    // Remove empty log files
    if (stats.size === 0) {
      itemsToRemove.logFiles.push({
        path: filePath,
        reason: 'Empty log file',
        size: 0
      });
    }
    
    // Remove audit JSON files
    if (file.endsWith('-audit.json')) {
      itemsToRemove.logFiles.push({
        path: filePath,
        reason: 'Winston audit file (not needed)',
        size: stats.size
      });
    }
  });
} catch (e) {
  console.log('⚠️  Logs directory not accessible');
}

// 2. Root level fix scripts (one-time use)
rootFiles.forEach(file => {
  if (fs.existsSync(file)) {
    const stats = fs.statSync(file);
    itemsToRemove.oldFiles.push({
      path: file,
      reason: 'One-time fix script (should be in scripts/)',
      size: stats.size
    });
  }
});

// 3. Duplicate/old documentation
docFiles.forEach(file => {
  if (fs.existsSync(file)) {
    const stats = fs.statSync(file);
    itemsToRemove.duplicateDocs.push({
      path: file,
      reason: 'Old documentation (consolidated into ERROR_FIX_GUIDE.md)',
      size: stats.size
    });
  }
});

// 4. Test/debug files
const testDebugFiles = [
  './scripts/test-notification-service.js',
  './lib/utils/auth-debugger.js',
];

testDebugFiles.forEach(file => {
  if (fs.existsSync(file)) {
    const stats = fs.statSync(file);
    itemsToRemove.unusedScripts.push({
      path: file,
      reason: 'Test/debug file',
      size: stats.size
    });
  }
});

// 5. Check for .next build files (should be in .gitignore)
if (fs.existsSync('.next')) {
  console.log('⚠️  .next directory exists (130MB) - run npm run build to clean');
}

// Display findings
console.log('📊 Cleanup Summary:\n');
console.log('==================\n');

let totalSize = 0;

if (itemsToRemove.logFiles.length > 0) {
  console.log(`📋 Log Files (${itemsToRemove.logFiles.length}):`);
  itemsToRemove.logFiles.forEach(item => {
    console.log(`  • ${item.path} (${item.size} bytes) - ${item.reason}`);
    totalSize += item.size;
  });
  console.log();
}

if (itemsToRemove.oldFiles.length > 0) {
  console.log(`🗑️  Old Fix Scripts (${itemsToRemove.oldFiles.length}):`);
  itemsToRemove.oldFiles.forEach(item => {
    console.log(`  • ${item.path} (${(item.size / 1024).toFixed(1)}KB) - ${item.reason}`);
    totalSize += item.size;
  });
  console.log();
}

if (itemsToRemove.duplicateDocs.length > 0) {
  console.log(`📄 Duplicate Documentation (${itemsToRemove.duplicateDocs.length}):`);
  itemsToRemove.duplicateDocs.forEach(item => {
    console.log(`  • ${item.path} (${(item.size / 1024).toFixed(1)}KB) - ${item.reason}`);
    totalSize += item.size;
  });
  console.log();
}

if (itemsToRemove.unusedScripts.length > 0) {
  console.log(`🧪 Test/Debug Files (${itemsToRemove.unusedScripts.length}):`);
  itemsToRemove.unusedScripts.forEach(item => {
    console.log(`  • ${item.path} (${(item.size / 1024).toFixed(1)}KB) - ${item.reason}`);
    totalSize += item.size;
  });
  console.log();
}

console.log('==================\n');
console.log(`💾 Total space to free: ${(totalSize / 1024).toFixed(2)}KB\n`);

// Perform cleanup if confirmed
if (!DRY_RUN) {
  console.log('🗑️  Removing files...\n');
  
  let removed = 0;
  const allItems = [
    ...itemsToRemove.logFiles,
    ...itemsToRemove.oldFiles,
    ...itemsToRemove.duplicateDocs,
    ...itemsToRemove.unusedScripts,
  ];
  
  allItems.forEach(item => {
    try {
      fs.unlinkSync(item.path);
      console.log(`✓ Removed: ${item.path}`);
      removed++;
    } catch (e) {
      console.log(`✗ Failed to remove: ${item.path} - ${e.message}`);
    }
  });
  
  console.log(`\n✅ Cleanup complete! Removed ${removed} files.\n`);
} else {
  console.log('💡 To perform cleanup, run: node scripts/cleanup-project.js --confirm\n');
}

// Additional recommendations
console.log('📝 Additional Recommendations:\n');
console.log('1. Move root-level fix scripts to scripts/ folder');
console.log('2. Consolidate documentation into docs/ folder');
console.log('3. Add these to .gitignore if not already:');
console.log('   - logs/*.log');
console.log('   - logs/*.json');
console.log('   - *.bak');
console.log('   - *.tmp');
console.log('4. Run: npm run build to clean .next directory');
console.log('5. Run: npm prune to remove unused node_modules\n');

// Create .gitignore additions if needed
if (fs.existsSync('.gitignore')) {
  const gitignore = fs.readFileSync('.gitignore', 'utf-8');
  const additions = [];
  
  if (!gitignore.includes('logs/*.log')) additions.push('logs/*.log');
  if (!gitignore.includes('logs/*.json')) additions.push('logs/*.json');
  if (!gitignore.includes('*.bak')) additions.push('*.bak');
  if (!gitignore.includes('*.tmp')) additions.push('*.tmp');
  if (!gitignore.includes('.DS_Store')) additions.push('.DS_Store');
  
  if (additions.length > 0 && !DRY_RUN) {
    fs.appendFileSync('.gitignore', '\n# Auto-added by cleanup script\n' + additions.join('\n') + '\n');
    console.log('✅ Updated .gitignore with cleanup patterns\n');
  } else if (additions.length > 0) {
    console.log('⚠️  Would add to .gitignore:', additions.join(', '), '\n');
  }
}
