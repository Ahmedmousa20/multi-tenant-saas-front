// Cloudflare Worker (static assets + API proxy): one address for the site and its API.
//
// The Angular build is served by Cloudflare as static assets (wrangler.jsonc), the .NET API runs on another
// server (BACKEND_ORIGIN). The browser still talks to a single address (admin.mosatec.com/api/...,
// mosatec.com/api/...), exactly as when the API served the build from its wwwroot, so the API keeps working unchanged:
//   - the tenant is resolved from the host the visitor opened (sent in X-Forwarded-Host),
//   - the login cookies belong to that host and the front can read mtsaas_user_data,
//   - the CSRF check sees the same origin, and no CORS is needed,
//   - SignalR (/api/hubs/notifications) is proxied too, WebSocket included.
// wrangler.jsonc runs this script only for /api/*, /uploads/* and /store/*: every other file is served directly,
// and unknown addresses open index.html (not_found_handling: single-page-application).
//
// Setting (Worker > Settings > Variables and Secrets, type Text):
//   BACKEND_ORIGIN  the address of the API server, for example https://mtsaas-api.runasp.net (no path, no trailing slash)

const PRODUCT_PAGE = /^\/store\/[^/]+\/p\/\d+\/?$/;

// public/_headers covers the files Cloudflare serves directly; pages answered through this script get the same
// protections here (keep both, and the API's Security/SecurityHeadersMiddleware.cs, in step).
const PAGE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Content-Security-Policy':
    "default-src 'self'; " +
    "script-src 'self' https://challenges.cloudflare.com 'unsafe-hashes' 'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' data: https://fonts.gstatic.com; " +
    "img-src 'self' data: blob: https:; " +
    "connect-src 'self'; " +
    'frame-src https://challenges.cloudflare.com; ' +
    "frame-ancestors 'none'; " +
    "base-uri 'self'; " +
    "form-action 'self'; " +
    "object-src 'none'",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const isApi = path === '/api' || path.startsWith('/api/') || path.startsWith('/uploads/');
    const isProductPage = request.method === 'GET' && PRODUCT_PAGE.test(path);

    if (!isApi && !isProductPage) {
      return withPageHeaders(await env.ASSETS.fetch(request));
    }

    if (!env.BACKEND_ORIGIN) {
      if (isProductPage) return withPageHeaders(await env.ASSETS.fetch(request));
      return new Response('BACKEND_ORIGIN is not set in the Worker settings', { status: 502 });
    }

    if (isProductPage) {
      return withPageHeaders(await productPage(request, env, url));
    }

    return fetch(backendUrl(env, url), {
      method: request.method,
      headers: forwardedHeaders(request, url),
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : request.body,
      // A redirect of the API (for example http -> https) must not send the browser to the API server itself
      redirect: 'manual',
    });
  },
};

function backendUrl(env, url) {
  return env.BACKEND_ORIGIN.replace(/\/+$/, '') + url.pathname + url.search;
}

// The original host, scheme and client address, which the API believes only from Cloudflare's addresses
// (ReverseProxy:KnownNetworks in the API settings).
function forwardedHeaders(request, url) {
  const headers = new Headers(request.headers);
  headers.set('X-Forwarded-Host', url.host);
  headers.set('X-Forwarded-Proto', url.protocol.replace(':', ''));
  const clientIp = request.headers.get('CF-Connecting-IP');
  if (clientIp) headers.set('X-Forwarded-For', clientIp);
  return headers;
}

function withPageHeaders(response) {
  if (!(response.headers.get('Content-Type') || '').includes('text/html')) return response;
  const result = new Response(response.body, response);
  for (const [name, value] of Object.entries(PAGE_HEADERS)) result.headers.set(name, value);
  return result;
}

// The shared product address (/store/{store}/p/{id}): link previews (WhatsApp, Facebook) do not run JavaScript,
// so the meta tags (title, description, image, price) must already be in the HTML.
// The API builds those tags (StorePagesController); they are put into this site's index.html here.
// Any failure returns the plain index.html: the Angular application then shows the product as usual.
async function productPage(request, env, url) {
  const indexResponse = await env.ASSETS.fetch(new Request(new URL('/', url), request));

  try {
    const apiResponse = await fetch(backendUrl(env, url), {
      method: 'GET',
      headers: forwardedHeaders(request, url),
      redirect: 'manual',
    });
    if (!apiResponse.ok) return indexResponse;

    const apiHtml = await apiResponse.text();
    const head = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(apiHtml);
    // Only the tags the API adds: the API's own copy of index.html (if it still has one) is ignored
    const tags = head
      ? head[1]
          .split('\n')
          .filter((line) => /^\s*<(title|meta (name|property)=)/i.test(line))
          .join('\n')
      : '';
    if (!/<title>/i.test(tags)) return indexResponse;

    let html = await indexResponse.text();
    html = html.replace(/<title>[\s\S]*?<\/title>/i, '');
    html = html.replace(/<\/head>/i, tags + '\n</head>');

    const headers = new Headers(indexResponse.headers);
    headers.set('Content-Type', 'text/html; charset=utf-8');
    headers.set('Cache-Control', 'no-cache');
    headers.delete('Content-Length');
    headers.delete('ETag');
    return new Response(html, { status: 200, headers });
  } catch {
    return indexResponse;
  }
}
