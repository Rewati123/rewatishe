/**
 * Image Optimizer for Instant Loading
 * Handles image preloading, lazy loading, and optimization
 */

class ImageOptimizer {
  constructor() {
    this.preloadCache = new Map();
    this.observerCache = new Map();
    this.loadQueue = new Set();
    this.isProcessing = false;
  }

  /**
   * Initialize image optimization
   */
  init() {
    if (typeof window === 'undefined') return;

    // Set up intersection observer for lazy loading
    this.setupLazyLoading();

    // Preload critical images
    this.preloadCriticalImages();

    // Set up image loading optimization
    this.optimizeImageLoading();
  }

  /**
   * Setup lazy loading with intersection observer
   */
  setupLazyLoading() {
    if (!('IntersectionObserver' in window)) {
      this.fallbackLazyLoading();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.loadImage(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '50px 0px',
        threshold: 0.01
      }
    );

    // Observe all images with data-src
    this.observeImages(observer);

    // Store observer for cleanup
    this.observer = observer;
  }

  /**
   * Observe images for lazy loading
   */
  observeImages(observer) {
    const images = document.querySelectorAll('img[data-src], img[loading="lazy"]');
    images.forEach(img => {
      if (!img.dataset.observed) {
        observer.observe(img);
        img.dataset.observed = 'true';
      }
    });
  }

  /**
   * Load image with optimization
   */
  async loadImage(img) {
    if (img.dataset.loaded === 'true') return;

    const src = img.dataset.src || img.src;
    if (!src) return;

    try {
      // Create optimized image URL
      const optimizedSrc = this.optimizeImageUrl(src, img);

      // Preload the image
      await this.preloadSingleImage(optimizedSrc);

      // Update the image src
      img.src = optimizedSrc;
      img.dataset.loaded = 'true';

      // Remove data-src to prevent reloading
      if (img.dataset.src) {
        delete img.dataset.src;
      }

      // Add fade-in effect
      img.style.opacity = '0';
      img.style.transition = 'opacity 0.3s ease-in-out';
      
      setTimeout(() => {
        img.style.opacity = '1';
      }, 10);

    } catch (error) {
      console.warn('Failed to load image:', src, error);
      
      // Fallback to original src
      img.src = src;
      img.dataset.loaded = 'true';
    }
  }

  /**
   * Optimize image URL based on context
   */
  optimizeImageUrl(src, img) {
    // Skip if already optimized or external
    if (src.includes('w_') || src.includes('q_') || !src.includes('supabase')) {
      return src;
    }

    try {
      const url = new URL(src);
      const width = img.width || img.offsetWidth || 400;
      const height = img.height || img.offsetHeight || 300;

      // Add optimization parameters for Supabase storage
      url.searchParams.set('width', Math.min(width * 2, 1200)); // 2x for retina
      url.searchParams.set('height', Math.min(height * 2, 800));
      url.searchParams.set('resize', 'cover');
      url.searchParams.set('quality', '85');

      return url.toString();
    } catch (error) {
      return src;
    }
  }

  /**
   * Preload a single image
   */
  preloadSingleImage(src) {
    return new Promise((resolve, reject) => {
      // Check cache first
      if (this.preloadCache.has(src)) {
        resolve(this.preloadCache.get(src));
        return;
      }

      const img = new Image();
      
      img.onload = () => {
        this.preloadCache.set(src, img);
        resolve(img);
      };
      
      img.onerror = () => {
        reject(new Error(`Failed to load image: ${src}`));
      };

      // Set crossorigin for CORS images
      if (src.includes('supabase') || src.includes('http')) {
        img.crossOrigin = 'anonymous';
      }

      img.src = src;
    });
  }

  /**
   * Preload critical images
   */
  async preloadCriticalImages() {
    const criticalImages = [
      '/placeholder.svg',
      '/banner1.jfif',
      '/banner2.jfif',
      '/banner3.jfif'
    ];

    const preloadPromises = criticalImages.map(src => 
      this.preloadSingleImage(src).catch(err => 
        console.warn('Failed to preload critical image:', src, err)
      )
    );

    await Promise.allSettled(preloadPromises);
  }

  /**
   * Batch preload images
   */
  async batchPreload(imageUrls, priority = 'low') {
    if (!imageUrls.length) return;

    const batchSize = priority === 'high' ? 6 : 3;
    const batches = [];

    for (let i = 0; i < imageUrls.length; i += batchSize) {
      batches.push(imageUrls.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      const promises = batch.map(url => 
        this.preloadSingleImage(url).catch(err => 
          console.warn('Batch preload failed:', url, err)
        )
      );

      await Promise.allSettled(promises);

      // Add delay between batches for low priority
      if (priority === 'low') {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }

  /**
   * Optimize image loading for performance
   */
  optimizeImageLoading() {
    if (typeof document === 'undefined') return;

    // Set up mutation observer for dynamically added images
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === 1) { // Element node
            const images = node.querySelectorAll ? 
              node.querySelectorAll('img[data-src], img[loading="lazy"]') : 
              [];
            
            images.forEach(img => {
              if (this.observer && !img.dataset.observed) {
                this.observer.observe(img);
                img.dataset.observed = 'true';
              }
            });
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    this.mutationObserver = observer;
  }

  /**
   * Fallback lazy loading for browsers without IntersectionObserver
   */
  fallbackLazyLoading() {
    const loadImagesInViewport = () => {
      const images = document.querySelectorAll('img[data-src]');
      
      images.forEach(img => {
        if (this.isInViewport(img)) {
          this.loadImage(img);
        }
      });
    };

    // Load images on scroll and resize
    window.addEventListener('scroll', this.throttle(loadImagesInViewport, 100));
    window.addEventListener('resize', this.throttle(loadImagesInViewport, 100));

    // Initial load
    loadImagesInViewport();
  }

  /**
   * Check if element is in viewport
   */
  isInViewport(element) {
    const rect = element.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  /**
   * Throttle function for performance
   */
  throttle(func, limit) {
    let inThrottle;
    return function() {
      const args = arguments;
      const context = this;
      if (!inThrottle) {
        func.apply(context, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  /**
   * Preload images for a specific section
   */
  async preloadSectionImages(sectionData) {
    if (!sectionData || !Array.isArray(sectionData)) return;

    const imageUrls = [];

    // Extract image URLs from section data
    sectionData.forEach(item => {
      if (item.listing_images) {
        item.listing_images.forEach(img => {
          if (img.image_url) {
            imageUrls.push(img.image_url);
          }
        });
      }
      
      if (item.logo_url) {
        imageUrls.push(item.logo_url);
      }
      
      if (item.sampleImage) {
        imageUrls.push(item.sampleImage);
      }
    });

    // Preload in background
    if (imageUrls.length > 0) {
      this.batchPreload(imageUrls, 'low');
    }
  }

  /**
   * Get optimization stats
   */
  getStats() {
    return {
      preloadCacheSize: this.preloadCache.size,
      observerCacheSize: this.observerCache.size,
      loadQueueSize: this.loadQueue.size,
      isProcessing: this.isProcessing
    };
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    if (this.observer) {
      this.observer.disconnect();
    }
    
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }

    this.preloadCache.clear();
    this.observerCache.clear();
    this.loadQueue.clear();
  }
}

// Create global instance
export const imageOptimizer = new ImageOptimizer();

// Auto-initialize
if (typeof window !== 'undefined') {
  // Initialize after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => imageOptimizer.init(), 100);
    });
  } else {
    setTimeout(() => imageOptimizer.init(), 100);
  }
}

export default imageOptimizer;
