/**
 * Client-side URL Preview Utility
 * 
 * Extracts URL metadata without external API calls for better performance
 * Uses CORS proxy only when needed, with intelligent fallbacks
 */

/**
 * Extract domain and basic info from URL
 * This is instant and always works
 */
export function extractBasicUrlInfo(url) {
  try {
    // Validate URL first
    if (!url || typeof url !== 'string' || url.trim().length === 0) {
      return null
    }
    
    // Ensure URL has protocol
    let validUrl = url.trim()
    if (!validUrl.match(/^https?:\/\//i)) {
      validUrl = 'https://' + validUrl
    }
    
    const urlObj = new URL(validUrl)
    const domain = urlObj.hostname.replace('www.', '')
    
    // Get favicon
    const favicon = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
    
    // Extract path for better title
    const path = urlObj.pathname
    const pathParts = path.split('/').filter(p => p.length > 0)
    const lastPart = pathParts[pathParts.length - 1] || domain
    
    // Clean up title from URL
    let title = lastPart
      .replace(/[-_]/g, ' ')
      .replace(/\.(html|htm|php|asp|aspx)$/i, '')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
    
    // If title is just a number or too short, use domain
    if (title.length < 3 || /^\d+$/.test(title)) {
      title = domain.split('.')[0]
        .charAt(0).toUpperCase() + domain.split('.')[0].slice(1)
    }
    
    return {
      url,
      title: title || domain,
      description: `Visit ${domain}`,
      image: favicon,
      domain,
      type: 'basic'
    }
  } catch (error) {
    console.error('Error parsing URL:', error)
    return null
  }
}

/**
 * Get enhanced preview for known domains
 * Pattern matching for popular websites
 */
export function getEnhancedPreview(url) {
  try {
    const urlObj = new URL(url)
    const domain = urlObj.hostname.replace('www.', '')
    const path = urlObj.pathname
    
    // YouTube
    if (domain.includes('youtube.com') || domain.includes('youtu.be')) {
      const videoId = extractYouTubeId(url)
      if (videoId) {
        return {
          url,
          title: 'YouTube Video',
          description: 'Watch on YouTube',
          image: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
          domain: 'youtube.com',
          type: 'video',
          embedType: 'youtube',
          videoId,
          embedUrl: getVideoEmbedUrl(url, 'youtube', videoId)
        }
      }
    }
    
    // Vimeo
    if (domain.includes('vimeo.com')) {
      const videoId = extractVimeoId(url)
      if (videoId) {
        return {
          url,
          title: 'Vimeo Video',
          description: 'Watch on Vimeo',
          image: null, // Vimeo thumbnails require API
          domain: 'vimeo.com',
          type: 'video',
          embedType: 'vimeo',
          videoId,
          embedUrl: getVideoEmbedUrl(url, 'vimeo', videoId)
        }
      }
    }
    
    // Dailymotion
    if (domain.includes('dailymotion.com') || domain.includes('dai.ly')) {
      const videoId = extractDailymotionId(url)
      if (videoId) {
        return {
          url,
          title: 'Dailymotion Video',
          description: 'Watch on Dailymotion',
          image: `https://www.dailymotion.com/thumbnail/video/${videoId}`,
          domain: 'dailymotion.com',
          type: 'video',
          embedType: 'dailymotion',
          videoId,
          embedUrl: getVideoEmbedUrl(url, 'dailymotion', videoId)
        }
      }
    }
    
    // Twitter/X
    if (domain.includes('twitter.com') || domain.includes('x.com')) {
      return {
        url,
        title: 'Post on X',
        description: 'View on X (Twitter)',
        image: 'https://abs.twimg.com/icons/apple-touch-icon-192x192.png',
        domain: domain.includes('twitter.com') ? 'twitter.com' : 'x.com',
        type: 'social'
      }
    }
    
    // LinkedIn
    if (domain.includes('linkedin.com')) {
      return {
        url,
        title: 'LinkedIn Post',
        description: 'View on LinkedIn',
        image: 'https://static.licdn.com/aero-v1/sc/h/al2o9zrvru7aqj8e1x2rzsrca',
        domain: 'linkedin.com',
        type: 'social'
      }
    }
    
    // GitHub
    if (domain.includes('github.com')) {
      const pathParts = path.split('/').filter(p => p)
      const title = pathParts.length >= 2 
        ? `${pathParts[0]}/${pathParts[1]}` 
        : 'GitHub Repository'
      
      return {
        url,
        title,
        description: 'View on GitHub',
        image: 'https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png',
        domain: 'github.com',
        type: 'code'
      }
    }
    
    // Medium
    if (domain.includes('medium.com')) {
      return {
        url,
        title: 'Article on Medium',
        description: 'Read on Medium',
        image: 'https://miro.medium.com/max/1200/1*jfdwtvU6V6g99q3G7gq7dQ.png',
        domain: 'medium.com',
        type: 'article'
      }
    }
    
    // Instagram
    if (domain.includes('instagram.com')) {
      return {
        url,
        title: 'Instagram Post',
        description: 'View on Instagram',
        image: 'https://static.cdninstagram.com/rsrc.php/v3/yt/r/30PrGfR3xhB.png',
        domain: 'instagram.com',
        type: 'social'
      }
    }
    
    // Default to basic info
    return null
  } catch (error) {
    return null
  }
}

/**
 * Extract YouTube video ID from various URL formats
 */
function extractYouTubeId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\s?]+)/,
    /youtube\.com\/watch\?.*v=([^&\s]+)/,
    /youtube\.com\/shorts\/([^&\s?]+)/
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }
  
  return null
}

