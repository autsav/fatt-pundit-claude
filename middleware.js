// Vercel Routing Middleware: every page on fattpundit.ae shows the "under construction" page
// until the Dubai site is ready (owner's call, 11 Dec 2026). Other hosts pass through.
// Middleware, not a vercel.json rewrite: existing files (/index.html) win over rewrites.
// To go live with the Dubai page instead: rewrite '/' to '/dubai/' and let other paths through.
import { next, rewrite } from '@vercel/functions';

// Build assets never need the check. Everything else is sorted below: a path-to-regexp matcher
// that also excluded "has a dot" let /index.html, /styleguide/index.html etc. serve full preview pages.
export const config = { matcher: '/((?!_astro/).*)' };

/** A file other than a page (image, video, icon, manifest, robots.txt): served as is. */
const isAsset = (path) => /\.[a-z0-9]+$/i.test(path) && !/\.html?$/i.test(path);

export default function middleware(request) {
  const url = new URL(request.url);
  if (url.hostname !== 'fattpundit.ae' || isAsset(url.pathname) || url.pathname === '/under-construction/') return next();
  return rewrite(new URL('/under-construction/', request.url));
}
