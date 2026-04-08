# 🛡️ Middleware Security System Documentation

## 📋 Overview

The SHEconomy middleware is an enterprise-grade security layer that provides comprehensive protection for the Next.js application. It implements role-based access control, DDoS protection, request logging, and security headers to ensure a secure user experience.

## 🎯 Key Features

### ✅ Security Features

- **DDoS Protection**: Rate limiting with burst detection
- **Role-Based Access Control**: Admin, Vendor, User, Guest permissions
- **Security Headers**: HSTS, CSP, XSS protection, frame options
- **Threat Detection**: Automatic suspicious activity identification
- **Request Logging**: Structured logging with enhanced analytics
- **IP Tracking**: Client IP detection and tracking
- **Session Management**: Secure session validation and management

### ✅ Performance Features

- **Minimal Overhead**: Optimized for high-performance applications
- **Memory Management**: Automatic cleanup of tracking data
- **Efficient Routing**: Smart route matching and caching
- **Background Processing**: Non-blocking security checks

## 🏗️ Architecture

### File Structure

```
middleware.js                    # Main middleware implementation
lib/
├── middleware-security.js       # Security utilities and helpers
├── constants.js                 # Role definitions and constants
└── log/
    └── logger.js               # Enhanced logging system
```

### Core Components

#### 1. Rate Limiting Engine

```javascript
// Configuration
const RATE_LIMITS = {
  GENERAL: 100, // requests per minute
  AUTH: 20, // auth endpoints
  API: 200, // API endpoints
  UPLOAD: 10, // file uploads
  BURST: 20, // burst allowance (10 seconds)
};
```

#### 2. Route Access Control

```javascript
const ROUTE_ACCESS = {
  "/admin": [USER_ROLES.ADMIN],
  "/vendor": [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
  "/cart": [USER_ROLES.ADMIN, USER_ROLES.VENDOR, USER_ROLES.USER],
  "/auth": "GUEST_ONLY",
  "/": "PUBLIC",
};
```

#### 3. Security Event Logging

```javascript
// Automatic threat categorization
const SECURITY_EVENTS = {
  RATE_LIMIT_EXCEEDED: "CRITICAL",
  ACCESS_DENIED: "WARNING",
  SUSPICIOUS_ACTIVITY: "HIGH",
  SESSION_ERROR: "MEDIUM",
};
```

## 🔧 Implementation Details

### 1. Middleware Flow

```mermaid
graph TD
    A[Request] --> B[Rate Limiting Check]
    B --> C{Rate Limit OK?}
    C -->|No| D[Return 429 Error]
    C -->|Yes| E[Authentication Check]
    E --> F[Profile Fetch]
    F --> G[Route Access Check]
    G --> H{Access Allowed?}
    H -->|No| I[Redirect/Deny]
    H -->|Yes| J[Security Headers]
    J --> K[Continue to Route]

    D --> L[Log Security Event]
    I --> L
    K --> M[Log Access Event]
```

### 2. Rate Limiting Algorithm

```javascript
function checkRateLimit(ip, type = "GENERAL") {
  const now = Date.now();
  const minute = Math.floor(now / 60000);
  const tenSeconds = Math.floor(now / 10000);

  // Check burst limit (10 seconds window)
  const burstCount = burstTracker.get(`${ip}:${tenSeconds}`) || 0;
  if (burstCount >= RATE_LIMITS.BURST) return false;

  // Check minute limit
  const count = requestTracker.get(`${ip}:${minute}`) || 0;
  const limit = RATE_LIMITS[type] || RATE_LIMITS.GENERAL;

  return count < limit;
}
```

### 3. Client IP Detection

```javascript
function getClientIP(request) {
  // Priority order for IP detection
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-vercel-forwarded-for")?.trim() ||
    "127.0.0.1" // Development fallback
  );
}
```

## 📊 Configuration

### Environment Variables

```bash
# Rate Limiting (Optional - defaults provided)
RATE_LIMIT_GENERAL=100
RATE_LIMIT_AUTH=20
RATE_LIMIT_API=200
RATE_LIMIT_UPLOAD=10
RATE_LIMIT_BURST=20

# Logging Level
LOG_LEVEL=info

# Security Headers (Production)
NODE_ENV=production  # Enables HSTS
```

