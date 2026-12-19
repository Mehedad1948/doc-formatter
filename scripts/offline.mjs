import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const root = path.resolve("out");
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = await Promise.all(entries.map(e => e.isDirectory() ? files(path.join(dir, e.name)) : path.join(dir, e.name)));
  return result.flat();
}
const staticFiles = (await files(path.join(root, "_next", "static"))).filter(file => !file.endsWith(".map"));
const assets = [...staticFiles, ...["index.html", "manifest.webmanifest", "favicon.ico", "icon-192.png", "icon-512.png"].map(file => path.join(root, file))].sort();
const hash = createHash("sha256");
for (const file of assets) hash.update(await readFile(file));
const urls = ["/", ...assets.filter(file => file !== path.join(root, "index.html")).map(file => "/" + path.relative(root, file).split(path.sep).map(encodeURIComponent).join("/"))];
const script = `
const CACHE = "tableform-${hash.digest("hex").slice(0, 16)}";
const ASSETS = ${JSON.stringify(urls)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("tableform-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === "navigate") return (await cache.match("/")) || fetch(event.request);
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    return fetch(event.request);
  }));
});
`;
await writeFile(path.join(root, "sw.js"), script);
console.log("Offline service worker generated.");


