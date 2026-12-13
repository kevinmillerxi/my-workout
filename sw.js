// GitHub Actions stamps this value with the commit SHA. Bump it for branch hosting.
const CACHE_VERSION = "2.0.0";
const BASE = self.registration.scope;
const CACHE_PREFIX = `my-workout:${BASE}:`;
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;
const asset = (path) => new URL(path, BASE).href;

const ILLUSTRATIONS = [
  "leg-press", "hamstring-curl", "step-up", "calf-raise", "hip-abduction",
  "single-leg-balance", "heel-to-toe", "chest-press", "cable-row", "lat-pulldown",
  "biceps-curl", "triceps-pushdown", "pallof-press", "sit-to-stand",
  "band-pull-apart", "shoulder-mobility",
  "incline-chest-press", "lateral-raise", "wall-slides", "tandem-stance",
  "spinal-extensor-activation", "hip-shoulder-mobility",
];

const FILES = new Set([
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./program.js",
  "./storage.js",
  "./training.js",
  "./training-ui.js",
  "./ui.js",
  "./progress.js",
  "./manifest.webmanifest",
  "./assets/hero.webp",
  "./assets/manrope-latin.woff2",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  ...ILLUSTRATIONS.map((name) => `./assets/exercises/${name}.webp`),
].map(asset));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => (
    cache.addAll([...FILES].map((url) => new Request(url, { cache: "reload" })))
  )));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  if (FILES.has(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      return await cache.match(url.href) ?? fetch(event.request);
    })());
  }
});
