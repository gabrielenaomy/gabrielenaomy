/* =========================================================
   Avisos no celular (Web Push).
   - Cada aparelho "assina" os avisos e guarda a assinatura na
     tabela push_subscriptions do Supabase, junto com quem usa
     aquele celular (Gabriel ou Naomy).
   - Quando alguém cria algo novo, o site chama a função "notify"
     do Supabase, que avisa o OUTRO (nunca quem criou).
   - Todo dia a função também roda sozinha (cron) e avisa dos
     aniversários dos Marcos e das cartinhas que abrem hoje.
   No iPhone só funciona com o site adicionado à Tela de Início
   (iOS 16.4 ou mais novo).
   ========================================================= */
(function () {
  const cfg = window.GN_CONFIG || {};
  const VAPID = (cfg.vapidPublicKey || "").trim();
  const WHO_KEY = "gn:who";
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const cloud = () => (window.Cloud && Cloud.enabled && window.Store && Store.backend === "supabase" ? Cloud.client : null);
  let reg = null;

  const who = () => { try { return localStorage.getItem(WHO_KEY); } catch { return null; } };
  const setWho = (v) => { try { localStorage.setItem(WHO_KEY, v); } catch {} };

  function b64u(s) {
    const pad = "=".repeat((4 - (s.length % 4)) % 4);
    const raw = atob((s + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
  async function idFor(endpoint) {
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 40);
  }

  async function register() {
    if (!("serviceWorker" in navigator)) return null;
    try { reg = await navigator.serviceWorker.register("sw.js", { scope: "./" }); } catch (e) { console.warn("service worker", e); }
    return reg;
  }
  async function currentSub() {
    if (!supported) return null;
    reg = reg || (await navigator.serviceWorker.getRegistration());
    return reg ? reg.pushManager.getSubscription() : null;
  }

  /** needs-cloud | not-configured | needs-install | unsupported | denied | off | on */
  async function status() {
    if (!cloud()) return "needs-cloud";
    if (!VAPID) return "not-configured";
    if (isIOS && !standalone()) return "needs-install";
    if (!supported) return "unsupported";
    if (Notification.permission === "denied") return "denied";
    return (await currentSub()) ? "on" : "off";
  }

  async function save(sub) {
    const c = cloud();
    if (!c || !sub) return;
    const json = sub.toJSON();
    const { error } = await c.from("push_subscriptions").upsert({
      id: await idFor(json.endpoint),
      data: { sub: json, who: who(), ua: navigator.userAgent.slice(0, 140) },
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error(/relation|does not exist|schema cache/i.test(error.message) ? "Falta criar a tabela dos avisos no Supabase (supabase/notifications.sql)." : "Não consegui salvar o aviso no Supabase.");
  }

  async function enable(person) {
    if (person) setWho(person);
    const perm = await Notification.requestPermission();
    if (perm !== "granted") throw new Error("Os avisos não foram permitidos neste celular.");
    await register();
    const ready = await navigator.serviceWorker.ready;
    let sub = await ready.pushManager.getSubscription();
    if (!sub) sub = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
    await save(sub);
    return sub;
  }

  async function disable() {
    const sub = await currentSub();
    if (!sub) return;
    const id = await idFor(sub.endpoint);
    try { await sub.unsubscribe(); } catch {}
    const c = cloud();
    if (c) await c.from("push_subscriptions").delete().eq("id", id);
  }

  async function invoke(body) {
    const c = cloud();
    if (!c) return { error: "sem nuvem" };
    try {
      const { data, error } = await c.functions.invoke("notify", { body });
      if (error) throw error;
      return { data };
    } catch (e) {
      console.warn("aviso não enviado:", e && e.message ? e.message : e);
      return { error: e };
    }
  }

  /** Avisa o outro que algo novo chegou. Nunca trava o site se falhar. */
  function event(p) {
    if (!cloud()) return;
    invoke({ mode: "event", from: who(), title: p.title, body: p.body || "", url: p.url || "./" });
  }

  async function test() {
    const sub = await currentSub();
    if (!sub) throw new Error("Ative os avisos primeiro.");
    const r = await invoke({ mode: "test", id: await idFor(sub.endpoint) });
    if (r.error) throw new Error("A função de avisos ainda não está no Supabase (veja o README).");
  }

  // Ao abrir o site: registra o service worker e renova a assinatura (o endereço pode mudar)
  async function boot() {
    if (!supported) return;
    await register();
    try { const sub = await currentSub(); if (sub && cloud()) await save(sub); } catch (e) { console.warn(e); }
  }

  window.Notify = { status, enable, disable, event, test, who, setWho, boot, isIOS, standalone };
})();
