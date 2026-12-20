/*
 * Cloudflare Worker entrypoint for Zemir Popovac's bilingual author website.
 * Static assets are served via Workers Static Assets (env.ASSETS); this Worker
 * handles canonical www -> apex and /no -> / redirects, security headers, structured logs,
 * and the contact form endpoint (Turnstile check, then email to Zemir).
 */

const CANONICAL_ORIGIN = 'https://zemirpopovac.com';
const CONTACT_PATH = '/api/contact';
const TURNSTILE_ACTION = 'contact';
const MAX_BODY_BYTES = 32 * 1024;
const LIMITS = { name: 100, email: 200, phone: 40, message: 5000 } as const;
const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

type ContactResult = { ok: true } | { ok: false; error: string };

interface SiteverifyResult {
  success: boolean;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
  metadata?: { result_with_testing_key?: boolean };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Trim, drop control characters (keeping newlines in multi-line fields) and cap the length. */
function cleanField(value: ReturnType<FormData["get"]>, max: number, multiline = false): string {
  if (typeof value !== 'string') return '';
  const pattern = multiline ? /[\u0000-\u0009\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  const cleaned = value.replace(/\r\n?/g, '\n').replace(pattern, multiline ? '' : ' ').trim();
  return cleaned.length > max ? '' : cleaned;
}

async function verifyTurnstile(token: string, request: Request, env: Env): Promise<boolean> {
  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES ?? '')
      .split(',')
      .map((hostname) => hostname.trim())
      .filter(Boolean),
  );
  if (!env.TURNSTILE_SECRET || expectedHostnames.size === 0 || token.length === 0 || token.length > 2048) {
    return false;
  }

  let result: SiteverifyResult;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: request.headers.get('CF-Connecting-IP') ?? '',
      }),
    });
    if (!response.ok) throw new Error(`siteverify ${response.status}`);
    result = await response.json();
  } catch (error) {
    console.error(JSON.stringify({ event: 'contact_turnstile_unreachable', error: String(error) }));
    return false; // fail closed
  }

  // Cloudflare's test keys return no action; they are accepted only where explicitly allowed (local dev).
  const isTestKey = result.metadata?.result_with_testing_key === true;
  if (isTestKey && env.TURNSTILE_ALLOW_TEST_KEYS !== 'true') return false;

  const passed =
    result.success === true &&
    (isTestKey || result.action === TURNSTILE_ACTION) &&
    typeof result.hostname === 'string' &&
    expectedHostnames.has(result.hostname);

  if (!passed) {
    console.warn(JSON.stringify({ event: 'contact_turnstile_rejected', codes: result['error-codes'] ?? [], action: result.action, hostname: result.hostname }));
  }
  return passed;
}

async function handleContact(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const wantsJson = (request.headers.get('Accept') ?? '').includes('application/json');

  const reply = (result: ContactResult, status: number, lang = 'nb'): Response => {
    if (wantsJson) {
      return Response.json(result, { status, headers: { 'Cache-Control': 'no-store' } });
    }
    // Plain form post (no JavaScript): go back to the form.
    const page = lang === 'en' ? '/en/#contact' : '/#kontakt';
    return Response.redirect(new URL(page, url.origin).toString(), 303);
  };

  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
  }

  // Only accept posts from this site's own pages.
  const origin = request.headers.get('Origin');
  if (origin && origin !== url.origin) {
    return reply({ ok: false, error: 'forbidden' }, 403);
  }

  const contentLength = Number(request.headers.get('Content-Length') ?? '0');
  if (contentLength > MAX_BODY_BYTES) {
    return reply({ ok: false, error: 'too_large' }, 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ ok: false, error: 'bad_request' }, 400);
  }

  const lang = form.get('lang') === 'en' ? 'en' : 'nb';

  // Honeypot: real visitors never see or fill this field. Pretend success so bots learn nothing.
  if (cleanField(form.get('website'), 200)) {
    console.log(JSON.stringify({ event: 'contact_honeypot', lang }));
    return reply({ ok: true }, 200, lang);
  }

  const token = form.get('cf-turnstile-response');
  if (typeof token !== 'string' || !(await verifyTurnstile(token, request, env))) {
    return reply({ ok: false, error: 'verification_failed' }, 403, lang);
  }

  const name = cleanField(form.get('name'), LIMITS.name);
  const email = cleanField(form.get('email'), LIMITS.email);
  const phone = cleanField(form.get('phone'), LIMITS.phone);
  const message = cleanField(form.get('message'), LIMITS.message, true);

  if (!name || !message || !EMAIL_PATTERN.test(email)) {
    return reply({ ok: false, error: 'invalid_input' }, 400, lang);
  }

  const languageLabel = lang === 'en' ? 'engelsk side' : 'norsk side';
  const textBody = [
    `Ny melding fra kontaktskjemaet på zemirpopovac.com (${languageLabel}).`,
    '',
    `Navn: ${name}`,
    `E-post: ${email}`,
    `Telefon: ${phone || '–'}`,
    '',
    message,
    '',
    '—',
    'Svar på denne e-posten for å svare avsenderen direkte.',
  ].join('\n');

  const htmlBody = `<p>Ny melding fra kontaktskjemaet på zemirpopovac.com (${languageLabel}).</p>
<table cellpadding="4" style="border-collapse:collapse">
<tr><td><strong>Navn</strong></td><td>${escapeHtml(name)}</td></tr>
<tr><td><strong>E-post</strong></td><td><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
<tr><td><strong>Telefon</strong></td><td>${escapeHtml(phone || '–')}</td></tr>
</table>
<p style="white-space:pre-wrap">${escapeHtml(message)}</p>
<p style="color:#526371">Svar på denne e-posten for å svare avsenderen direkte.</p>`;

  try {
    const sent = await env.EMAIL.send({
      to: env.CONTACT_TO,
      from: { email: env.CONTACT_FROM, name: 'Kontaktskjema – zemirpopovac.com' },
      replyTo: { email, name },
      subject: `Ny henvendelse fra ${name}`,
      text: textBody,
      html: htmlBody,
    });
    console.log(JSON.stringify({ event: 'contact_sent', lang, messageId: sent.messageId }));
    return reply({ ok: true }, 200, lang);
  } catch (error) {
    const code = error instanceof Error && 'code' in error ? String(error.code) : undefined;
    console.error(JSON.stringify({ event: 'contact_send_failed', code, error: error instanceof Error ? error.message : String(error) }));
    return reply({ ok: false, error: 'send_failed' }, 502, lang);
  }
}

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

    if (pathname === CONTACT_PATH) {
      return applySecurityHeaders(await handleContact(request, env), pathname);
    }

    const assetResponse = await env.ASSETS.fetch(request);
    return applySecurityHeaders(assetResponse, pathname);
  },
} satisfies ExportedHandler<Env>;
