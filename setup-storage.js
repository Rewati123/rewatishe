const { createClient } = require('@supabase/supabase-js')
require('dotenv').config()

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

async function setupStorage() {
  console.log('🗄️ Setting up storage buckets...')

  // Define all required buckets
  const buckets = [
    {
      name: 'post-media',
      config: {
        public: true,
        allowedMimeTypes: ['image/*', 'video/*'],
        fileSizeLimit: 50 * 1024 * 1024 // 50MB
      }
    },
    {
      name: 'user-avatars',
      config: {
        public: true,
        allowedMimeTypes: ['image/*'],
        fileSizeLimit: 5 * 1024 * 1024 // 5MB
      }
    },
    {
      name: 'listing-images',
      config: {
        public: true,
        allowedMimeTypes: ['image/*'],
        fileSizeLimit: 10 * 1024 * 1024 // 10MB
      }
    },
    {
      name: 'shop-images',
      config: {
        public: true,
        allowedMimeTypes: ['image/*'],
        fileSizeLimit: 10 * 1024 * 1024 // 10MB
      }
    }
  ]

  try {
    for (const bucket of buckets) {
      const { data, error } = await supabase.storage.createBucket(bucket.name, bucket.config)

      if (error && !error.message.includes('already exists')) {
        console.error(`❌ Error creating ${bucket.name} bucket:`, error.message)
      } else {
        console.log(`✅ ${bucket.name} bucket ready`)
      }
    }

    // Test bucket access
    const { error: policyError } = await supabase.storage
      .from('post-media')
      .createSignedUrl('test', 60)

    console.log('✅ Storage setup complete!')

  } catch (error) {
    console.error('❌ Error setting up storage:', error.message)
  }
}

setupStorage()
