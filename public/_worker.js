/**
 * Cloudflare Pages advanced-mode worker.
 * Canonical redirect + security & caching headers for salary.shivrajsinh.in.
 */
const CANONICAL_HOST = 'salary.shivrajsinh.in';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname.endsWith('.pages.dev')) {
      url.hostname = CANONICAL_HOST;
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }

    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('X-Frame-Options', 'DENY');
    headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    const ct = headers.get('content-type') || '';
    if (url.pathname.startsWith('/_astro/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (ct.includes('text/html')) {
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
};
