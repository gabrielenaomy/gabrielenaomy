/* =========================================================
   Fotos (Supabase Storage, bucket privado "fotos").
   - Reduz cada foto no próprio aparelho antes de enviar
     (lado maior de até 1600px, WebP ou JPEG), então sobe rápido.
   - As fotos são privadas: para mostrar, o site pede links
     temporários (1 hora) e guarda em memória.
   - Cada item guarda só a lista { path, w, h } das suas fotos.
   ========================================================= */
(function () {
  const BUCKET = "fotos";
  const MAX_SIDE = 1600;
  const TTL = 3600; // segundos de validade do link temporário
  const cache = new Map(); // path -> { url, exp }

  const client = () => (window.Cloud && Cloud.enabled && Store.backend === "supabase" ? Cloud.client : null);
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

  function available() { return !!client(); }

  async function decode(file) {
    if (window.createImageBitmap) {
      try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch {}
    }
    return new Promise((resolve, reject) => {
      const img = new Image();
      const u = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(u); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(u); reject(new Error("Não consegui abrir essa imagem.")); };
      img.src = u;
    });
  }

  const toBlob = (canvas, type, q) => new Promise((r) => canvas.toBlob(r, type, q));

  /** Reduz a foto e devolve { blob, w, h, ext, type }. */
  async function compress(file) {
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) throw new Error("Esse arquivo não é uma foto.");
    const src = await decode(file);
    const sw = src.width, sh = src.height;
    const k = Math.min(1, MAX_SIDE / Math.max(sw, sh));
    const w = Math.round(sw * k), h = Math.round(sh * k);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d").drawImage(src, 0, 0, w, h);
    if (src.close) src.close();
    let blob = await toBlob(canvas, "image/webp", 0.82);
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.85);
    if (!blob) throw new Error("Não consegui preparar essa foto.");
    const type = blob.type;
    return { blob, w, h, type, ext: type === "image/webp" ? "webp" : "jpg" };
  }

  /** Envia uma foto para a pasta indicada (ex.: "dias/<id>"). */
  async function upload(file, folder) {
    const c = client();
    if (!c) throw new Error("As fotos precisam da nuvem ligada.");
    const { blob, w, h, type, ext } = await compress(file);
    const path = `${folder}/${newId()}.${ext}`;
    const { error } = await c.storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: "31536000", upsert: false });
    if (error) throw friendly(error);
    cache.set(path, { url: URL.createObjectURL(blob), exp: Date.now() + 864e5 });
    return { path, w, h };
  }

  function friendly(error) {
    const m = String(error.message || error);
    if (/bucket not found/i.test(m)) return new Error("O espaço de fotos ainda não foi criado no Supabase (rode o supabase/storage.sql).");
    if (/row-level security|unauthorized|not allowed/i.test(m)) return new Error("O Supabase não deixou enviar. Confira se rodou o supabase/storage.sql e se você está logado.");
    if (/exceeded|too large|payload/i.test(m)) return new Error("Essa foto é grande demais.");
    return new Error("Não consegui enviar a foto. Verifique a internet.");
  }

  /** Apaga fotos do Storage (silencioso se falhar). */
  async function remove(paths) {
    const list = (paths || []).filter(Boolean);
    if (!list.length) return;
    list.forEach((p) => cache.delete(p));
    const c = client();
    if (!c) return;
    try { await c.storage.from(BUCKET).remove(list); } catch (e) { console.warn("Falha ao apagar fotos", e); }
  }

  /** Links temporários para mostrar fotos privadas. */
  async function urls(paths) {
    const now = Date.now();
    const need = [...new Set(paths)].filter((p) => { const h = cache.get(p); return !h || h.exp - now < 5 * 60e3; });
    const c = client();
    if (need.length && c) {
      const { data, error } = await c.storage.from(BUCKET).createSignedUrls(need, TTL);
      if (!error && data) data.forEach((d) => d.signedUrl && cache.set(d.path, { url: d.signedUrl, exp: now + TTL * 1000 }));
    }
    const out = {};
    paths.forEach((p) => { const h = cache.get(p); if (h) out[p] = h.url; });
    return out;
  }

  /** Preenche todos os <img data-photo="caminho"> dentro de root. */
  async function hydrate(root) {
    if (!root || !client()) return;
    const imgs = [...root.querySelectorAll("img[data-photo]")].filter((i) => !i.getAttribute("src"));
    if (!imgs.length) return;
    let map = {};
    try { map = await urls(imgs.map((i) => i.dataset.photo)); } catch (e) { console.warn(e); }
    imgs.forEach((i) => {
      const u = map[i.dataset.photo];
      if (!u) { i.classList.add("broken"); return; }
      i.addEventListener("load", () => i.classList.add("loaded"), { once: true });
      i.addEventListener("error", () => i.classList.add("broken"), { once: true });
      i.src = u;
    });
  }

  window.Photos = { available, upload, remove, urls, hydrate, compress, newId };
})();
