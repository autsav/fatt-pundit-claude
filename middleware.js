// Vercel Routing Middleware: fattpundit.ae shows the Dubai page at its root.
// A vercel.json rewrite can't do this: the home page file at / wins over rewrites.
import { next, rewrite } from '@vercel/functions';

export const config = { matcher: '/' };

export default function middleware(request) {
  const host = new URL(request.url).hostname;
  return host === 'fattpundit.ae' ? rewrite(new URL('/dubai/', request.url)) : next();
}
