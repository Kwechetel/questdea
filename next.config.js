/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  // Optimize compilation
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  // Disable ESLint during builds to avoid config issues
  eslint: {
    ignoreDuringBuilds: true,
  },
  // SWC minification is enabled by default in Next.js 15+
  // No need to specify swcMinify (deprecated)

  // Production-grade security headers
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/:path*",
        headers: [
          // Content Security Policy (CSP)
          // Prevents XSS attacks by controlling which resources can be loaded
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // Allow scripts from same origin and 'unsafe-inline' for Next.js (required for inline scripts)
              // 'unsafe-eval' is needed for Next.js development mode and some MUI features
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live https://*.vercel-insights.com https://*.vercel-scripts.com",
              // Allow styles from same origin, Google Fonts, and inline styles (required for MUI)
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              // Allow fonts from same origin and Google Fonts
              "font-src 'self' https://fonts.gstatic.com data:",
              // Allow images from same origin, data URIs, and blob URIs (for Next.js Image component)
              "img-src 'self' data: blob: https:",
              // Allow connections to same origin and Vercel analytics
              "connect-src 'self' https://vercel.live https://*.vercel-insights.com https://*.vercel-analytics.com https://*.vercel-scripts.com wss://*.vercel.live",
              // Allow media from same origin and data URIs
              "media-src 'self' data:",
              // Allow object/embed/iframe - none allowed (prevents clickjacking via iframes)
              "object-src 'none'",
              // Allow base URI - same origin only
              "base-uri 'self'",
              // Allow form actions - same origin only (prevents form hijacking)
              "form-action 'self'",
              // Allow frame ancestors - none (prevents clickjacking)
              "frame-ancestors 'none'",
              // Allow Web Audio API for WhatsApp widget typing sounds
              "worker-src 'self' blob:",
              // Upgrade insecure requests in production
              ...(process.env.NODE_ENV === "production" ? ["upgrade-insecure-requests"] : []),
            ].join("; "),
          },
          // X-Frame-Options
          // Prevents clickjacking attacks by blocking the page from being embedded in iframes
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          // X-Content-Type-Options
          // Prevents MIME type sniffing attacks by forcing browsers to respect declared content types
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          // Referrer-Policy
          // Controls how much referrer information is sent with requests
          // "strict-origin-when-cross-origin" sends full URL for same-origin, origin only for HTTPS->HTTPS, nothing for HTTPS->HTTP
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Permissions-Policy (formerly Feature-Policy)
          // Controls which browser features and APIs can be used
          {
            key: "Permissions-Policy",
            value: [
              "camera=()",
              "microphone=()",
              "geolocation=()",
              "interest-cohort=()", // Blocks FLoC tracking
              "payment=()",
              "usb=()",
              "magnetometer=()",
              "gyroscope=()",
              "accelerometer=()",
            ].join(", "),
          },
          // X-XSS-Protection (legacy, but still useful for older browsers)
          // Enables XSS filtering in browsers that support it
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          // Strict-Transport-Security (HSTS)
          // Forces browsers to use HTTPS for all future requests (only in production with HTTPS)
          ...(process.env.NODE_ENV === "production"
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

module.exports = nextConfig;

