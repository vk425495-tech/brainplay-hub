/**
 * Shared environment config for Web and Capacitor Android/iOS builds.
 * Inside the native app, window.location.origin is https://localhost,
 * so API, WebSocket, and WhatsApp share links automatically point to the live server.
 */
export const LIVE_ORIGIN = 'https://brainplayhub.cloud.run';

export function isNativeApp() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
  );
}

export function getApiBaseUrl() {
  return isNativeApp() ? LIVE_ORIGIN : '';
}

export function getWsUrl() {
  if (isNativeApp()) return 'wss://brainplayhub.cloud.run/ws';
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

export function getShareOrigin() {
  return isNativeApp() ? LIVE_ORIGIN : window.location.origin;
}
