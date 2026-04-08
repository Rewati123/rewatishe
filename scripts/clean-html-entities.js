/**
 * Script to clean HTML entities from posts content in Supabase
 * This will decode HTML entities that are showing as source code instead of rendering properly
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing Supabase configuration')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

/**
 * Decode HTML entities safely
 */
function decodeHtmlEntities(text) {
  if (!text) return '';
  
  const entities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#x27;': "'",
    '&nbsp;': ' ',
    '&apos;': "'",
    '&#x2F;': '/',
    '&#x60;': '`',
    '&#x3D;': '='
  };
  
  let decoded = text;
  
  // Replace common entities
  Object.entries(entities).forEach(([entity, char]) => {
    decoded = decoded.replace(new RegExp(entity, 'g'), char);
  });
  
  // Handle numeric entities
  decoded = decoded.replace(/&#(\d+);/g, (match, dec) => {
    return String.fromCharCode(dec);
  });
  
  // Handle hex entities
  decoded = decoded.replace(/&#x([0-9a-f]+);/gi, (match, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });
  
  return decoded;
}

async function cleanPostsContent() {
  console.log('🔍 Finding posts with HTML entities...')
  
  try {
    // Find posts with HTML entities
    const { data: posts, error } = await supabase
      .from('posts')
      .select('id, content, event_description')
      .or('content.like.%&amp;%,content.like.%&lt;%,content.like.%&gt;%,content.like.%&quot;%,event_description.like.%&amp;%,event_description.like.%&lt;%,event_description.like.%&gt;%,event_description.like.%&quot;%')
      .limit(100)

    if (error) {
      console.error('Error fetching posts:', error)
      return
    }

    console.log(`📝 Found ${posts.length} posts with HTML entities`)

    let updatedCount = 0

    for (const post of posts) {
      let hasChanges = false
      const updates = {}

      // Clean content
      if (post.content && (post.content.includes('&amp;') || post.content.includes('&lt;') || post.content.includes('&gt;') || post.content.includes('&quot;'))) {
        const cleanedContent = decodeHtmlEntities(post.content)
        if (cleanedContent !== post.content) {
          updates.content = cleanedContent
          hasChanges = true
          console.log(`🧹 Cleaning content for post ${post.id}`)
        }
      }

      // Clean event_description
      if (post.event_description && (post.event_description.includes('&amp;') || post.event_description.includes('&lt;') || post.event_description.includes('&gt;') || post.event_description.includes('&quot;'))) {
        const cleanedDescription = decodeHtmlEntities(post.event_description)
        if (cleanedDescription !== post.event_description) {
          updates.event_description = cleanedDescription
          hasChanges = true
          console.log(`🧹 Cleaning event_description for post ${post.id}`)
        }
      }

      // Update if there are changes
      if (hasChanges) {
        const { error: updateError } = await supabase
          .from('posts')
          .update(updates)
          .eq('id', post.id)

        if (updateError) {
          console.error(`❌ Error updating post ${post.id}:`, updateError)
        } else {
          updatedCount++
          console.log(`✅ Updated post ${post.id}`)
        }
      }
    }

    console.log(`\n🎉 Cleanup complete! Updated ${updatedCount} posts`)

  } catch (error) {
    console.error('❌ Error during cleanup:', error)
  }
}

// Run the cleanup
cleanPostsContent()
