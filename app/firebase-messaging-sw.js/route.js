import { getFirebaseWeb } from '@/lib/settings';

export const dynamic = 'force-dynamic';

// Firebase Cloud Messaging service worker, built with the project's web config.
export async function GET() {
  const fb = await getFirebaseWeb();
  const cfg = fb ? JSON.stringify(fb.config) : 'null';
  const js = `/* BK Movie push service worker */
const cfg = ${cfg};
if (cfg) {
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
  firebase.initializeApp(cfg);
  firebase.messaging();
}
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var link = (e.notification.data && e.notification.data.FCM_MSG && e.notification.data.FCM_MSG.notification && e.notification.data.FCM_MSG.notification.click_action) || '/inbox';
  e.waitUntil(clients.openWindow(link));
});
`;
  return new Response(js, { headers: { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-cache', 'Service-Worker-Allowed': '/' } });
}
