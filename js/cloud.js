/* =========================================================
   Nuvem (Supabase).
   Liga sozinho quando js/config.js tem a URL e a chave pública.
   ========================================================= */
(function () {
  const cfg = window.GN_CONFIG || {};
  const url = (cfg.supabaseUrl || "").trim();
  const key = (cfg.supabaseAnonKey || "").trim();
  const enabled = !!(url && key);
  let client = null;

  if (enabled) {
    if (/service_role|sb_secret_/.test(key)) {
      console.error("js/config.js: essa é a chave secreta. Use a chave pública (anon / publishable).");
    } else if (!window.supabase || !window.supabase.createClient) {
      console.error("Não consegui carregar a biblioteca do Supabase. Verifique a internet.");
    } else {
      client = window.supabase.createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: "gn:supabase-auth" },
      });
    }
  }

  /** Copia o que está salvo neste aparelho para a nuvem. Não apaga nada daqui. */
  async function uploadLocal() {
    if (!client) throw new Error("A nuvem não está ligada.");
    const L = Store.LocalAdapter;
    let total = 0;
    for (const col of ["days", "moments", "letters", "dreams"]) {
      const rows = (await L.readAll(col)).filter((r) => !r.example);
      if (!rows.length) continue;
      const { error } = await client.from(col).upsert(rows.map((r) => ({ id: r.id, data: r, updated_at: r.updatedAt || new Date().toISOString() })));
      if (error) throw error;
      total += rows.length;
    }
    const local = await L.readSettings();
    if (Object.keys(local).length) {
      const { data } = await client.from("settings").select("data").eq("id", "main").maybeSingle();
      const merged = { ...local, ...((data && data.data) || {}) };
      const { error } = await client.from("settings").upsert({ id: "main", data: merged, updated_at: new Date().toISOString() });
      if (error) throw error;
    }
    try { localStorage.setItem("gn:uploaded", new Date().toISOString()); } catch {}
    return total;
  }

  /** Quantos itens deste aparelho ainda não foram enviados. */
  async function pendingLocal() {
    try { if (localStorage.getItem("gn:uploaded")) return 0; } catch {}
    let n = 0;
    for (const col of ["days", "moments", "letters", "dreams"]) n += (await Store.LocalAdapter.readAll(col)).filter((r) => !r.example).length;
    return n;
  }

  window.Cloud = {
    enabled: !!client,
    configured: enabled,
    client,
    activate() { if (client) Store.useAdapter(Store.SupabaseAdapter(client)); },
    uploadLocal,
    pendingLocal,
  };
})();
