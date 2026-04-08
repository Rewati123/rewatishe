/**
 * 🛡️ Middleware Security Utilities
 * 
 * Security helper functions and constants for middleware
 * Following the project's code quality standards
 */

export const SECURITY_EVENTS = {
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  ACCESS_DENIED: 'ACCESS_DENIED',
  SESSION_ERROR: 'SESSION_ERROR',
  PROFILE_FETCH_ERROR: 'PROFILE_FETCH_ERROR',
  VERIFICATION_REQUIRED: 'VERIFICATION_REQUIRED',
  MIDDLEWARE_ERROR: 'MIDDLEWARE_ERROR',
  SUSPICIOUS_ACTIVITY: 'SUSPICIOUS_ACTIVITY',
  BRUTE_FORCE_ATTEMPT: 'BRUTE_FORCE_ATTEMPT'
}

export const THREAT_LEVELS = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL'
}

/**
 * Detect potentially suspicious patterns
 * @param {string} ip - Client IP
 * @param {string} userAgent - User agent string
 * @param {string} pathname - Request path
 * @returns {Object} Threat assessment
 */
export function assessThreatLevel(ip, userAgent, pathname) {
  let threatLevel = THREAT_LEVELS.LOW
  const suspiciousIndicators = []
  
  // Check for common attack patterns
  const suspiciousPatterns = [
    /\.\./,  // Directory traversal
    /<script/i,  // XSS attempts
    /union.*select/i,  // SQL injection
    /wget|curl/i,  // Automated tools
    /bot|crawler|spider/i,  // Known bots (in user agent)
    /admin|phpmyadmin|wp-admin/i  // Admin panel probing
  ]
  
  // Check pathname for suspicious patterns
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(pathname) || pattern.test(userAgent)) {
      suspiciousIndicators.push(`Pattern match: ${pattern}`)
      threatLevel = THREAT_LEVELS.MEDIUM
    }
  }
  
  // Check for rapid-fire requests to sensitive endpoints
  if (pathname.includes('auth') || pathname.includes('admin')) {
    threatLevel = THREAT_LEVELS.MEDIUM
  }
  
  // Check for known malicious IP patterns (basic example)
  if (ip.startsWith('192.168.') || ip === '127.0.0.1') {
    // Local/private IPs are generally safe
  } else if (isIPSuspicious(ip)) {
    suspiciousIndicators.push('Suspicious IP pattern')
    threatLevel = THREAT_LEVELS.HIGH
  }
  
  return {
    level: threatLevel,
    indicators: suspiciousIndicators,
    shouldBlock: threatLevel === THREAT_LEVELS.CRITICAL
  }
}

/**
 * Basic IP reputation check
 * @param {string} ip - IP address to check
 * @returns {boolean} Whether IP is suspicious
 */
function isIPSuspicious(ip) {
  // Known malicious IP ranges (simplified example)
  const maliciousRanges = [
    // Add known bad IP ranges here
    // This would typically connect to a threat intelligence service
  ]
  
  // Check against Tor exit nodes, known VPN ranges, etc.
  // In production, integrate with services like AbuseIPDB, VirusTotal
  
  return false // Placeholder
}

/**
 * Enhanced request tracking for pattern detection
 */
export class RequestTracker {
  constructor() {
    this.requests = new Map() // IP -> Array of request timestamps
    this.failedAttempts = new Map() // IP -> failed login attempts
    this.blockedIPs = new Set()
    this.cleanupInterval = 5 * 60 * 1000 // 5 minutes
    
    // Start cleanup process
    setInterval(() => this.cleanup(), this.cleanupInterval)
  }
  
  /**
   * Track a request and detect patterns
   * @param {string} ip - Client IP
   * @param {string} pathname - Request path
   * @param {boolean} success - Whether request was successful
   * @returns {Object} Pattern analysis
   */
  trackRequest(ip, pathname, success = true) {
    const now = Date.now()
    
    // Initialize tracking for new IPs
    if (!this.requests.has(ip)) {
      this.requests.set(ip, [])
      this.failedAttempts.set(ip, 0)
    }
    
    // Add current request
    this.requests.get(ip).push({ timestamp: now, pathname, success })
    
    // Track failed attempts
    if (!success && this.isAuthEndpoint(pathname)) {
      const failed = this.failedAttempts.get(ip) + 1
      this.failedAttempts.set(ip, failed)
      
      // Block IP after too many failed attempts
      if (failed >= 10) {
        this.blockedIPs.add(ip)
        return {
          shouldBlock: true,
          reason: 'Too many failed authentication attempts',
          threatLevel: THREAT_LEVELS.CRITICAL
        }
      }
    }
    
    // Analyze request patterns
    const recentRequests = this.getRecentRequests(ip, 60000) // Last minute
    
    // Detect rapid-fire requests
    if (recentRequests.length > 50) {
      return {
        shouldBlock: true,
        reason: 'Rapid-fire requests detected',
        threatLevel: THREAT_LEVELS.HIGH
      }
    }
    
    // Detect scanning behavior
    const uniquePaths = new Set(recentRequests.map(r => r.pathname))
    if (uniquePaths.size > 20) {
      return {
        shouldBlock: true,
        reason: 'Path scanning detected',
        threatLevel: THREAT_LEVELS.HIGH
      }
    }
    
    return {
      shouldBlock: this.blockedIPs.has(ip),
      reason: this.blockedIPs.has(ip) ? 'IP blocked' : 'Normal activity',
      threatLevel: THREAT_LEVELS.LOW
    }
  }
  
