/* =========================================================
   Camada de dados.
   A interface só conversa com Store.list / get / upsert / remove /
   getSettings / saveSettings. Hoje o adaptador é o localStorage;
   quando o Supabase for conectado, basta trocar `adapter`
   (veja SupabaseAdapter abaixo) — a interface não muda.
   ========================================================= */
(function () {
  const PREFIX = "gn:v1:";
  const COLLECTIONS = ["days", "moments", "letters", "dreams"];

  const uid = () =>
    (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  /* ---------- Adaptador local (padrão) ---------- */
  const LocalAdapter = {
    name: "local",
    async readAll(col) {
      try { return JSON.parse(localStorage.getItem(PREFIX + col) || "[]"); }
      catch { return []; }
    },
    async writeAll(col, rows) {
      localStorage.setItem(PREFIX + col, JSON.stringify(rows));
    },
    async readSettings() {
      try { return JSON.parse(localStorage.getItem(PREFIX + "settings") || "{}"); }
      catch { return {}; }
    },
    async writeSettings(s) {
      localStorage.setItem(PREFIX + "settings", JSON.stringify(s));
    },
  };

  /* ---------- Adaptador Supabase (pronto para ligar) ----------
     Tabelas esperadas: days, moments, letters, dreams, settings
     (cada uma com id uuid, data jsonb, updated_at). Ver README.  */
  function SupabaseAdapter(client) {
    return {
      name: "supabase",
      async readAll(col) {
        const { data, error } = await client.from(col).select("id, data");
        if (error) throw error;
        return data.map((r) => ({ ...r.data, id: r.id }));
      },
      async writeAll() { throw new Error("use upsert/remove no Supabase"); },
      async upsertOne(col, row) {
        const { error } = await client.from(col).upsert({ id: row.id, data: row, updated_at: new Date().toISOString() });
        if (error) throw error;
      },
      async removeOne(col, id) {
        const { error } = await client.from(col).delete().eq("id", id);
        if (error) throw error;
      },
      async readSettings() {
        const { data } = await client.from("settings").select("data").eq("id", "main").maybeSingle();
        return (data && data.data) || {};
      },
      async writeSettings(s) {
        const { error } = await client.from("settings").upsert({ id: "main", data: s, updated_at: new Date().toISOString() });
        if (error) throw error;
      },
    };
  }

  let adapter = LocalAdapter;
  const cache = {};

  async function list(col) {
    if (!cache[col]) cache[col] = await adapter.readAll(col);
    return cache[col];
  }

  async function get(col, id) {
    return (await list(col)).find((r) => r.id === id) || null;
  }

  async function upsert(col, row) {
    const rows = await list(col);
    const now = new Date().toISOString();
    const item = { ...row, id: row.id || uid(), updatedAt: now, createdAt: row.createdAt || now };
    const i = rows.findIndex((r) => r.id === item.id);
    if (i >= 0) rows[i] = item; else rows.push(item);
    if (adapter.upsertOne) await adapter.upsertOne(col, item); else await adapter.writeAll(col, rows);
    return item;
  }

  async function remove(col, id) {
    const rows = await list(col);
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) return null;
    const [removed] = rows.splice(i, 1);
    if (adapter.removeOne) await adapter.removeOne(col, id); else await adapter.writeAll(col, rows);
    return removed;
  }

  let settingsCache = null;
  async function getSettings() {
    if (!settingsCache) settingsCache = await adapter.readSettings();
    return settingsCache;
  }
  /** Esquece a cópia em memória (para ler de novo o que o outro aparelho salvou). */
  function invalidateSettings() { settingsCache = null; }

  async function saveSettings(patch) {
    settingsCache = { ...(await getSettings()), ...patch };
    await adapter.writeSettings(settingsCache);
    return settingsCache;
  }

  /* ---------- Dados de exemplo (marcados com example:true) ---------- */
  async function loadExamples() {
    const today = new Date();
    const iso = (d) => d.toISOString().slice(0, 10);
    const ago = (n) => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };
    const d1 = await upsert("days", { example: true, date: ago(2), title: "Exemplo: domingo de preguiça", mood: "tranquilo", author: "nos", text: "Este é um dia de exemplo. Apague e escreva o de vocês." });
    await upsert("days", { example: true, date: ago(9), title: "Exemplo: o piquenique", mood: "apaixonado", author: "gabriel", text: "Texto de exemplo para mostrar como um dia aparece na linha do tempo." });
    await upsert("days", { example: true, date: ago(40), title: "Exemplo: chuva no caminho", mood: "rindo", author: "naomy", text: "Mais um exemplo. Tudo que tem “Exemplo” some com um clique em Limpar exemplos." });
    await upsert("moments", { example: true, title: "Exemplo: a risada no cinema", date: ago(2), category: "engracado", dayId: d1.id, text: "Momento de exemplo, ligado a um dia.", favorite: true });
    await upsert("moments", { example: true, title: "Exemplo: primeiro pôr do sol juntos", date: ago(40), category: "primeira", text: "Momento de exemplo." });
    await upsert("letters", { example: true, from: "gabriel", to: "naomy", title: "Exemplo de cartinha", text: "Isto é uma cartinha de exemplo. Escreva a sua de verdade!", date: ago(1) });
    await upsert("dreams", { example: true, title: "Exemplo: ver a neve juntos", done: false });
    await upsert("dreams", { example: true, title: "Exemplo: cozinhar um jantar do zero", done: true });
  }

  async function clearExamples() {
    for (const col of COLLECTIONS) {
      const rows = await list(col);
      for (const r of rows.filter((x) => x.example)) await remove(col, r.id);
    }
  }

  async function hasExamples() {
    for (const col of COLLECTIONS) if ((await list(col)).some((r) => r.example)) return true;
    return false;
  }

  function useAdapter(a) { adapter = a; for (const k in cache) delete cache[k]; settingsCache = null; }

  window.Store = {
    list, get, upsert, remove, getSettings, saveSettings, invalidateSettings,
    loadExamples, clearExamples, hasExamples,
    useAdapter, LocalAdapter, SupabaseAdapter,
    get backend() { return adapter.name; },
  };
})();
