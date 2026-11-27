/* =========================================================
   Portão de entrada.
   O login e a senha NÃO ficam escritos no código (o repositório
   é público): guardamos só um hash PBKDF2 de "email|senha".
   Observação honesta: num site estático isto é uma porta com
   tranca, não um cofre. A proteção de verdade dos dados vem quando
   ligarmos o Supabase Auth + RLS (ver README).
   ========================================================= */
(function () {
  const SALT = "gabriel&naomy::cofre::v1";
  const ITER = 210000;
  const EXPECTED = "67aefd4811b950955e9cc1ba75aaaf3fe6a6662b1746da8c43d0b7826c187f67";
  const KEY = "gn:session";
  const DAYS_REMEMBER = 30;

  async function derive(text) {
    const enc = new TextEncoder();
    const base = await crypto.subtle.importKey("raw", enc.encode(text), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(SALT), iterations: ITER, hash: "SHA-256" }, base, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  const cloud = () => (window.Cloud && Cloud.enabled ? Cloud.client : null);

  async function check(email, password) {
    const c = cloud();
    if (c) {
      // Com o Supabase ligado, quem confere a senha é o Supabase Auth.
      const { error } = await c.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (!error) return true;
      if (/invalid login credentials/i.test(error.message)) return false;
      if (/email not confirmed/i.test(error.message)) throw new Error("Esse usuário ainda não foi confirmado no Supabase (marque “Auto Confirm User”).");
      throw new Error("Não consegui falar com o Supabase. Verifique a internet.");
    }
    if (!window.crypto || !crypto.subtle) throw new Error("Este navegador não permite a verificação segura. Abra pelo Chrome, Edge ou Firefox.");
    const h = await derive(`${email.trim().toLowerCase()}|${password}`);
    return h === EXPECTED;
  }

  function signIn(remember) {
    const until = Date.now() + (remember ? DAYS_REMEMBER * 864e5 : 12 * 36e5);
    const v = JSON.stringify({ until });
    try {
      (remember ? localStorage : sessionStorage).setItem(KEY, v);
    } catch {}
  }

  function localFlag() {
    try {
      const raw = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
      if (!raw) return false;
      return JSON.parse(raw).until > Date.now();
    } catch { return false; }
  }

  async function isSignedIn() {
    if (!localFlag()) return false;
    const c = cloud();
    if (!c) return true;
    // Na nuvem, a sessão do Supabase também precisa estar valendo.
    const { data } = await c.auth.getSession();
    return !!(data && data.session);
  }

  async function signOut() {
    try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch {}
    const c = cloud();
    if (c) await c.auth.signOut();
  }

  window.Auth = { check, signIn, isSignedIn, signOut };
})();
