import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
  type PrecacheEntry,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
};

// Service worker runs outside React/i18next; push payloads supply localized text.
const DEFAULT_NOTIFICATION_TITLE = 'Kho Nhà';
const DEFAULT_ICON_PATH = '/pwa-192x192.png';

interface PushPayload {
  title?: unknown;
  body?: unknown;
  tag?: unknown;
  url?: unknown;
}

function getSafeTargetUrl(rawUrl: unknown): string {
  const fallback = `${self.location.origin}/`;
  if (typeof rawUrl !== 'string') return fallback;
  try {
    const target = new URL(rawUrl, self.location.origin);
    return target.origin === self.location.origin ? target.href : fallback;
  } catch {
    return fallback;
  }
}

function isSameOrigin(url: string): boolean {
  try {
    return new URL(url).origin === self.location.origin;
  } catch {
    return false;
  }
}

function parsePushPayload(event: PushEvent): {
  title: string;
  options: NotificationOptions;
} {
  let payload: PushPayload = {};
  let fallbackBody: string | undefined;

  if (event.data) {
    try {
      const parsed: unknown = event.data.json();
      if (typeof parsed === 'object' && parsed !== null) {
        payload = parsed as PushPayload;
      }
    } catch {
      fallbackBody = event.data.text() || undefined;
    }
  }

  const title =
    typeof payload.title === 'string' && payload.title.trim().length > 0
      ? payload.title
      : DEFAULT_NOTIFICATION_TITLE;

  const body = typeof payload.body === 'string' ? payload.body : fallbackBody;

  const options: NotificationOptions = {
    body,
    icon: DEFAULT_ICON_PATH,
    badge: DEFAULT_ICON_PATH,
    tag: typeof payload.tag === 'string' ? payload.tag : undefined,
    data: { url: getSafeTargetUrl(payload.url) },
  };

  return { title, options };
}

clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));

self.addEventListener('push', (event: PushEvent) => {
  const { title, options } = parsePushPayload(event);
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const data: unknown = event.notification.data;
  const rawUrl =
    typeof data === 'object' && data !== null && 'url' in data
      ? data.url
      : undefined;
  const targetUrl = getSafeTargetUrl(rawUrl);

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if (isSameOrigin(client.url)) {
            if (client.url !== targetUrl) {
              await client.navigate(targetUrl);
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});

self.addEventListener('message', (event: ExtendableMessageEvent) => {
  const data: unknown = event.data;
  if (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    data.type === 'SKIP_WAITING'
  ) {
    void self.skipWaiting();
  }
});