  /**
   * Check if IP is currently blocked
   * @param {string} ip - IP address
   * @returns {boolean} Whether IP is blocked
   */
  isBlocked(ip) {
    return this.blockedIPs.has(ip)
  }
  
  /**
   * Get recent requests for an IP
   * @param {string} ip - IP address
   * @param {number} timeWindow - Time window in milliseconds
   * @returns {Array} Recent requests
   */
  getRecentRequests(ip, timeWindow = 60000) {
    const requests = this.requests.get(ip) || []
    const cutoff = Date.now() - timeWindow
    return requests.filter(r => r.timestamp > cutoff)
  }
  
  /**
   * Check if pathname is an authentication endpoint
   * @param {string} pathname - Request path
   * @returns {boolean} Whether it's an auth endpoint
   */
  isAuthEndpoint(pathname) {
    return pathname.includes('/auth') || 
           pathname.includes('/login') || 
           pathname.includes('/api/auth')
  }
  
  /**
   * Clean up old tracking data
   */
  cleanup() {
    const now = Date.now()
    const maxAge = 60 * 60 * 1000 // 1 hour
    
    for (const [ip, requests] of this.requests.entries()) {
      // Remove old requests
      const recentRequests = requests.filter(r => now - r.timestamp < maxAge)
      
      if (recentRequests.length === 0) {
        this.requests.delete(ip)
        this.failedAttempts.delete(ip)
      } else {
        this.requests.set(ip, recentRequests)
      }
    }
    
    // Reset failed attempts after some time
    for (const [ip, failures] of this.failedAttempts.entries()) {
      if (failures > 0) {
        // Reduce failed attempts over time
        this.failedAttempts.set(ip, Math.max(0, failures - 1))
      }
    }
  }
  
  /**
   * Manually unblock an IP (for admin use)
   * @param {string} ip - IP address to unblock
   */
  unblockIP(ip) {
    this.blockedIPs.delete(ip)
    this.failedAttempts.set(ip, 0)
  }
  
  /**
   * Get security statistics
   * @returns {Object} Security stats
   */
  getStats() {
    return {
      totalTrackedIPs: this.requests.size,
      blockedIPs: this.blockedIPs.size,
      activeRequests: Array.from(this.requests.values())
        .reduce((sum, reqs) => sum + reqs.length, 0)
    }
  }
}

/**
 * Validate route patterns against whitelist
 * @param {string} pathname - Request path
 * @returns {boolean} Whether route is valid
 */
export function isValidRoute(pathname) {
  // Define allowed route patterns
  const allowedPatterns = [
    /^\/$/,  // Home page
    /^\/auth\/.+/,  // Auth routes
    /^\/api\/.+/,  // API routes
    /^\/vendor\/.+/,  // Vendor routes
    /^\/admin\/.+/,  // Admin routes
    /^\/community\/.*/,  // Community routes
    /^\/product\/.+/,  // Product routes
    /^\/cart\/.*/,  // Cart routes
    /^\/chat\/.*/,  // Chat routes
    /^\/curate-shop\/.*/,  // Shop curation
    /^\/create-listing\/.*/,  // Listing creation
    /^\/create-shop\/.*/,  // Create shop
    /^\/shepay\/.*/,  // Payment routes
    /^\/radio\/.*/,  // Radio feature
    /^\/oauth\/.*/,  // OAuth routes
    /^\/nsfw-test\/.*/  // NSFW test routes
  ]
  
  return allowedPatterns.some(pattern => pattern.test(pathname))
}

/**
 * Generate security report for monitoring
 * @param {Object} securityEvents - Collected security events
 * @returns {Object} Security report
 */
export function generateSecurityReport(securityEvents) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalEvents: securityEvents.length,
      threatLevels: {},
      topIPs: {},
      topPaths: {}
    },
    events: securityEvents
  }
  
  // Analyze events
  securityEvents.forEach(event => {
    // Count by threat level
    const level = event.threatLevel || THREAT_LEVELS.LOW
    report.summary.threatLevels[level] = (report.summary.threatLevels[level] || 0) + 1
    
    // Count by IP
    if (event.ip) {
      report.summary.topIPs[event.ip] = (report.summary.topIPs[event.ip] || 0) + 1
    }
    
    // Count by path
    if (event.pathname) {
      report.summary.topPaths[event.pathname] = (report.summary.topPaths[event.pathname] || 0) + 1
    }
  })
  
  return report
}

// Global request tracker instance
export const globalRequestTracker = new RequestTracker()
