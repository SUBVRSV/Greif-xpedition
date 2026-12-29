// GREIF XPEDITION Krisenhandbuch - Service Worker
const CACHE = 'greif-V45.57';
// Zum Handbuch gehörende Dateien mit Prüfsumme. Die Zeile schreibt schlank.py, nicht von Hand ändern.
const DATEIEN = ["stil.css?v=33abefb249", "handbuch.js?v=b3337e6aa5", "handbuch2.js?v=1a03ebdf1f", "logo.webp?v=c876766db1", "icon.png?v=5f32ea5a1f", "manifest.json?v=851d827044"];

// Funktioniert auf der eigenen Domain und in einem Unterordner
const BASE = self.location.pathname.replace(/sw\.js$/, '');

// Install: Handbuch und Dateien nur gemeinsam speichern. Fehlt etwas oder passt es nicht zusammen,
// schlägt die Installation fehl und die bisherige Version bleibt vollständig in Betrieb.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const holen = async url => {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error(url + ' ' + res.status);
      return res;
    };
    const seite = await holen(BASE);
    const text = await seite.clone().text();
    if (!DATEIEN.every(d => text.includes('"' + d + '"'))) throw new Error('Seite und Dateien passen nicht zusammen');
    const dateien = await Promise.all(DATEIEN.map(d => holen(BASE + d)));
    const cache = await caches.open(CACHE);
    await Promise.all([cache.put(BASE, seite), ...DATEIEN.map((d, i) => cache.put(BASE + d, dateien[i]))]);
    await self.skipWaiting();
  })());
});

// Activate: alte Caches löschen
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const namen = await caches.keys();
    await Promise.all(namen.filter(n => n.startsWith('greif-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

const merken = (cache, req, res) => {
  if (res && res.status === 200 && res.type === 'basic') return cache.put(req, res.clone());
};

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const pfad = url.pathname.slice(BASE.length);

  // Handbuch: aus dem Speicher, sofort und offline. Neue Fassungen kommen nur über die Installation oben,
  // damit Seite, Gestaltung und Skripte immer aus derselben Version stammen.
  if (req.mode === 'navigate' && (pfad === '' || pfad === 'index.html')) {
    e.respondWith(caches.open(CACHE).then(async cache => (await cache.match(BASE)) || fetch(req)));
    return;
  }

  // Themenseiten und andere Seiten: gespeicherte Fassung sofort, im Hintergrund erneuern, offline notfalls das Handbuch
  if (req.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async cache => {
      const alt = await cache.match(req);
      const netz = fetch(req).then(async res => { await merken(cache, req, res); return res; });
      if (alt) { e.waitUntil(netz.catch(() => {})); return alt; }
      return netz.catch(() => cache.match(BASE));
    }));
    return;
  }

  // Pflanzenfotos: eigener Speicher, der neue Versionen übersteht. Geänderte Fotos brauchen einen neuen Dateinamen.
  if (/^fotos\/.+\.webp$/.test(pfad)) {
    e.respondWith(caches.open('pflanzenfotos-1').then(async cache => {
      const alt = await cache.match(req);
      if (alt) return alt;
      const res = await fetch(req);
      await merken(cache, req, res);
      return res;
    }));
    return;
  }

  // Gestaltung, Skripte, Logo, Manifest: Adresse enthält eine Prüfsumme, der Speicher ist also nie veraltet
  if (/\.(css|js|json|webp|png)$/.test(pfad) && pfad !== 'sw.js' && pfad !== 'preview.png') {
    e.respondWith(caches.open(CACHE).then(async cache => {
      const alt = await cache.match(req);
      if (alt) return alt;
      try {
        const res = await fetch(req);
        await merken(cache, req, res);
        return res;
      } catch (err) {
        const ersatz = await cache.match(req, { ignoreSearch: true });
        if (ersatz) return ersatz;
        throw err;
      }
    }));
  }
});
