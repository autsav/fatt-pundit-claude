// Vercel Routing Middleware: every page on fattpundit.ae shows the "under construction" page
// until the Dubai site is ready (owner's call, 11 Dec 2026). Other hosts pass through.
// Middleware, not a vercel.json rewrite: existing files (/index.html) win over rewrites.
// To go live with the Dubai page instead: rewrite '/' to '/dubai/' and let other paths through.
import { next, rewrite } from '@vercel/functions';

// Pages only: skip build assets (/_astro/), share images (/og/) and anything with a file extension.
export const config = { matcher: '/((?!_astro/|og/|.*\\.).*)' };

export default function middleware(request) {
  const host = new URL(request.url).hostname;
  return host === 'fattpundit.ae' ? rewrite(new URL('/under-construction/', request.url)) : next();
}
