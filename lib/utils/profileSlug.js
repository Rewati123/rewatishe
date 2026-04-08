// lib/utils/profileSlug.js
import { supabase } from "@/lib/supabase";

// Generate slug from full name with optional serial number
export function generateProfileSlug(fullName, serialNumber = 0) {
  if (!fullName) return '';
  
  const baseSlug = fullName
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')          // Replace spaces with hyphens
    .replace(/[^a-z0-9-]/g, '')    // Remove special characters
    .replace(/-+/g, '-')           // Replace multiple hyphens with single
    .replace(/^-|-$/g, '');        // Remove leading/trailing hyphens
  
  // Agar serial number 0 se bada hai toh add karo
  if (serialNumber > 0) {
    return `${baseSlug}-${serialNumber}`;
  }
  
  return baseSlug;
}

// Extract serial number from slug (like "ritu-singh-1" -> 1)
export function getSerialNumberFromSlug(slug) {
  if (!slug) return 0;
  
  const parts = slug.split('-');
  const lastPart = parts[parts.length - 1];
  
  // Check if last part is a number
  if (/^\d+$/.test(lastPart)) {
    return parseInt(lastPart, 10);
  }
  
  return 0;
}

// Extract base name without serial number
export function getBaseSlug(slug) {
  if (!slug) return '';
  
  const parts = slug.split('-');
  const lastPart = parts[parts.length - 1];
  
  // Check if last part is a number
  if (/^\d+$/.test(lastPart)) {
    return parts.slice(0, -1).join('-');
  }
  
  return slug;
}

// Convert slug to full name
export function slugToFullName(slug) {
  if (!slug) return '';
  
  const baseSlug = getBaseSlug(slug);
  
  return baseSlug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Check if string is UUID
export function isUuid(str) {
  if (!str) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
}

// Get correct slug for a user (with proper serial number)
export async function getCorrectSlugForUser(fullName, userId) {
  if (!fullName || !userId) return '';
  
  try {
    // Find all users with same name, ordered by creation date
    const { data: usersWithSameName, error } = await supabase
      .from('profiles')
      .select('id, full_name, created_at')
      .ilike('full_name', fullName)
      .order('created_at', { ascending: true });

    if (error) throw error;

    if (usersWithSameName && usersWithSameName.length > 0) {
      // Find user's position (0-based index)
      const userIndex = usersWithSameName.findIndex(user => user.id === userId);
      
      if (userIndex >= 0) {
        // First user: no number, others: index as serial number (1, 2, 3...)
        const serialNumber = userIndex; // 0, 1, 2...
        return generateProfileSlug(fullName, serialNumber);
      }
    }
    
    return generateProfileSlug(fullName);
  } catch (error) {
    console.error("Error getting correct slug:", error);
    return generateProfileSlug(fullName);
  }
}

// Get user ID from slug (like "ritu-singh-1" -> user ID)
export async function getUserIdFromSlug(slug) {
  if (!slug) return null;
  
  try {
    const serialNumber = getSerialNumberFromSlug(slug);
    const baseSlug = getBaseSlug(slug);
    const fullName = slugToFullName(baseSlug);
    
    console.log(`🔍 Looking for: ${fullName} with serial: ${serialNumber}`);
    
    // TRY 1: Exact match with ilike
    let { data: usersByName, error } = await supabase
      .from('profiles')
      .select('id, full_name, created_at')
      .ilike('full_name', fullName)
      .order('created_at', { ascending: true });

    if (error) throw error;

    // TRY 2: If no results, try case-insensitive with spaces normalized
    if (!usersByName || usersByName.length === 0) {
      console.log('⚠️ Exact match failed, trying flexible search...');
      
      // Split name into parts and search for each part
      const nameParts = fullName.toLowerCase().split(' ');
      
      // Build query that matches all parts
      let query = supabase
        .from('profiles')
        .select('id, full_name, created_at')
        .order('created_at', { ascending: true });
      
      nameParts.forEach(part => {
        query = query.ilike('full_name', `%${part}%`);
      });
      
      const { data: flexibleResults } = await query;
      usersByName = flexibleResults;
    }

    // TRY 3: If still no results, try with first name only
    if (!usersByName || usersByName.length === 0) {
      console.log('⚠️ Flexible search failed, trying first name only...');
      
      const firstName = fullName.split(' ')[0];
      const { data: firstNameResults } = await supabase
        .from('profiles')
        .select('id, full_name, created_at')
        .ilike('full_name', `${firstName}%`)
        .order('created_at', { ascending: true });
      
      usersByName = firstNameResults;
    }

    console.log(`✅ Found ${usersByName?.length || 0} users`);
    
    if (usersByName && usersByName.length > 0) {
      // Log found users
      usersByName.forEach((user, i) => {
        console.log(`👤 User ${i}: ${user.full_name} (${user.id})`);
      });
      
    
      if (serialNumber === 0) {
       
        return usersByName[0].id;
      } else if (serialNumber > 0 && serialNumber < usersByName.length) {
        // User with number in URL (serialNumber 1 = second user)
        return usersByName[serialNumber].id;
      } else if (serialNumber >= usersByName.length) {
        // If serial number is too high, return the last user
        console.log(`⚠️ Serial ${serialNumber} too high, returning last user`);
        return usersByName[usersByName.length - 1].id;
      }
    }
    
    return null;
  } catch (error) {
    console.error("Error getting user ID from slug:", error);
    return null;
  }
}