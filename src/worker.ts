/*
 * Cloudflare Worker entrypoint for Zemir Popovac's bilingual author website.
 * Static assets are served via Workers Static Assets (env.ASSETS); this Worker
 * handles canonical www -> apex and /no -> / redirects, security headers, and structured logs.
 */

const CANONICAL_ORIGIN = 'https://zemirpopovac.com';

function applySecurityHeaders(response: Response, pathname: string): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (pathname.startsWith('/en')) {
    headers.set('Content-Language', 'en');
  } else {
    headers.set('Content-Language', 'nb');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { hostname, pathname, search } = url;

    // Canonicalize www.zemirpopovac.com -> zemirpopovac.com
    if (hostname === 'www.zemirpopovac.com') {
      const target = `${CANONICAL_ORIGIN}${pathname}${search}`;
      console.log(JSON.stringify({ event: 'redirect_www', from: url.toString(), to: target }));
      return Response.redirect(target, 301);
    }

    // Redirect legacy or explicit /no paths cleanly to canonical Norwegian root
    if (pathname === '/no' || pathname === '/no/') {
      console.log(JSON.stringify({ event: 'redirect', from: pathname, to: '/' }));
      return Response.redirect(new URL('/', url.origin).toString(), 301);
    }

    if (pathname.startsWith('/no/')) {
      const target = pathname.slice(3) || '/';
      console.log(JSON.stringify({ event: 'redirect', from: pathname, to: target }));
      return Response.redirect(new URL(target, url.origin).toString(), 301);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return applySecurityHeaders(assetResponse, pathname);
  },
} satisfies ExportedHandler<Env>;
