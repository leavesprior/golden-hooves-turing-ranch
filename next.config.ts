import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === 'development';
// Plain-HTTP LAN canary (next start on the LAN): serve the dev-grade CSP so
// upgrade-insecure-requests/HSTS don't blank the site. Never set in production.
const isLanCanary = process.env.LAN_CANARY === '1';

const siteCsp = isDev || isLanCanary
  ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' ws:; media-src 'self'; frame-src https://my.matterport.com https://www.google.com/maps/embed; frame-ancestors 'self' https://my.matterport.com"
  : "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self'; frame-src https://my.matterport.com https://www.google.com/maps/embed; frame-ancestors 'self' https://my.matterport.com; upgrade-insecure-requests";
// /xr (Out of Time): same two widenings as src/lib/siteCsp.ts XR_CSP — the
// IWSDK bundle compiles WebAssembly it embeds as a data: URL. Must agree with
// middleware: where both headers reach the browser, both policies apply.
const xrCsp = siteCsp
  .replace("script-src 'self' 'unsafe-inline'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'")
  .replace("connect-src 'self'", "connect-src 'self' data:");

const nextConfig: NextConfig = {
  // Short, remote-friendly address for the ranch TV: /tv sends the TV browser to the
  // house-only welcome page on the ranch Pi (LAN address, reachable only on the ranch
  // network). Temporary (307) on purpose so the target can change later.
  async redirects() {
    return [
      { source: '/tv', destination: 'http://192.168.70.70:8780/tv.html', permanent: false },
    ];
  },
  // Out of Time (XR): a static IWSDK build copied into public/xr (see xr/README.md).
  async rewrites() {
    return [{ source: '/xr', destination: '/xr/index.html' }];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self)',
          },
          {
            key: 'Content-Security-Policy',
            value: siteCsp,
          },
        ],
      },
      // Later rules override earlier ones for the same header key.
      ...['/xr', '/xr/:path*'].map(source => ({ source, headers: [{ key: 'Content-Security-Policy', value: xrCsp }] })),
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
};

export default nextConfig;
