/* eslint-disable no-restricted-globals */
const VERSION = 'eduadmin-pwa-v3';
const APP_CACHE = `${VERSION}-app`;
const API_CACHE = `${VERSION}-api`;
const FALLBACK_CATALOG = '/offline-data/api-fallbacks.json';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(['/', FALLBACK_CATALOG])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith('eduadmin-pwa-') && key !== APP_CACHE && key !== API_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstApi(request, url));
    return;
  }

  if (request.method === 'GET' && url.origin === self.location.origin) {
    event.respondWith(networkFirstApp(request));
  }
});

async function networkFirstApi(request, url) {
  let cacheKey;
  try {
    // Clone the request for fetching before we read the body of the original request
    // to prevent the original request body from becoming unusable.
    const fetchRequest = request.clone();
    cacheKey = await apiCacheKey(request);
    const response = await fetch(fetchRequest);
    if (response.ok) {
      const cache = await caches.open(API_CACHE);
      await cache.put(cacheKey, response.clone());
      return response;
    }
    return offlineApiResponse(request, url, cacheKey);
  } catch {
    return offlineApiResponse(request, url, cacheKey);
  }
}

async function offlineApiResponse(request, url, cacheKey) {
  const cache = await caches.open(API_CACHE);
  const cachedResponse = cacheKey ? await cache.match(cacheKey) : undefined;
  if (cachedResponse) return cachedResponse;

  const fallback = await staticApiResponse(request, url);
  if (fallback) return fallback;

  return new Response(
    JSON.stringify({ detail: 'Offline data is not available for this request.' }),
    {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    },
  );
}

async function apiCacheKey(request) {
  const url = new URL(request.url);
  const body = ['GET', 'HEAD'].includes(request.method) ? '' : await request.text();
  const bodyHash = body ? await digest(body) : '';
  const authorization = request.headers.get('Authorization');
  const authorizationHash = authorization ? await digest(authorization) : '';
  url.searchParams.set('__pwa_method', request.method);
  if (bodyHash) url.searchParams.set('__pwa_body', bodyHash);
  if (authorizationHash) url.searchParams.set('__pwa_auth', authorizationHash);
  return new Request(url.toString());
}

async function digest(value) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function staticApiResponse(request, url) {
  // Check the dedicated app cache first. This also makes a cache-version upgrade
  // deterministic instead of depending on a cross-cache lookup.
  const appCache = await caches.open(APP_CACHE);
  const fallbackCatalog =
    (await appCache.match(FALLBACK_CATALOG)) || (await caches.match(FALLBACK_CATALOG));
  if (!fallbackCatalog) return undefined;

  const catalog = await fallbackCatalog.json();
  const route = apiRoute(url.pathname);
  const key = `${request.method} ${route}`;
  const entry =
    catalog[key] ||
    (request.method === 'GET' && /^\/students\/[^/]+$/.test(route)
      ? catalog['GET /students/{studentId}']
      : undefined);
  if (!entry) return undefined;

  const body =
    route === '/students' && request.method === 'GET'
      ? paginatedStudents(entry.body, url)
      : entry.body;
  return new Response(JSON.stringify(body), {
    status: entry.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function apiRoute(pathname) {
  return pathname.replace(/^\/api(?:\/v1)?/, '') || '/';
}

function paginatedStudents(data, url) {
  const status = url.searchParams.get('status');
  const search = url.searchParams.get('search')?.toLowerCase();
  const matchingStudents = data.students.filter(
    (student) =>
      (!status || student.status === status) &&
      (!search ||
        student.name.toLowerCase().includes(search) ||
        student.studentId.toLowerCase().includes(search)),
  );
  const pageSize = Number(url.searchParams.get('limit')) || data.pageSize;
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const totalPages = Math.max(1, Math.ceil(matchingStudents.length / pageSize));
  return {
    students: matchingStudents.slice((page - 1) * pageSize, page * pageSize),
    totalStudents: matchingStudents.length,
    page: Math.min(page, totalPages),
    pageSize,
    totalPages,
  };
}

async function networkFirstApp(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(APP_CACHE);
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) return cachedResponse;
    if (request.mode === 'navigate') return caches.match('/');
    return Response.error();
  }
}
