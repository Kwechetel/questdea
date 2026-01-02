# Security Headers Documentation

This document explains the production-grade security headers implemented in this Next.js application.

## Overview

Security headers are HTTP response headers that instruct browsers to enforce additional security measures. They help protect against common web vulnerabilities like XSS attacks, clickjacking, MIME type sniffing, and more.

## Implemented Headers

### 1. Content Security Policy (CSP)

**Header:** `Content-Security-Policy`

**Purpose:** Prevents Cross-Site Scripting (XSS) attacks by controlling which resources (scripts, styles, images, etc.) can be loaded and executed.

**Configuration:**
- `default-src 'self'` - Only allow resources from the same origin by default
- `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live https://*.vercel-insights.com https://*.vercel-scripts.com` - Allows scripts from same origin, inline scripts (required for Next.js), eval (needed for Next.js dev mode and MUI), and Vercel analytics/Speed Insights
- `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com` - Allows styles from same origin, inline styles (required for MUI), and Google Fonts
- `font-src 'self' https://fonts.gstatic.com data:` - Allows fonts from same origin, Google Fonts CDN, and data URIs
- `img-src 'self' data: blob: https:` - Allows images from same origin, data URIs, blob URIs (for Next.js Image), and any HTTPS source
- `connect-src 'self' https://vercel.live https://*.vercel-insights.com https://*.vercel-analytics.com https://*.vercel-scripts.com wss://*.vercel.live` - Allows fetch/XHR to same origin and Vercel analytics/Speed Insights endpoints
- `object-src 'none'` - Blocks all plugins (Flash, etc.)
- `base-uri 'self'` - Only allows base tags from same origin
- `form-action 'self'` - Only allows form submissions to same origin
- `frame-ancestors 'none'` - Prevents the page from being embedded in iframes (clickjacking protection)
- `worker-src 'self' blob:` - Allows Web Workers for WhatsApp widget audio features
- `upgrade-insecure-requests` - Automatically upgrades HTTP requests to HTTPS (production only)

**Why it's needed:**
- Prevents malicious scripts from being injected and executed
- Limits the impact of XSS vulnerabilities
- Controls resource loading to prevent data exfiltration

**WhatsApp Widget Compatibility:**
- ✅ Allows `fetch()` API for sending/receiving messages
- ✅ Allows Web Audio API for typing sounds (via `worker-src`)
- ✅ Allows inline styles for MUI components
- ✅ No external scripts required - widget is fully self-contained

### 2. X-Frame-Options

**Header:** `X-Frame-Options: DENY`

**Purpose:** Prevents clickjacking attacks by blocking the page from being embedded in iframes on other domains.

**Why it's needed:**
- Prevents attackers from embedding your site in a malicious iframe
- Stops clickjacking attacks where users are tricked into clicking on hidden elements
- Works alongside CSP's `frame-ancestors` directive for broader browser support

**WhatsApp Widget Compatibility:**
- ✅ Widget doesn't use iframes - it's a React component
- ✅ No impact on widget functionality

### 3. X-Content-Type-Options

**Header:** `X-Content-Type-Options: nosniff`

**Purpose:** Prevents MIME type sniffing attacks by forcing browsers to respect the declared content type.

**Why it's needed:**
- Prevents browsers from "sniffing" file types and executing them incorrectly
- Stops attackers from serving malicious scripts as images or other safe file types
- Forces browsers to strictly follow the `Content-Type` header

**Example Attack Prevented:**
- Attacker uploads a JavaScript file with `.jpg` extension
- Without this header, browser might execute it as JavaScript
- With this header, browser respects the declared MIME type

### 4. Referrer-Policy

**Header:** `Referrer-Policy: strict-origin-when-cross-origin`

**Purpose:** Controls how much referrer information is sent with requests to external sites.

**Configuration:**
- `strict-origin-when-cross-origin` - Sends:
  - Full URL for same-origin requests
  - Origin only (no path) for HTTPS→HTTPS cross-origin requests
  - Nothing for HTTPS→HTTP requests

**Why it's needed:**
- Protects user privacy by limiting referrer information leakage
- Prevents sensitive URLs from being exposed in referrer headers
- Balances functionality (analytics can still track) with privacy

**WhatsApp Widget Compatibility:**
- ✅ No impact - widget uses same-origin API calls
- ✅ Referrer information is still available for internal analytics

### 5. Permissions-Policy (formerly Feature-Policy)

**Header:** `Permissions-Policy`

