/*
 * Cloudflare Worker entrypoint for Zemir Popovac's bilingual author website.
 * Static assets are served via Workers Static Assets (env.ASSETS); this Worker
 * handles canonical Norwegian /no redirects, security headers, and structured logs.
 */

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
    const { pathname } = url;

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