### Middleware Matcher Configuration

```javascript
export const config = {
  matcher: [
    // Exclude static files and images
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

## 🔍 Security Features

### 1. DDoS Protection

**Burst Protection**

- Tracks requests in 10-second windows
- Maximum 20 requests per burst
- Automatic IP blocking for violators

**Rate Limiting**

- Different limits for different endpoint types
- Per-minute request tracking
- Graceful degradation with 429 responses

**Memory Management**

- Automatic cleanup of old tracking data
- Efficient Map-based storage
- Memory usage optimization

### 2. Role-Based Access Control

**User Roles**

```javascript
const USER_ROLES = {
  ADMIN: "A", // Full access to all routes
  VENDOR: "V", // Access to vendor and user routes
  USER: "U", // Access to user routes only
  GUEST: null, // Public routes only
};
```

**Access Patterns**

- **Admin Routes**: `/admin/*`, `/api/admin/*`
- **Vendor Routes**: `/vendor/*`, `/curate-shop`, `/create-listing`
- **User Routes**: `/cart`, `/community`, `/chat`, `/profile`
- **Guest Routes**: `/auth/*`, `/oauth/*`
- **Public Routes**: `/`, `/product/*`, `/api/public/*`

### 3. Security Headers

```javascript
// Applied to all responses
response.headers.set("X-Content-Type-Options", "nosniff");
response.headers.set("X-Frame-Options", "DENY");
response.headers.set("X-XSS-Protection", "1; mode=block");
response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

// Production only
if (process.env.NODE_ENV === "production") {
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
}
```

### 4. Threat Detection

**Automatic Pattern Recognition**

- Directory traversal attempts (`../`)
- XSS injection patterns (`<script>`)
- SQL injection attempts (`union select`)
- Bot detection (`wget`, `curl`, `bot`)
- Admin panel probing (`wp-admin`, `phpmyadmin`)

**Threat Levels**

- **LOW**: Normal suspicious activity
- **MEDIUM**: Moderate threat indicators
- **HIGH**: Serious security concern
- **CRITICAL**: Immediate security threat

## 📝 Usage Examples

### 1. Basic Middleware Setup

The middleware is automatically applied to all routes. No additional setup required.

```javascript
// middleware.js is automatically loaded by Next.js
// Configuration is handled through the config export
```

### 2. Custom Rate Limiting

```javascript
// For custom endpoints, modify RATE_LIMITS
const RATE_LIMITS = {
  GENERAL: 100,
  AUTH: 20,
  API: 200,
  UPLOAD: 10,
  CUSTOM_ENDPOINT: 50, // Add custom limits
  BURST: 20,
};
```

### 3. Adding New Protected Routes

```javascript
// Add to ROUTE_ACCESS configuration
const ROUTE_ACCESS = {
  // Existing routes...
  "/new-admin-route": [USER_ROLES.ADMIN],
  "/new-vendor-route": [USER_ROLES.ADMIN, USER_ROLES.VENDOR],
  "/new-public-route": "PUBLIC",
};
```

### 4. Custom Security Events

```javascript
// Log custom security events
logSecurityEvent("CUSTOM_THREAT", {
  ip: clientIP,
  pathname: request.pathname,
  description: "Custom threat detected",
  severity: "HIGH",
  customData: {
    /* additional data */
  },
});
```

## 🚨 Security Event Types

### Critical Events

- `RATE_LIMIT_EXCEEDED`: Client exceeded rate limits
- `BRUTE_FORCE_ATTEMPT`: Multiple failed authentication attempts
- `MIDDLEWARE_ERROR`: Critical middleware failure

### Warning Events

- `ACCESS_DENIED`: Unauthorized route access attempt
- `VERIFICATION_REQUIRED`: Unverified user accessing protected route
- `SESSION_ERROR`: Session validation failure
- `PROFILE_FETCH_ERROR`: Profile data retrieval failure

### Info Events

- `SUCCESSFUL_ACCESS`: Normal route access
- `USER_LOGIN`: Successful authentication
- `SECURITY_CHECK_PASSED`: Routine security validation

## 📊 Monitoring & Analytics

### 1. Security Dashboard

Access: `/admin/security`

**Real-time Monitoring**

- Active security threats
- Rate limiting statistics
- Recent security events
- IP blocking status

**Administrative Actions**

- Block/unblock IP addresses
- Dismiss security events
- View detailed event logs
- Export security reports

### 2. Log Analysis

**Built-in Tools**

```bash
# Real-time monitoring
npm run logs:dashboard

