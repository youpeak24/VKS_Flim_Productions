// Service worker for the installable app. It caches nothing, so visitors always get the latest
// deployed version. Its only job besides installability is a friendly page when there is no internet.
const OFFLINE = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>You're offline</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f9fafb;color:#111827;text-align:center">
<div style="padding:24px"><h1 style="font-size:22px;margin:0 0 8px">You're offline</h1>
<p style="margin:0 0 20px;color:#4b5563">Check your internet connection and try again.</p>
<a href="" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#111827;color:#fff;text-decoration:none">Try again</a>
</div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(
      () => new Response(OFFLINE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
    ),
  );
});