/**
 * Extract Vimeo video ID
 */
function extractVimeoId(url) {
  const patterns = [
    /vimeo\.com\/(\d+)/,
    /vimeo\.com\/video\/(\d+)/,
    /player\.vimeo\.com\/video\/(\d+)/
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }
  
  return null
}

/**
 * Extract Dailymotion video ID
 */
function extractDailymotionId(url) {
  const patterns = [
    /dailymotion\.com\/video\/([^_\s?]+)/,
    /dai\.ly\/([^_\s?]+)/
  ]
  
  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }
  
  return null
}

/**
 * Get embed URL for video platforms
 */
export function getVideoEmbedUrl(url, type, videoId) {
  if (!videoId) return null
  
  switch (type) {
    case 'youtube':
      // Use youtube-nocookie.com for privacy-enhanced mode
      return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=0`
    case 'vimeo':
      return `https://player.vimeo.com/video/${videoId}`
    case 'dailymotion':
      return `https://geo.dailymotion.com/player.html?video=${videoId}`
    default:
      return null
  }
}

/**
 * Check if URL is an image
 */
export function isImageUrl(url) {
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp']
  const urlLower = url.toLowerCase()
  return imageExtensions.some(ext => urlLower.includes(ext))
}

/**
 * Check if URL is a video
 */
export function isVideoUrl(url) {
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.avi']
  const urlLower = url.toLowerCase()
  const videoSites = ['youtube.com', 'youtu.be', 'vimeo.com', 'dailymotion.com']
  
  return videoExtensions.some(ext => urlLower.includes(ext)) ||
         videoSites.some(site => urlLower.includes(site))
}

/**
 * Get optimized preview with intelligent fallbacks
 * This is the main function to use - it's fast and doesn't need external APIs
 */
export function getUrlPreview(url) {
  if (!url || typeof url !== 'string' || url.trim().length === 0) {
    return null
  }
  
  try {
    // Ensure URL has protocol
    let validUrl = url.trim()
    if (!validUrl.match(/^https?:\/\//i)) {
      validUrl = 'https://' + validUrl
    }
    
    // Validate it's a proper URL
    try {
      new URL(validUrl)
    } catch (urlError) {
      console.warn('Invalid URL format:', url)
      return null
    }
    
    // 1. Try enhanced preview for known domains (instant)
    const enhanced = getEnhancedPreview(validUrl)
    if (enhanced) {
      return enhanced
    }
    
    // 2. Check if it's a direct media URL
    if (isImageUrl(validUrl)) {
      return {
        url: validUrl,
        title: 'Image',
        description: 'Click to view image',
        image: validUrl,
        domain: new URL(validUrl).hostname.replace('www.', ''),
        type: 'image'
      }
    }
    
    if (isVideoUrl(validUrl)) {
      return {
        url: validUrl,
        title: 'Video',
        description: 'Click to play video',
        image: null,
        domain: new URL(validUrl).hostname.replace('www.', ''),
        type: 'video'
      }
    }
    
    // 3. Fall back to basic extraction (instant)
    return extractBasicUrlInfo(validUrl)
  } catch (error) {
    console.error('Error getting URL preview:', error)
    return null
  }
}

/**
 * Extract all URLs from text
 */
export function extractUrls(text) {
  if (!text) return []
  
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const matches = text.match(urlRegex)
  
  return matches || []
}

/**
 * Get preview for the first URL in text
 */
export function getFirstUrlPreview(text) {
  const urls = extractUrls(text)
  if (urls.length === 0) return null
  
  return getUrlPreview(urls[0])
}

/**
 * Cache for URL previews to avoid recomputing
 */
const previewCache = new Map()

/**
 * Get cached preview or compute new one
 */
export function getCachedUrlPreview(url) {
  if (previewCache.has(url)) {
    return previewCache.get(url)
  }
  
  const preview = getUrlPreview(url)
  if (preview) {
    previewCache.set(url, preview)
    
    // Clean cache if it gets too large (keep last 50)
    if (previewCache.size > 50) {
      const firstKey = previewCache.keys().next().value
      previewCache.delete(firstKey)
    }
  }
  
  return preview
}

export default {
  extractBasicUrlInfo,
  getEnhancedPreview,
  getUrlPreview,
  extractUrls,
  getFirstUrlPreview,
  getCachedUrlPreview,
  isImageUrl,
  isVideoUrl
}
