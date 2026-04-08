#!/usr/bin/env node

/**
 * Migration Script: Replace JavaScript alerts and window.location with Next.js patterns
 * 
 * This script systematically replaces:
 * 1. alert() calls with toast notifications (using sonner)
 * 2. window.location usage with Next.js router.push
 * 3. window.confirm with proper modal dialogs
 * 
 * Run with: node scripts/migrate-alerts-and-navigation.js
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// File extensions to process
const EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx'];

// Directories to process
const DIRECTORIES = [
  'app',
  'components', 
  'lib',
  'stores',
  'hooks'
];

// Patterns to replace
const REPLACEMENTS = [
  // Alert replacements
  {
    pattern: /alert\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
    replacement: 'toast.error("$1")',
    description: 'Replace alert() with toast.error()'
  },
  {
    pattern: /alert\s*\(\s*([^)]+)\s*\)/g,
    replacement: 'toast.error($1)',
    description: 'Replace alert() with toast.error()'
  },
  
  // Window location replacements
  {
    pattern: /window\.location\.href\s*=\s*['"`]([^'"`]+)['"`]/g,
    replacement: 'router.push("$1")',
    description: 'Replace window.location.href with router.push()'
  },
  {
    pattern: /window\.location\.assign\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
    replacement: 'router.push("$1")',
    description: 'Replace window.location.assign() with router.push()'
  },
  {
    pattern: /window\.location\.replace\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
    replacement: 'router.replace("$1")',
    description: 'Replace window.location.replace() with router.replace()'
  },
  {
    pattern: /window\.location\.reload\s*\(\s*\)/g,
    replacement: 'router.refresh()',
    description: 'Replace window.location.reload() with router.refresh()'
  },
  
  // Confirm replacements (basic - needs manual review)
  {
    pattern: /window\.confirm\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
    replacement: '/* TODO: Replace with proper confirmation dialog */ confirm("$1")',
    description: 'Mark window.confirm() for manual replacement'
  }
];

// Required imports to add
const REQUIRED_IMPORTS = {
  toast: 'import { toast } from "sonner"',
  router: 'import { useRouter } from "next/navigation"'
};

/**
 * Check if file needs toast import
 */
function needsToastImport(content) {
  return content.includes('toast.') && !content.includes('import { toast }') && !content.includes('from "sonner"');
}

/**
 * Check if file needs router import
 */
function needsRouterImport(content) {
  return content.includes('router.') && !content.includes('useRouter') && !content.includes('next/navigation');
}

/**
 * Add required imports to file content
 */
function addRequiredImports(content, filePath) {
  let updatedContent = content;
  const lines = content.split('\n');
  let lastImportIndex = -1;
  
  // Find last import statement
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ') || lines[i].trim().startsWith('const ') && lines[i].includes('require(')) {
      lastImportIndex = i;
    }
  }
  
  const importsToAdd = [];
  
  if (needsToastImport(updatedContent)) {
    importsToAdd.push(REQUIRED_IMPORTS.toast);
  }
  
  if (needsRouterImport(updatedContent)) {
    importsToAdd.push(REQUIRED_IMPORTS.router);
  }
  
  if (importsToAdd.length > 0 && lastImportIndex >= 0) {
    const beforeImports = lines.slice(0, lastImportIndex + 1);
    const afterImports = lines.slice(lastImportIndex + 1);
    
    updatedContent = [
      ...beforeImports,
      ...importsToAdd,
      ...afterImports
    ].join('\n');
  }
  
  return updatedContent;
}

/**
 * Process a single file
 */
function processFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    let updatedContent = content;
    let hasChanges = false;
    const appliedReplacements = [];
    
    // Apply each replacement pattern
    for (const replacement of REPLACEMENTS) {
      const matches = content.match(replacement.pattern);
      if (matches) {
        updatedContent = updatedContent.replace(replacement.pattern, replacement.replacement);
        hasChanges = true;
        appliedReplacements.push({
          description: replacement.description,
          count: matches.length
        });
      }
    }
    
    // Add required imports if changes were made
    if (hasChanges) {
      updatedContent = addRequiredImports(updatedContent, filePath);
    }
    
    // Write back if changes were made
    if (hasChanges && updatedContent !== content) {
      fs.writeFileSync(filePath, updatedContent, 'utf8');
      console.log(`✅ Updated: ${filePath}`);
      appliedReplacements.forEach(r => {
        console.log(`   - ${r.description} (${r.count} occurrences)`);
      });
    }
    
    return hasChanges;
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

/**
 * Recursively find all files in directory
 */
function findFiles(dir, files = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'node_modules') {
      findFiles(fullPath, files);
    } else if (entry.isFile() && EXTENSIONS.some(ext => entry.name.endsWith(ext))) {
      files.push(fullPath);
    }
  }
  
  return files;
}

/**
 * Main migration function
 */
function main() {
  console.log('🚀 Starting migration: Replacing alerts and navigation...\n');
  
  let totalFiles = 0;
  let updatedFiles = 0;
  
  for (const directory of DIRECTORIES) {
    if (!fs.existsSync(directory)) {
      console.log(`⚠️  Directory ${directory} not found, skipping...`);
      continue;
    }
    
    console.log(`📁 Processing directory: ${directory}`);
    const files = findFiles(directory);
    
    for (const file of files) {
      totalFiles++;
      if (processFile(file)) {
        updatedFiles++;
      }
    }
  }
  
  console.log('\n📊 Migration Summary:');
  console.log(`   Total files processed: ${totalFiles}`);
  console.log(`   Files updated: ${updatedFiles}`);
  console.log(`   Files unchanged: ${totalFiles - updatedFiles}`);
  
  if (updatedFiles > 0) {
    console.log('\n✨ Migration completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Review the changes with git diff');
    console.log('   2. Test the application to ensure all functionality works');
    console.log('   3. Update any remaining window.confirm() calls manually');
    console.log('   4. Add router hooks to components that need them');
  } else {
    console.log('\n🎉 No files needed updates - migration already complete!');
  }
}

// Run if called directly
if (require.main === module) {
  main();
}

module.exports = { processFile, main };
