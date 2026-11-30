/* =========================================================
   Service worker do Gabriel & Naomy.
   Só cuida das notificações (não guarda o site em cache, para
   nunca mostrar uma versão velha depois de uma atualização).
   ========================================================= */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

// Chegou um aviso do servidor (Supabase): mostra a notificação
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: "Gabriel & Naomy", body: event.data && event.data.text() }; }
  const title = data.title || "Gabriel & Naomy";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "",
    icon: "assets/icon-192.png",
    badge: "assets/icon-192.png",
    tag: data.tag || undefined,
    renotify: !!data.tag,
    data: { url: data.url || "./" },
  }));
});

// Tocou na notificação: abre (ou traz para frente) o site na seção certa
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data && event.notification.data.url ? event.notification.data.url : "./", self.registration.scope).href;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) { await w.focus(); try { await w.navigate(target); } catch {} return; }
    }
    await self.clients.openWindow(target);
  })());
});
