/* Network first with a 3-second timeout, then the copy on this phone.
   Updates still arrive whenever the network is quick; a slow gym
   connection or no signal opens the saved copy instead of failing. */
const CACHE = "aisle-v1798453060";
const SHELL = ["./", "./index.html", "./app.js", "./manifest.json", "./icon-180.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const cached = () => caches.match(e.request, { ignoreSearch: true })
    .then((m) => m || (e.request.mode === "navigate" ? caches.match("./index.html") : undefined));
  const network = fetch(e.request).then((r) => {
    if (r && (r.ok || r.type === "opaque")) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  });
  const timeout = new Promise((res) => setTimeout(() => cached().then((m) => m && res(m)), 3000));
  e.respondWith(Promise.race([network.catch(() => cached()), timeout]).then((r) => r || cached()));
});
