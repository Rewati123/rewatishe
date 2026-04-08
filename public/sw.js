/**
 * Service Worker for Background Caching and Instant Loading
 */

const CACHE_NAME = 'sheconomy-v1';
const STATIC_CACHE = 'static-v1';
const DYNAMIC_CACHE = 'dynamic-v1';

// Static assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/placeholder.svg',
  '/banner1.jfif',
  '/banner2.jfif', 
  '/banner3.jfif',
  '/_next/static/css/app/layout.css',
  '/_next/static/chunks/webpack.js',
  '/_next/static/chunks/main.js'
];

// API routes to cache
// Note: Direct Supabase API caching removed - requires CORS configuration
const API_CACHE_PATTERNS = [
  /\/api\/categories/,
  /\/api\/slides/,
  /\/api\/shops/,
  /\/api\/listings/
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('SW: Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .catch(err => console.log('SW: Failed to cache static assets', err))
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => {
        return Promise.all(
          keys.map(key => {
            if (key !== STATIC_CACHE && key !== DYNAMIC_CACHE) {
              console.log('SW: Deleting old cache', key);
              return caches.delete(key);
            }
          })
        );
      })
  );
  self.clients.claim();
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Handle different types of requests
  if (request.url.includes('/_next/static/')) {
    // Static assets - cache first
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  } else if (API_CACHE_PATTERNS.some(pattern => pattern.test(request.url))) {
    // API requests - network first with cache fallback
    event.respondWith(networkFirstWithCache(request));
  } else if (request.url.includes('/api/')) {
    // Other API requests - network only
    event.respondWith(fetch(request));
  } else {
    // Pages - stale while revalidate
    event.respondWith(staleWhileRevalidate(request));
  }
});

/**
 * Cache first strategy - for static assets
 */
async function cacheFirst(request, cacheName = STATIC_CACHE) {
  try {
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (error) {
    console.log('SW: Cache first failed', error);
    return new Response('Offline', { status: 503 });
  }
}

/**
 * Network first with cache fallback - for API data
 */
async function networkFirstWithCache(request) {
  try {
    // Try network first
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // Cache successful response
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
    
    throw new Error('Network response not ok');
  } catch (error) {
    // Fallback to cache
    const cache = await caches.open(DYNAMIC_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Return minimal error response
    return new Response(
      JSON.stringify({ data: [], error: 'Offline' }),
      { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

/**
 * Stale while revalidate - for pages
 */
async function staleWhileRevalidate(request) {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    const cachedResponse = await cache.match(request);
    
    // Always try to fetch from network in the background
    const networkFetch = fetch(request).then(response => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    });
    
    // Return cached response immediately if available
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Otherwise wait for network
    return await networkFetch;
  } catch (error) {
    // Fallback to cache
    const cache = await caches.open(DYNAMIC_CACHE);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      return cachedResponse;
    }
    
    return new Response('Offline', { status: 503 });
  }
}

// Background sync for cache updates
self.addEventListener('sync', (event) => {
  if (event.tag === 'cache-update') {
    event.waitUntil(updateCaches());
  }
});

/**
 * Update caches in background
 */
async function updateCaches() {
  try {
    const cache = await caches.open(DYNAMIC_CACHE);
    
    // Update critical data via your API routes (not direct Supabase calls)
    // Direct Supabase URLs would require CORS configuration
    const criticalUrls = [
      // Add your internal API routes here if needed
      // Example: '/api/categories', '/api/slides', etc.
    ];
    
    await Promise.allSettled(
      criticalUrls.map(async (url) => {
        try {
          const response = await fetch(url);
          if (response.ok) {
            await cache.put(url, response);
          }
        } catch (error) {
          console.log('SW: Failed to update cache for', url, error);
        }
      })
    );
  } catch (error) {
    console.log('SW: Background cache update failed', error);
  }
}
