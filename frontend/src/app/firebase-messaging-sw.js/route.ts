import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
  if (Object.values(config).some((value) => !value)) {
    return new NextResponse("Firebase client config is not set.", { status: 503 });
  }

  const firebaseVersion = "13.5.1";
  const script = `
    importScripts("https://www.gstatic.com/firebasejs/${firebaseVersion}/firebase-app-compat.js");
    importScripts("https://www.gstatic.com/firebasejs/${firebaseVersion}/firebase-messaging-compat.js");
    firebase.initializeApp(${JSON.stringify(config)});
    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      const data = payload.data || {};
      self.registration.showNotification(data.title || "Campus Enrollment", {
        body: data.body || "You have a new alert.",
        icon: "/facebridge-logo1.jpeg",
        data: { href: data.href || "/notifications" },
      });
    });
    self.addEventListener("notificationclick", (event) => {
      event.notification.close();
      const requestedPath = event.notification.data && event.notification.data.href;
      const destination = typeof requestedPath === "string" && requestedPath.startsWith("/") && !requestedPath.startsWith("//")
        ? new URL(requestedPath, self.location.origin).href
        : new URL("/notifications", self.location.origin).href;
      event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
        const existing = windows.find((client) => client.url.startsWith(self.location.origin));
        return existing ? existing.focus().then(() => existing.navigate(destination)) : clients.openWindow(destination);
      }));
    });
  `;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "Service-Worker-Allowed": "/",
    },
  });
}