# Security event analysis
npm run logs:analyze

# Search specific events
npm run logs:search "rate_limit"
```

**Log Files**

- `logs/app-YYYY-MM-DD.log`: General application logs
- `logs/api-YYYY-MM-DD.log`: API request logs
- `logs/error-YYYY-MM-DD.log`: Error events only

### 3. Performance Metrics

**Response Time Tracking**

```javascript
// Automatic performance logging
const processingTime = Date.now() - startTime;
logger?.info(
  {
    type: "access",
    component: "middleware",
    processingTime: `${processingTime}ms`,
  },
  `🔐 ACCESS: ${pathname}`
);
```

## 🔧 Troubleshooting

### Common Issues

#### 1. Rate Limiting Too Aggressive

**Symptoms**: Legitimate users getting 429 errors
**Solution**: Adjust rate limits in configuration

```javascript
const RATE_LIMITS = {
  GENERAL: 150, // Increase from 100
  BURST: 30, // Increase from 20
};
```

#### 2. IP Detection Issues

**Symptoms**: All requests showing as 127.0.0.1
**Solution**: Check proxy configuration and headers

```javascript
// Verify these headers are being set by your proxy
x-forwarded-for
x-real-ip
x-vercel-forwarded-for
```

#### 3. Session Errors

**Symptoms**: Users getting logged out frequently
**Solution**: Check Supabase configuration and session timeout

```javascript
// Verify Supabase session configuration
const {
  data: { session },
  error,
} = await supabase.auth.getSession();
```

#### 4. Route Access Issues

**Symptoms**: Users can't access routes they should have access to
**Solution**: Verify role assignments and route configuration

```javascript
// Check user profile and role assignment
const { data: profile } = await supabase
  .from("profiles")
  .select("role")
  .eq("id", user.id)
  .single();
```

### Debug Mode

Enable verbose logging for troubleshooting:

```bash
LOG_LEVEL=debug npm run dev
```

### Testing Security

**Rate Limiting Test**

```bash
# Test rate limiting with curl
for i in {1..25}; do
  curl -w "%{http_code}\n" http://localhost:3000/api/test
done
```

**Route Protection Test**

```bash
# Test protected routes without authentication
curl -w "%{http_code}\n" http://localhost:3000/admin/dashboard
```

## 🚀 Performance Optimization

### 1. Memory Management

```javascript
// Automatic cleanup prevents memory leaks
const minute = Math.floor(Date.now() / 60000);
for (const [key, _] of requestTracker) {
  const keyTime = parseInt(key.split(":")[1]);
  if (keyTime < minute - 5) {
    requestTracker.delete(key);
  }
}
```

### 2. Request Processing

- **Fast Path**: Public routes bypass authentication
- **Cached Results**: Route patterns are pre-compiled
- **Efficient Logging**: Structured logging with minimal overhead
- **Background Cleanup**: Non-blocking memory management

### 3. Scalability

- **Stateless Design**: No server-side session storage
- **Horizontal Scaling**: Works with multiple server instances
- **Load Balancer Friendly**: Proper IP detection for proxied requests
- **Database Optimization**: Minimal database queries per request

## 📚 Best Practices

### 1. Security Configuration

- Use environment variables for sensitive configuration
- Enable HSTS in production environments
- Regularly review and update rate limits
- Monitor security logs for unusual patterns

### 2. Performance

- Keep route matching patterns efficient
- Use appropriate log levels in production
- Monitor memory usage in high-traffic scenarios
- Implement proper caching strategies

### 3. Maintenance

- Regularly rotate log files
- Monitor disk space usage for logs
- Update security patterns based on new threats
- Test security features after major updates

### 4. Development

- Use debug mode for troubleshooting
- Test all security features in staging
- Document any custom security configurations
- Follow the established logging patterns

---

**Last Updated:** June 27, 2025  
**Version:** 1.0  
**Maintained by:** SHEconomy Development Team
