// TaskFlow Service Worker for Push Notifications

self.addEventListener("install", (event) => {
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
    if (!event.data) return;

    try {
        const payload = event.data.json();
        const { title, body, icon, badge, tag, data } = payload;

        event.waitUntil(
            self.registration.showNotification(title || "TaskFlow", {
                body: body || "",
                icon: icon || "/icons/icon-192.png",
                badge: badge || "/icons/badge-72.png",
                tag: tag || "taskflow",
                data: data || {},
                vibrate: [100, 50, 100],
                actions: [
                    { action: "open", title: "Open" },
                    { action: "dismiss", title: "Dismiss" },
                ],
            })
        );
    } catch (err) {
        console.error("[SW] Push parse error:", err);
    }
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    if (event.action === "dismiss") return;

    const url = event.notification.data?.url || "/dashboard/notifications";

    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
            // Focus existing window if found
            for (const client of clients) {
                if (client.url.includes("/dashboard") && "focus" in client) {
                    client.navigate(url);
                    return client.focus();
                }
            }
            // Otherwise open new window
            return self.clients.openWindow(url);
        })
    );
});