**Purpose:** Controls which browser features and APIs can be used, preventing abuse of device capabilities.

**Configuration:**
- `camera=()` - Blocks camera access
- `microphone=()` - Blocks microphone access
- `geolocation=()` - Blocks geolocation access
- `interest-cohort=()` - Blocks FLoC (Federated Learning of Cohorts) tracking
- `payment=()` - Blocks Payment Request API
- `usb=()` - Blocks USB device access
- `magnetometer=()`, `gyroscope=()`, `accelerometer=()` - Blocks motion sensors

**Why it's needed:**
- Prevents malicious sites from accessing sensitive device features
- Protects user privacy by blocking unnecessary APIs
- Reduces attack surface

**WhatsApp Widget Compatibility:**
- ✅ Widget doesn't require any of these features
- ✅ Web Audio API (for typing sounds) is not restricted by Permissions-Policy

### 6. X-XSS-Protection

**Header:** `X-XSS-Protection: 1; mode=block`

**Purpose:** Enables XSS filtering in older browsers that support it (legacy support).

**Why it's needed:**
- Provides additional XSS protection for older browsers
- Works alongside CSP for defense in depth
- Modern browsers rely on CSP, but this helps with legacy support

### 7. Strict-Transport-Security (HSTS)

**Header:** `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`

**Purpose:** Forces browsers to use HTTPS for all future requests to the domain (production only).

**Configuration:**
- `max-age=31536000` - Valid for 1 year (in seconds)
- `includeSubDomains` - Applies to all subdomains
- `preload` - Eligible for browser HSTS preload lists

**Why it's needed:**
- Prevents man-in-the-middle attacks by forcing HTTPS
- Protects against protocol downgrade attacks
- Ensures all connections are encrypted

**Note:** Only enabled in production when HTTPS is available.

## Testing Security Headers

### Check Headers in Browser

1. Open DevTools (F12)
2. Go to Network tab
3. Reload the page
4. Click on any request
5. Check "Response Headers" section

### Verify CSP Compliance

1. Open DevTools Console
2. Look for CSP violation warnings
3. Test WhatsApp widget functionality
4. Verify Google Fonts load correctly
5. Check Vercel Speed Insights works

### Test WhatsApp Widget

The widget should work correctly with these headers because:
- ✅ Uses `fetch()` API (allowed by `connect-src`)
- ✅ Uses Web Audio API (allowed by `worker-src 'self' blob:`)
- ✅ No external scripts required
- ✅ All API calls are same-origin
- ✅ Inline styles allowed for MUI components

## External Resources Allowed

The following external resources are explicitly allowed:

1. **Google Fonts**
   - `fonts.googleapis.com` (for CSS)
   - `fonts.gstatic.com` (for font files)
   - Required for Poppins and Open Sans fonts

2. **Vercel Analytics & Speed Insights**
   - `vercel.live`
   - `*.vercel-insights.com`
   - `*.vercel-analytics.com`
   - `*.vercel-scripts.com`
   - Required for Speed Insights and Analytics features

## Security Best Practices

1. **Regular Updates**: Keep Next.js and dependencies updated
2. **CSP Monitoring**: Monitor CSP violations in production
3. **HTTPS Only**: Always use HTTPS in production
4. **Content Validation**: Validate all user inputs server-side
5. **Rate Limiting**: Implement rate limiting on API routes
6. **Authentication**: Use secure session management (already implemented with NextAuth)

## Troubleshooting

### CSP Violations

If you see CSP violations in the console:
1. Check which resource is being blocked
2. Verify if it's necessary for functionality
3. Add to appropriate CSP directive if legitimate
4. Consider using nonces or hashes for inline scripts/styles

### WhatsApp Widget Not Working

If the widget stops working:
1. Check browser console for CSP errors
2. Verify `connect-src` allows your API endpoints
3. Ensure `worker-src` allows blob: for Web Audio API
4. Test in incognito mode to rule out extension interference

### Fonts Not Loading

If Google Fonts don't load:
1. Verify `style-src` includes `fonts.googleapis.com`
2. Verify `font-src` includes `fonts.gstatic.com`
3. Check network tab for blocked requests

## Additional Resources

- [MDN: Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [OWASP: Security Headers](https://owasp.org/www-project-secure-headers/)
- [Next.js: Headers](https://nextjs.org/docs/app/api-reference/next-config-js/headers)
- [CSP Evaluator](https://csp-evaluator.withgoogle.com/) - Test your CSP policy

