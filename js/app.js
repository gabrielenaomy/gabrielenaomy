/* =========================================================
   Gabriel & Naomy — aplicação
   ========================================================= */
(function () {
  "use strict";

  /* ---------- utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const G = window.gsap || null;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = matchMedia("(pointer: fine)").matches;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const M = (o) => Mascot.svg(o);

  const AUTHORS = { gabriel: "Gabriel", naomy: "Naomy", nos: "Nós dois" };
  const CATS = {
    primeira: { label: "Primeira vez", mood: "apaixonado" },
    romantico: { label: "Romântico", mood: "apaixonado" },
    viagem: { label: "Viagem", mood: "feliz" },
    engracado: { label: "Engraçado", mood: "rindo" },
    conquista: { label: "Conquista", mood: "feliz" },
    simples: { label: "Coisa simples", mood: "tranquilo" },
  };
  const VIEWS = ["inicio", "dias", "calendario", "primeiras", "momentos", "cartinhas", "sonhos", "ideias"];
  let calMonth = null; // "AAAA-MM"
  let ideasSort = "tema";

  const pad = (n) => String(n).padStart(2, "0");
  const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const parseISO = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const fmtLong = (s) => s ? parseISO(s).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" }) : "";
  const fmtShort = (s) => s ? parseISO(s).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "") : "";
  const fmtWeekday = (s) => s ? parseISO(s).toLocaleDateString("pt-BR", { weekday: "long" }) : "";
  const monthKey = (s) => String(s).slice(0, 7);
  const fmtMonth = (k) => { const s = parseISO(k + "-01").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };
  const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
  const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

  let busy = false;
  async function guard(fn) {
    if (busy) return;
    busy = true;
    const t = setTimeout(() => (busy = false), 1500);
    try { await fn(); } finally { clearTimeout(t); busy = false; }
  }

  /* ---------- feedback ---------- */
  let savedTimer;
  function savedPing() {
    const s = $("#saved");
    s.classList.add("show");
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => s.classList.remove("show"), 1600);
  }

  function toast(msg, opts = {}) {
    const host = $("#toasts");
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `${M({ mood: opts.mood || "feliz", arms: false })}<span>${esc(msg)}</span>${opts.action ? `<button type="button">${esc(opts.action.label)}</button>` : ""}`;
    host.appendChild(el);
    const close = () => {
      if (!el.isConnected) return;
      if (G) { G.to(el, { y: 20, opacity: 0, duration: 0.3, ease: "power3.in", onComplete: () => el.remove() }); setTimeout(() => el.remove(), 450); }
      else el.remove();
    };
    if (opts.action) el.querySelector("button").addEventListener("click", () => { opts.action.fn(); close(); });
    if (G) G.from(el, { y: 30, opacity: 0, scale: 0.94, duration: 0.6, ease: "elastic.out(1, 0.8)" });
    setTimeout(close, opts.action ? 5000 : 2600);
  }

  function burst(x, y, n = 9) {
    if (!G || REDUCE) return;
    const moods = ["apaixonado", "feliz", "rindo"];
    for (let i = 0; i < n; i++) {
      const b = document.createElement("div");
      b.className = "burst";
      b.innerHTML = M({ mood: moods[i % 3], arms: false, soft: i % 2 === 0 });
      b.style.left = x - 13 + "px";
      b.style.top = y - 13 + "px";
      document.body.appendChild(b);
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const d = 60 + Math.random() * 70;
      G.timeline({ onComplete: () => b.remove() })
        .fromTo(b, { scale: 0.2, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d - 30, scale: 0.7 + Math.random() * 0.6, rotation: (Math.random() - 0.5) * 60, duration: 0.7, ease: "power3.out" })
        .to(b, { y: "+=40", opacity: 0, duration: 0.5, ease: "power2.in" });
    }
  }

  function countUp(el, to, dur = 1.1) {
    const from = Number(el.dataset.v || 0);
    el.dataset.v = to;
    if (!G || REDUCE) { el.textContent = to.toLocaleString("pt-BR"); return; }
    const o = { v: from };
    G.to(o, { v: to, duration: dur, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v).toLocaleString("pt-BR")) });
  }

  /* ---------- modal ---------- */
  let modalStack = [];
  function openModal({ html, wide = false, label = "Janela", onMount, onClose }) {
    const host = $("#modalHost");
    const root = document.createElement("div");
    root.className = "modal-root";
    root.innerHTML = `<div class="modal-backdrop"></div><div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
    host.appendChild(root);
    const box = root.querySelector(".modal");
    const prevFocus = document.activeElement;
    let closed = false;
    const api = {
      el: box,
      close() {
        if (closed) return;
        closed = true;
        modalStack = modalStack.filter((m) => m !== api);
        onClose && onClose();
        root.style.pointerEvents = "none";
        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          root.remove();
          if (!modalStack.length && prevFocus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
        };
        if (G) {
          G.to(box, { y: 30, scale: 0.96, opacity: 0, duration: 0.3, ease: "power3.in" });
          G.to(root.firstChild, { opacity: 0, duration: 0.3, onComplete: done });
          setTimeout(done, 450); // nunca deixa um modal "preso" na tela
        } else done();
      },
    };
    modalStack.push(api);
    root.firstChild.addEventListener("click", api.close);
    $$("[data-close]", box).forEach((b) => b.addEventListener("click", api.close));
    box.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const f = $$('button:not([disabled]), [href], input, select, textarea, [contenteditable="true"], [tabindex]:not([tabindex="-1"])', box).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    if (G) {
      G.fromTo(root.firstChild, { opacity: 0 }, { opacity: 1, duration: 0.25 });
      G.fromTo(box, { y: 40, scale: 0.94, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "elastic.out(1, 0.8)" });
    }
    onMount && onMount(box, api);
    if (window.Photos) Photos.hydrate(box);
    const first = box.querySelector("[autofocus]") || box.querySelector("input, textarea, button:not([data-close])");
    setTimeout(() => first && first.focus({ preventScroll: true }), 30);
    return api;
  }

  function confirmModal({ title, text, confirm = "Excluir" }) {
    return new Promise((resolve) => {
      let answer = false;
      openModal({
        label: title,
        html: `<div class="modal-head"><div><span class="kicker">Tem certeza?</span><h2 class="h-card">${esc(title)}</h2></div></div>
          <div style="display:flex;gap:20px;align-items:center">${M({ mood: "saudade", cls: "", arms: false }).replace('class="mascot ', 'style="width:64px;flex:none" class="mascot ')}<p class="muted">${esc(text)}</p></div>
          <div class="modal-foot"><button class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-danger" id="cfYes">${esc(confirm)}</button></div>`,
        onMount(box, api) { box.querySelector("#cfYes").addEventListener("click", () => { answer = true; api.close(); }); },
        onClose: () => resolve(answer),
      });
    });
  }

  /* =========================================================
     FOTOS
     ========================================================= */
  const X_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  const photoImg = (p, cls = "") => `<img class="ph ${cls}" data-photo="${esc(p.path)}" alt="" loading="lazy" decoding="async" />`;
  const thumbHTML = (p) => `<div class="thumb" data-path="${esc(p.path)}">${photoImg(p)}<button type="button" class="thumb-x" aria-label="Remover foto" data-thumb-remove>${X_ICON}</button></div>`;
  const photoPaths = (item) => (item && item.photos ? item.photos.map((p) => p.path) : []);

  function photoField(photos) {
    if (!window.Photos || !Photos.available()) {
      return `<div class="field"><span class="label">Fotos</span><div class="dropzone is-disabled" aria-disabled="true">As fotos funcionam quando a nuvem (Supabase) está ligada e você entrou com login.</div></div>`;
    }
    return `<div class="field"><span class="label">Fotos</span>
      <div class="photo-field">
        <div class="photo-thumbs">${photos.map(thumbHTML).join("")}</div>
        <label class="photo-drop" data-photo-drop>
          <input type="file" accept="image/*" multiple class="sr-only" data-photo-input />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 8"/></svg>
          <strong>Adicionar fotos</strong><span>toque, arraste ou cole aqui</span>
        </label>
      </div>
      <p class="field-error" data-photo-err aria-live="polite"></p></div>`;
  }

  /** Liga o campo de fotos de um formulário. state = { photos, added, removed, pending } */
  function wirePhotoField(box, state, folder, onChange) {
    const input = box.querySelector("[data-photo-input]");
    if (!input) return;
    const thumbs = box.querySelector(".photo-thumbs");
    const drop = box.querySelector("[data-photo-drop]");
    const err = box.querySelector("[data-photo-err]");

    async function handle(files) {
      const list = [...files].filter((f) => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name)).slice(0, Math.max(0, 40 - state.photos.length));
      if (!list.length) return;
      err.textContent = "";
      let added = 0;
      const done = new Array(list.length); // mantém a ordem em que as fotos foram escolhidas
      await Promise.all(list.map(async (file, idx) => {
        const ph = document.createElement("div");
        ph.className = "thumb uploading";
        ph.innerHTML = `<span class="skeleton"></span>`;
        thumbs.appendChild(ph);
        state.pending++;
        try {
          const p = await Photos.upload(file, folder);
          done[idx] = p;
          state.added.push(p.path);
          ph.outerHTML = thumbHTML(p);
          Photos.hydrate(thumbs);
          added++;
        } catch (e) {
          ph.remove();
          err.textContent = e.message;
        } finally {
          state.pending--;
        }
      }));
      input.value = "";
      // só entram as que ainda não foram removidas enquanto subiam
      done.filter((p) => p && state.added.includes(p.path)).forEach((p) => state.photos.push(p));
      if (added && onChange) await onChange();
    }

    input.addEventListener("change", () => handle(input.files));
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); handle(e.dataTransfer.files); });
    box.addEventListener("paste", (e) => { if (e.clipboardData && e.clipboardData.files.length) { e.preventDefault(); handle(e.clipboardData.files); } });
    thumbs.addEventListener("click", (e) => {
      const b = e.target.closest("[data-thumb-remove]");
      if (!b) return;
      const t = b.closest(".thumb");
      const path = t.dataset.path;
      state.photos = state.photos.filter((p) => p.path !== path);
      if (state.added.includes(path)) { state.added = state.added.filter((x) => x !== path); Photos.remove([path]); }
      else state.removed.push(path);
      if (G && !REDUCE) G.to(t, { scale: 0.6, opacity: 0, duration: 0.25, ease: "power3.in", onComplete: () => t.remove() });
      else t.remove();
      onChange && onChange();
    });
  }

  /** Visualizador de fotos em tela cheia. */
  function lightbox(photos, start = 0, opts = {}) {
    if (!photos.length) return;
    let i = start;
    openModal({
      wide: true, label: "Fotos",
      html: `<div class="lb">
        <div class="lb-stage"><img class="lb-img" alt="" /></div>
        <div class="lb-bar">
          <button class="icon-btn" data-lb="-1" aria-label="Foto anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
          <span class="num lb-count" aria-live="polite"></span>
          <button class="icon-btn" data-lb="1" aria-label="Próxima foto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
          <span class="spacer"></span>
          ${opts.onDelete ? `<button class="btn btn-danger" data-lb-del>Excluir foto</button>` : ""}
          <button class="btn btn-primary" data-close>Fechar</button>
        </div></div>`,
      onMount(box, api) {
        box.classList.add("lb-modal");
        const img = $(".lb-img", box), count = $(".lb-count", box);
        const show = async (dir = 0) => {
          count.textContent = `${i + 1} / ${photos.length}`;
          $$("[data-lb]", box).forEach((b) => (b.disabled = photos.length < 2));
          const url = (await Photos.urls([photos[i].path]))[photos[i].path];
          if (!url) return;
          img.src = url;
          if (G && !REDUCE && dir) G.fromTo(img, { x: dir * 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "elastic.out(1, 0.8)" });
        };
        const step = (d) => { if (photos.length < 2) return; i = (i + d + photos.length) % photos.length; show(d); };
        box.addEventListener("click", (e) => { const b = e.target.closest("[data-lb]"); if (b) step(Number(b.dataset.lb)); });
        box.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });
        let sx = 0;
        const stage = $(".lb-stage", box);
        stage.style.touchAction = "pan-y";
        stage.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
        stage.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); }, { passive: true });
        const del = box.querySelector("[data-lb-del]");
        if (del) del.addEventListener("click", async () => {
          if (!(await confirmModal({ title: "Excluir esta foto?", text: "Ela some do site e da nuvem. Isso não dá para desfazer." }))) return;
          const p = photos[i];
          await opts.onDelete(p);
          photos.splice(i, 1);
          if (!photos.length) return api.close();
          i = Math.min(i, photos.length - 1);
          show();
        });
        show();
      },
    });
  }

  /** Atualiza a tela atual sem voltar para o topo. */
  async function refresh() {
    const y = scrollY;
    await go(current);
    window.scrollTo(0, y);
  }

  /* =========================================================
     DECORAÇÃO
     ========================================================= */
  /*
    Coraçõezinhos de fundo: POUCOS personagens, cada um diferente e
    fazendo a sua coisa o tempo todo (js/critters.js + css).
    - Lugares escolhidos a dedo nas margens, longe do texto, e
      espalhados em altura (topo, meio, embaixo dos dois lados).
    - Sempre atrás do conteúdo. Nenhum embaixo do menu do topo.
    - Os olhinhos seguem o cursor; no computador eles se mexem um
      pouquinho com o mouse.
  */
  const DECOR_LAYOUTS = {
    // computador: 6 personagens, 3 de cada lado
    wide: [
      { c: "wave",    pos: "left:2px;top:19%" },
      { c: "hop",     pos: "left:2px;top:50%" },
      { c: "couple",  pos: "left:2px;bottom:3%", w: 1.35 },
      { c: "balloon", pos: "right:2px;top:16%" },
      { c: "dance",   pos: "right:2px;top:47%" },
      { c: "kiss",    pos: "right:2px;bottom:3%" },
    ],
    // tablet: 4
    mid: [
      { c: "wave",    pos: "left:0;top:22%" },
      { c: "couple",  pos: "left:0;bottom:3%", w: 1.35 },
      { c: "balloon", pos: "right:0;top:18%" },
      { c: "sleep",   pos: "right:0;bottom:4%" },
    ],
    // celular: o texto ocupa a largura toda, então só 1, no canto livre perto do topo
    small: [
      { c: "wave", pos: "right:-4px;top:70px" },
    ],
  };
  let decorKey = "";
  let decorMove = null;

  function initDecor() {
    if (!window.Critters) return;
    const vw = innerWidth;
    const key = vw >= 1100 ? "wide" : vw >= 720 ? "mid" : "small";
    if (key === decorKey) return;
    decorKey = key;
    // cabem na margem lateral de verdade (o conteúdo tem até 1500px e 5vw de respiro)
    const gutter = vw > 1500 ? (vw - 1500) / 2 + vw * 0.05 : vw * 0.05;
    const fit = (w) => Math.round(Math.max(56, Math.min(w, gutter - 8)));
    const base = key === "wide" ? fit(124) : key === "mid" ? 80 : 58;
    $("#decor").innerHTML = DECOR_LAYOUTS[key].map((s) => {
      const w = key === "wide" ? fit(base * (s.w || 1)) : Math.round(base * (s.w || 1));
      return `<div class="spot" style="${s.pos};--w:${w}px"><div class="spot-in">${Critters[s.c]()}</div></div>`;
    }).join("");

    if (decorMove) window.removeEventListener("pointermove", decorMove);
    if (!G || !FINE || REDUCE) return;
    const spots = $$("#decor .spot-in").map((el, i) => ({
      el, k: 8 + (i % 3) * 5,
      x: G.quickTo(el, "x", { duration: 1.1, ease: "power3.out" }),
      y: G.quickTo(el, "y", { duration: 1.1, ease: "power3.out" }),
      svg: el.querySelector("svg"),
    }));
    let raf = 0, last = null;
    decorMove = (e) => {
      last = e;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const nx = last.clientX / innerWidth - 0.5, ny = last.clientY / innerHeight - 0.5;
        spots.forEach((s) => { s.x(-nx * s.k); s.y(-ny * s.k); Mascot.lookAt(s.svg, last.clientX, last.clientY, 3); });
      });
    };
    window.addEventListener("pointermove", decorMove, { passive: true });
  }

  let decorTimer;
  const syncTopbar = () => { const t = $(".topbar"); if (t && t.offsetHeight) document.documentElement.style.setProperty("--topbar-h", t.offsetHeight + "px"); };
  addEventListener("resize", () => { clearTimeout(decorTimer); decorTimer = setTimeout(() => { initDecor(); syncTopbar(); }, 250); });

  /* =========================================================
     LOGIN
     ========================================================= */
  function initLogin() {
    const host = $("#loginMascot");
    host.innerHTML = M({ mood: "feliz", cls: "login-mascot" });
    const svg = host.querySelector("svg");
    const speech = $("#speech");
    const email = $("#email"), pass = $("#password"), form = $("#loginForm"), err = $("#loginError");
    const say = (t) => {
      speech.textContent = t;
      if (G && !REDUCE) G.fromTo(speech, { scale: 0.9, y: 6 }, { scale: 1, y: 0, duration: 0.6, ease: "elastic.out(1, 0.7)" });
    };

    const armL = svg.querySelector(".m-arm-l"), armR = svg.querySelector(".m-arm-r");
    const handL = svg.querySelector(".m-hand-l"), handR = svg.querySelector(".m-hand-r");
    function hands(state) {
      const P = {
        rest: { l: [5, 72, 4.5], r: [115, 72, 4.5] },
        cover: { l: [44, 51, 11], r: [76, 51, 11] },
        peek: { l: [30, 68, 6], r: [76, 51, 11] },
        wave: { l: [5, 72, 4.5], r: [116, 34, 5] },
      }[state];
      const set = (arm, hand, [x, y, r]) => {
        if (G) {
          G.to(arm, { attr: { x2: x, y2: y }, duration: 0.55, ease: "elastic.out(1, 0.7)" });
          G.to(hand, { attr: { cx: x, cy: y, r }, duration: 0.55, ease: "elastic.out(1, 0.7)" });
        } else { arm.setAttribute("x2", x); arm.setAttribute("y2", y); hand.setAttribute("cx", x); hand.setAttribute("cy", y); hand.setAttribute("r", r); }
      };
      set(armL, handL, P.l);
      set(armR, handR, P.r);
    }

    // olhinhos seguem o cursor e o texto digitado
    window.addEventListener("pointermove", (e) => { if (!$("#login").hidden && document.activeElement !== email) Mascot.lookAt(svg, e.clientX, e.clientY); }, { passive: true });
    const followCaret = () => {
      const r = email.getBoundingClientRect();
      const x = r.left + 16 + Math.min(email.value.length * 8.5, r.width - 24);
      Mascot.lookAt(svg, x, r.top + r.height / 2, 3.6);
    };
    email.addEventListener("input", followCaret);
    email.addEventListener("focus", () => { followCaret(); say("Esse e-mail eu conheço…"); });
    pass.addEventListener("focus", () => { hands(pass.type === "password" ? "cover" : "peek"); say("Prometo que não tô olhando!"); });
    pass.addEventListener("blur", () => hands("rest"));

    $("#passToggle").addEventListener("click", () => {
      const show = pass.type === "password";
      pass.type = show ? "text" : "password";
      $("#passToggle").setAttribute("aria-pressed", String(show));
      $("#passToggle").setAttribute("aria-label", show ? "Esconder senha" : "Mostrar senha");
      say(show ? "Só uma espiadinha…" : "Pronto, tapei de novo.");
      hands(show ? "peek" : "cover");
      pass.focus();
    });

    const remember = $("#remember");
    remember.addEventListener("click", () => remember.setAttribute("aria-checked", String(remember.getAttribute("aria-checked") !== "true")));

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      guard(async () => {
        err.textContent = "";
        if (!email.value.trim() || !pass.value) { err.textContent = "Preencha o e-mail e a senha."; return; }
        const btn = $("#loginBtn");
        btn.disabled = true;
        let ok = false;
        try { ok = await Auth.check(email.value, pass.value); }
        catch (x) { err.textContent = x.message; }
        btn.disabled = false;
        if (!ok) {
          if (!err.textContent) err.textContent = "E-mail ou senha não conferem.";
          say("Hmm… não é essa.");
          hands("rest");
          setTimeout(() => document.activeElement === pass && hands(pass.type === "password" ? "cover" : "peek"), 1200);
          const mouth = svg.querySelector(".m-mouth");
          if (mouth) { mouth.setAttribute("d", "M53 70 Q60 64 67 70"); setTimeout(() => mouth.setAttribute("d", "M53 65 Q60 72 67 65"), 1600); }
          if (G) G.fromTo(host, { x: 0 }, { keyframes: { x: [-14, 12, -9, 6, -3, 0] }, duration: 0.55, ease: "power2.out" });
          pass.select();
          return;
        }
        Auth.signIn(remember.getAttribute("aria-checked") === "true");
        say("Bem-vindos de volta!");
        hands("wave");
        const r = svg.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 3, 12);
        if (G && !REDUCE) {
          await G.to(host, { y: -40, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 1 });
          await G.to("#login", { opacity: 0, y: -24, duration: 0.35, ease: "power3.in" });
        }
        pass.value = "";
        showApp();
      });
    });
  }

  /* =========================================================
     APP
     ========================================================= */
  let current = "inicio";
  let momentFilter = "todos";
  let letterFilter = "todas";

  function showApp() {
    if (window.Cloud) Cloud.activate();
    $("#login").hidden = true;
    $("#app").hidden = false;
    $("#brandMascot").innerHTML = M({ mood: "apaixonado", arms: false });
    requestAnimationFrame(syncTopbar);
    if (window.Notify) Notify.boot();
    const v = (location.hash || "").replace("#", "");
    go(VIEWS.includes(v) ? v : "inicio", true);
  }

  function showLogin() {
    $("#app").hidden = true;
    const l = $("#login");
    l.hidden = false;
    l.style.opacity = "";
    l.style.transform = "";
    if (G && !REDUCE) {
      G.from(".login-mascot-wrap", { scale: 0.6, opacity: 0, duration: 1.2, ease: "elastic.out(1, 0.62)" });
      G.from(".login-panel .line-mask > span", { yPercent: 110, duration: 0.8, stagger: 0.08, ease: "power4.out", delay: 0.15 });
      G.from(".login-form > *", { y: 24, opacity: 0, duration: 0.7, stagger: 0.06, ease: "power4.out", delay: 0.3 });
    }
  }

  function moveIndicator(instant) {
    const item = $(`.nav-item[data-view="${current}"]`);
    const ind = $("#navIndicator");
    if (!item) return;
    const x = item.offsetLeft, w = item.offsetWidth;
    if (G && !instant && !REDUCE) G.to(ind, { x, width: w, duration: 0.65, ease: "elastic.out(1, 0.8)" });
    else { ind.style.transform = `translateX(${x}px)`; ind.style.width = w + "px"; }
    $$(".nav-item").forEach((b) => b.removeAttribute("aria-current"));
    item.setAttribute("aria-current", "page");
  }

  async function go(view, first = false) {
    current = view;
    if (location.hash !== "#" + view) history.replaceState(null, "", "#" + view);
    moveIndicator(first);
    const el = $("#view");
    if (G) G.killTweensOf($$("*", el));
    el.innerHTML = `<div class="skeleton" style="min-height:240px"></div>`;
    try {
      await RENDER[view](el);
      if (window.Photos) Photos.hydrate(el);
    } catch (err) {
      console.error(err);
      el.innerHTML = emptyState({ mood: "saudade", title: "Não consegui buscar as memórias", text: "Parece que a internet caiu ou a nuvem não respondeu. Tente de novo em alguns segundos.",
        actions: `<button class="btn btn-primary" data-go-retry="${view}">Tentar de novo <span class="arrow" aria-hidden="true">›</span></button>` });
    }
    if (!first) el.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: first || REDUCE ? "auto" : "smooth" });
    enter(el);
  }

  function enter(el) {
    if (!G) return;
    const tl = G.timeline();
    const masks = $$(".line-mask > span", el);
    if (masks.length) tl.from(masks, { yPercent: 110, duration: 0.8, stagger: 0.08, ease: "power4.out" }, 0);
    const pop = $$("[data-pop]", el);
    if (pop.length) tl.from(pop, { scale: 0.6, opacity: 0, duration: 1.3, ease: "elastic.out(1, 0.62)" }, 0.05);
    const items = $$("[data-anim]", el).filter((x) => x.getBoundingClientRect().top < innerHeight);
    if (items.length) tl.from(items, { y: 28, opacity: 0, duration: 0.75, stagger: 0.06, ease: "power4.out", clearProps: "transform,opacity" }, 0.12);
    $$("[data-count]", el).forEach((n) => countUp(n, Number(n.dataset.count)));
    reveal(el);
  }

  let io;
  function reveal(el) {
    if (io) io.disconnect();
    const items = $$("[data-anim]", el).filter((x) => x.getBoundingClientRect().top >= innerHeight);
    if (!items.length || !G) return;
    G.set(items, { y: 32, opacity: 0 });
    io = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        G.to(e.target, { y: 0, opacity: 1, duration: 0.75, ease: "power4.out", clearProps: "transform,opacity" });
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach((i) => io.observe(i));
  }

  const head = ({ kicker, l1, l2, text, actions = "" }) => `
    <div class="view-head">
      <div><span class="kicker">${kicker}</span>
        <h1 class="h-page"><span class="line-mask"><span>${l1}</span></span><span class="line-mask"><span class="dim">${l2}</span></span></h1>
        ${text ? `<p class="muted measure">${text}</p>` : ""}</div>
      <div class="hero-actions" style="margin-top:0" data-anim>${actions}</div>
    </div>`;

  const emptyState = ({ mood = "feliz", title, text, actions }) => `
    <div class="empty" data-anim>${M({ mood })}<h3 class="h-card">${title}</h3><p>${text}</p><div class="row">${actions}</div></div>`;

  /* ---------- pasta (card de dia) ---------- */
  function folderCard(d, moments) {
    const n = moments.filter((m) => m.dayId === d.id).length;
    return `<button class="folder" data-day="${d.id}" aria-label="Abrir o dia ${esc(fmtLong(d.date))}: ${esc(d.title)}">
      <div class="folder-tab" aria-hidden="true"></div>
      <div class="folder-body">
        <div class="folder-cover" aria-hidden="true">${M({ mood: d.mood || "feliz" })}${d.photos?.length ? photoImg(d.photos[0], "cover-img") : ""}</div>
        <div class="folder-date"><span class="kicker">${esc(fmtShort(d.date))} · ${esc(fmtWeekday(d.date))}</span>${d.example ? `<span class="example-tag">Exemplo</span>` : ""}</div>
        <h3 class="h-card">${esc(d.title || "Um dia nosso")}</h3>
        ${d.text ? `<p class="excerpt">${esc(d.text)}</p>` : ""}
        <div class="meta"><span class="dot ${d.author === "gabriel" ? "g" : d.author === "naomy" ? "n" : ""}">${esc(AUTHORS[d.author] || "Nós dois")}</span>${n ? `<span>${n} momento${n > 1 ? "s" : ""}</span>` : ""}${d.photos?.length ? `<span>${d.photos.length} foto${d.photos.length > 1 ? "s" : ""}</span>` : ""}</div>
      </div></button>`;
  }

  /* =========================================================
     VIEWS
     ========================================================= */
  const RENDER = {
    /* ---------------- INÍCIO ---------------- */
    async inicio(el) {
      const [days, moments, letters, dreams, settings, examples] = await Promise.all([
        Store.list("days"), Store.list("moments"), Store.list("letters"), Store.list("dreams"), Store.getSettings(), Store.hasExamples(),
      ]);
      const since = settings.since;
      const together = since ? Math.max(0, daysBetween(since, todayISO())) : 0;
      const recent = [...days].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      const doneDreams = dreams.filter((d) => d.done).length;
      const onCloud = window.Cloud && Cloud.enabled && Store.backend === "supabase";
      const pending = onCloud ? await Cloud.pendingLocal() : 0;

      el.innerHTML = `
        <section class="hero">
          <div class="hero-text">
            <span class="kicker">Gabriel &amp; Naomy · nosso livro</span>
            <h1 class="h-hero"><span class="line-mask"><span>Cada dia com você</span></span><span class="line-mask"><span class="dim">vira lembrança.</span></span></h1>
            <p class="muted measure" data-anim>Uma pasta para cada dia, um fio vermelho ligando todos eles. Guardem aqui os momentos, as cartinhas e os sonhos de vocês dois.</p>
            <div class="hero-actions" data-anim>
              <button class="btn btn-primary" data-act="today">Registrar o dia de hoje <span class="arrow" aria-hidden="true">›</span></button>
              <button class="btn btn-secondary" data-act="new-moment">Guardar um momento</button>
            </div>
          </div>
          <div class="hero-stage" aria-hidden="true">
            <div class="outline-word" id="heroWord">amor</div>
            <div data-pop><div class="login-mascot-float"><div class="hero-tilt" id="heroTilt"><div class="hero-mascot" data-look>${M({ mood: "feliz" })}</div></div></div><div class="floor-shadow"></div></div>
          </div>
          <div class="hero-count" data-anim>
            ${since ? `
              <div><span class="counter-big num" data-count="${together}">0</span>
              <div class="counter-sub">${together === 1 ? "dia juntos" : "dias juntos"}</div>
              <div class="small subtle">desde ${esc(fmtLong(since))}</div></div>
              <div class="since-edit"><button class="link-btn" data-act="edit-since">Alterar a data</button></div>`
            : `
              <div><span class="label" style="text-align:inherit">Quando tudo começou?</span>
              <p class="small muted" style="margin-bottom:12px">Com essa data a gente conta os dias juntos.</p></div>
              <form class="since-edit" id="sinceForm"><label class="sr-only" for="since">Data em que começaram</label><input class="input" type="date" id="since" max="${todayISO()}" required /><button class="btn btn-primary" type="submit">Começar a contar <span class="arrow" aria-hidden="true">›</span></button></form>`}
          </div>
        </section>

        ${pending ? `
        <section class="cloud-card card card-feature" data-anim>
          ${M({ mood: "apaixonado", arms: false })}
          <div><span class="kicker">Só neste aparelho</span>
            <h2 class="h-card" style="margin-top:8px">${pending} ${pending === 1 ? "memória ainda não foi" : "memórias ainda não foram"} para a nuvem</h2>
            <p class="small muted" style="margin-top:4px">Envie para que elas apareçam também no celular de quem você ama. Nada é apagado daqui.</p></div>
          <button class="btn btn-primary" data-act="upload-local">Enviar para a nuvem <span class="arrow" aria-hidden="true">›</span></button>
        </section>` : ""}

        <section class="stats" aria-label="Resumo">
          <div class="stat" data-anim><button data-go="dias"><span class="num" data-count="${days.length}">0</span><span class="label">Dias guardados</span></button></div>
          <div class="stat" data-anim><button data-go="momentos"><span class="num" data-count="${moments.length}">0</span><span class="label">Momentos</span></button></div>
          <div class="stat" data-anim><button data-go="cartinhas"><span class="num" data-count="${letters.length}">0</span><span class="label">Cartinhas</span></button></div>
          <div class="stat" data-anim><button data-go="sonhos"><span class="num"><span data-count="${doneDreams}">0</span><span class="subtle" style="font-size:.5em"> / ${dreams.length}</span></span><span class="label">Sonhos realizados</span></button></div>
          <p class="storage-status small subtle ${onCloud ? "on" : ""}">${onCloud ? "Salvando na nuvem: os dois veem tudo, em qualquer aparelho." : "Salvando só neste aparelho. Ligue o Supabase para os dois verem tudo."}</p>
          <button class="link-btn ideas-link" data-go="ideias">O que ainda falta no site ›</button>
          <div class="notify-wrap" id="notifyCard"></div>
        </section>

        <section class="section">
          <div class="section-head" data-anim>
            <div><span class="kicker">Últimas pastas</span><h2 class="h-page" style="margin-top:12px">Lembranças recentes</h2></div>
            <div class="hero-actions" style="margin-top:0">
              ${examples ? `<button class="btn btn-ghost" data-act="clear-examples">Limpar exemplos</button>` : ""}
              ${recent.length ? `<button class="btn btn-secondary" data-go="dias">Ver a linha do tempo</button>` : ""}
            </div>
          </div>
          ${recent.length ? `<div class="recent">${recent.map((d) => `<div data-anim>${folderCard(d, moments)}</div>`).join("")}</div>`
          : emptyState({ mood: "apaixonado", title: "O primeiro dia começa aqui", text: "Cada dia que vocês registrarem vira uma pasta, com texto, humor e os momentos daquele dia.",
              actions: `<button class="btn btn-primary" data-act="today">Registrar o primeiro dia <span class="arrow" aria-hidden="true">›</span></button><button class="btn btn-secondary" data-act="examples">Ver com dados de exemplo</button>` })}
        </section>`;

      const sf = $("#sinceForm", el);
      if (sf) sf.addEventListener("submit", async (e) => {
        e.preventDefault();
        const v = $("#since", el).value;
        if (!v) return;
        await Store.saveSettings({ since: v });
        savedPing();
        burst(innerWidth / 2, innerHeight / 2);
        go("inicio");
      });
      initHeroTilt(el);
      renderNotifyCard($("#notifyCard", el));
      showAnniversaries(el);
    },

    /* ---------------- DIAS ---------------- */
    async dias(el) {
      const [days, moments] = await Promise.all([Store.list("days"), Store.list("moments")]);
      const asc = tlOrder === "asc";
      const sorted = [...days].sort((a, b) => (asc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
      const groups = {};
      sorted.forEach((d) => (groups[monthKey(d.date)] = groups[monthKey(d.date)] || []).push(d));
      const byYear = new Map(); // Map mantém a ordem (objeto ordenaria "2025" antes de "2026")
      Object.keys(groups).forEach((k) => { const y = k.slice(0, 4); if (!byYear.has(y)) byYear.set(y, []); byYear.get(y).push(k); });
      const shortMonth = (k) => parseISO(k + "-01").toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
      const dates = sorted.map((d) => d.date).sort();

      el.innerHTML = head({
        kicker: "Linha do tempo", l1: "Nossos dias,", l2: "um por pasta.",
        text: "Toque numa pasta para abrir o dia. Use o índice para pular direto para um mês ou para uma data.",
        actions: `${sorted.length > 1 ? `<div class="choices" role="group" aria-label="Ordem da linha do tempo">
            <button class="choice" data-tlorder="desc" aria-pressed="${!asc}">Mais recentes</button>
            <button class="choice" data-tlorder="asc" aria-pressed="${asc}">Mais antigos</button></div>` : ""}
          <button class="btn btn-primary" data-act="new-day">Novo dia <span class="arrow" aria-hidden="true">›</span></button>`,
      }) + (sorted.length ? `
        <div class="tl-layout">
        <aside class="tl-jump" aria-label="Ir para um mês ou data" data-anim>
          <span class="label tl-jump-title">Ir para</span>
          <div class="tl-jump-date"><label class="sr-only" for="tlDate">Ir para uma data</label>
            <input class="input" type="date" id="tlDate" min="${dates[0]}" max="${dates[dates.length - 1]}" title="Ir para uma data" /></div>
          <div class="tl-years" id="tlYears">
            ${[...byYear.keys()].map((y) => `<div class="tl-year"><span class="tl-year-n num">${y}</span><div class="tl-months">
              ${byYear.get(y).map((k) => `<button class="tl-m" data-tljump="${k}" aria-label="${esc(fmtMonth(k))}: ${groups[k].length} ${groups[k].length > 1 ? "dias" : "dia"}"><span>${esc(shortMonth(k))}</span><span class="tl-m-n num">${groups[k].length}</span></button>`).join("")}
            </div></div>`).join("")}
          </div>
        </aside>
        <div class="timeline">
          <div class="thread" aria-hidden="true"><svg preserveAspectRatio="none" viewBox="0 0 3 100"><defs><linearGradient id="thr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EE3463"/><stop offset="1" stop-color="#FF94AD"/></linearGradient></defs><rect width="3" height="100" rx="1.5" fill="url(#thr)"/></svg></div>
          ${Object.keys(groups).map((k) => `
            <div class="month" id="m-${k}" data-month="${k}">
              <div class="month-label" data-anim><span><span class="kicker">${groups[k].length} ${groups[k].length > 1 ? "dias" : "dia"}</span><span class="h-card" style="margin-top:8px">${esc(fmtMonth(k))}</span></span></div>
              ${groups[k].map((d) => `<div class="tl-row" data-date="${d.date}"><div class="tl-item" data-anim><span class="tl-string" aria-hidden="true"></span><span class="tl-pin" aria-hidden="true">${M({ mood: d.mood || "feliz", arms: false })}</span>${folderCard(d, moments)}</div></div>`).join("")}
            </div>`).join("")}
        </div>
        </div>`
      : emptyState({ mood: "apaixonado", title: "Nenhuma pasta ainda", text: "Crie a primeira pasta com a data de hoje ou de um dia especial que vocês não querem esquecer.",
          actions: `<button class="btn btn-primary" data-act="new-day">Criar a primeira pasta <span class="arrow" aria-hidden="true">›</span></button><button class="btn btn-secondary" data-act="examples">Ver com dados de exemplo</button>` }));

      if (G && sorted.length && !REDUCE) G.from($(".thread", el), { scaleY: 0, transformOrigin: "50% 0", duration: 1.4, ease: "power3.out" });
      if (sorted.length) tlSpy(el);
    },

    /* ---------------- MOMENTOS ---------------- */
    async momentos(el) {
      const [all, days] = await Promise.all([Store.list("moments"), Store.list("days")]);
      const list = [...all].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .filter((m) => momentFilter === "todos" || (momentFilter === "favoritos" ? m.favorite : m.category === momentFilter));
      const filters = [["todos", "Todos"], ["favoritos", "Favoritos"], ...Object.entries(CATS).map(([k, v]) => [k, v.label])];

      el.innerHTML = head({
        kicker: "Coleção", l1: "Os melhores", l2: "momentos.",
        text: "Aquilo que merece ser lembrado para sempre. Ligue um momento a um dia e ele também aparece dentro da pasta daquele dia.",
        actions: `<button class="btn btn-primary" data-act="new-moment">Novo momento <span class="arrow" aria-hidden="true">›</span></button>`,
      }) + (all.length ? `
        <div class="filters" role="group" aria-label="Filtrar momentos" data-anim>
          ${filters.map(([k, l]) => `<button class="choice" data-filter="${k}" aria-pressed="${momentFilter === k}">${l}</button>`).join("")}
        </div>
        ${list.length ? `<div class="moments-grid">${list.map((m) => momentCard(m, days)).join("")}</div>`
          : emptyState({ mood: "tranquilo", title: "Nada nesse filtro ainda", text: "Quando vocês guardarem um momento dessa categoria, ele aparece aqui.", actions: `<button class="btn btn-secondary" data-filter="todos">Ver todos</button>` })}`
      : emptyState({ mood: "rindo", title: "Qual foi o melhor momento de hoje?", text: "Uma risada, uma primeira vez, uma viagem, uma coisa simples. Guarde aqui antes que vire só lembrança.",
          actions: `<button class="btn btn-primary" data-act="new-moment">Guardar o primeiro momento <span class="arrow" aria-hidden="true">›</span></button><button class="btn btn-secondary" data-act="examples">Ver com dados de exemplo</button>` }));
    },

    /* ---------------- CARTINHAS ---------------- */
    async cartinhas(el) {
      const all = await Store.list("letters");
      const list = [...all].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
        .filter((l) => letterFilter === "todas" || (letterFilter === "trancadas" ? isLocked(l) : l.from === letterFilter));
      const lockedCount = all.filter(isLocked).length;
      el.innerHTML = head({
        kicker: "Correio do coração", l1: "Palavras", l2: "que ficam.",
        text: "Escreva uma cartinha para o outro. Se quiser, tranque o envelope para abrir só num dia especial.",
        actions: `<button class="btn btn-primary" data-act="new-letter">Escrever cartinha <span class="arrow" aria-hidden="true">›</span></button>`,
      }) + (all.length ? `
        <div class="filters" role="group" aria-label="Filtrar cartinhas" data-anim>
          ${[["todas", "Todas"], ["gabriel", "Do Gabriel"], ["naomy", "Da Naomy"], ...(lockedCount ? [["trancadas", `Trancadas · ${lockedCount}`]] : [])].map(([k, l]) => `<button class="choice" data-lfilter="${k}" aria-pressed="${letterFilter === k}">${l}</button>`).join("")}
        </div>
        ${list.length ? `<div class="letters">${list.map(envelope).join("")}</div>`
          : emptyState({ mood: "saudade", title: "Nenhuma cartinha aqui ainda", text: "Que tal ser o primeiro a escrever?", actions: `<button class="btn btn-primary" data-act="new-letter">Escrever agora <span class="arrow" aria-hidden="true">›</span></button>` })}`
      : emptyState({ mood: "apaixonado", title: "A caixa de correio está vazia", text: "Uma cartinha não precisa ser longa. Às vezes um “pensei em você hoje” já basta.",
          actions: `<button class="btn btn-primary" data-act="new-letter">Escrever a primeira <span class="arrow" aria-hidden="true">›</span></button><button class="btn btn-secondary" data-act="examples">Ver com dados de exemplo</button>` }));
    },

    /* ---------------- SONHOS ---------------- */
    async sonhos(el) {
      const dreams = await Store.list("dreams");
      const done = dreams.filter((d) => d.done).length;
      const pct = dreams.length ? done / dreams.length : 0;
      const C = 2 * Math.PI * 92;
      const sorted = [...dreams].sort((a, b) => Number(a.done) - Number(b.done) || (a.createdAt || "").localeCompare(b.createdAt || ""));
      el.innerHTML = head({ kicker: "Lista de sonhos", l1: "Tudo que ainda", l2: "vamos viver." }) + `
        <div class="dreams-layout">
          <div class="jar" data-anim>
            <div class="jar-ring">
              <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" fill="none" stroke="var(--brand-100)" stroke-width="12"/>
                <circle id="ring" cx="100" cy="100" r="92" fill="none" stroke="var(--brand-600)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
              <div class="center"><span class="num" data-count="${done}">0</span><span class="label" style="margin:8px 0 0">de ${dreams.length} realizados</span></div>
            </div>
            <p class="small muted" style="margin-top:24px">${dreams.length ? (done === dreams.length ? "Todos realizados. Hora de sonhar mais alto." : "Marque quando realizarem. Clique no texto para editar.") : "Escreva o primeiro sonho ao lado."}</p>
          </div>
          <div>
            <form class="dream-add" id="dreamForm" data-anim>
              <label class="sr-only" for="dreamInput">Novo sonho</label>
              <input class="input" id="dreamInput" placeholder="Ex.: ver o mar de outro país juntos" autocomplete="off" maxlength="140" />
              <button class="btn btn-primary" type="submit">Adicionar</button>
            </form>
            ${sorted.length ? `<ul class="dream-list">${sorted.map((d) => `
              <li class="dream ${d.done ? "done" : ""}" data-anim data-dream="${d.id}">
                <button class="switch" role="switch" aria-checked="${!!d.done}" aria-label="Realizado: ${esc(d.title)}" data-toggle-dream="${d.id}"></button>
                <span class="dream-title" contenteditable="true" spellcheck="true" data-edit-dream="${d.id}" role="textbox" aria-label="Editar sonho">${esc(d.title)}</span>
                ${d.example ? `<span class="example-tag">Exemplo</span>` : ""}
                <button class="icon-btn" style="border:0;background:transparent" aria-label="Remover sonho" data-del-dream="${d.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
              </li>`).join("")}</ul>`
            : emptyState({ mood: "tranquilo", title: "Sonhar junto é o começo", text: "Viagens, um bichinho, um prato para aprender. Escreva acima e aperte Enter.", actions: `<button class="btn btn-secondary" data-act="examples">Ver com dados de exemplo</button>` })}
          </div>
        </div>`;
      const ring = $("#ring", el);
      if (G && !REDUCE) G.to(ring, { attr: { "stroke-dashoffset": C * (1 - pct) }, duration: 1.4, ease: "power3.out", delay: 0.2 });
      else ring.setAttribute("stroke-dashoffset", C * (1 - pct));

      $("#dreamForm", el).addEventListener("submit", async (e) => {
        e.preventDefault();
        const inp = $("#dreamInput", el);
        const t = inp.value.trim();
        if (!t) { inp.focus(); return; }
        await Store.upsert("dreams", { title: t, done: false });
        window.Notify && Notify.event({ title: "Novo sonho na lista", body: t, url: "#sonhos" });
        savedPing();
        await go("sonhos");
        $("#dreamInput").focus();
      });
    },
  };

  /* ---------------- AVISOS NO CELULAR (cartão no Início) ---------------- */
  const BELL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`;
  async function renderNotifyCard(box) {
    if (!box || !window.Notify) return;
    const st = await Notify.status();
    if (st === "needs-cloud") { box.innerHTML = ""; return; }
    const who = Notify.who() || "gabriel";
    const msg = {
      "not-configured": ["Avisos no celular", "Os avisos ainda não foram ligados no Supabase. O passo a passo está no README."],
      "needs-install": ["Avisos no iPhone", "No iPhone, os avisos só chegam com o site na Tela de Início: toque em Compartilhar, depois em “Adicionar à Tela de Início”, e abra o site por lá."],
      "unsupported": ["Avisos no celular", "Este navegador não recebe avisos. No Android use o Chrome; no iPhone, o site pela Tela de Início."],
      "denied": ["Avisos bloqueados", "Os avisos foram bloqueados neste aparelho. Libere nas configurações do celular (Notificações) e volte aqui."],
    }[st];
    if (msg) {
      box.innerHTML = `<div class="notify-card"><span class="notify-ico">${BELL}</span><div><strong>${msg[0]}</strong><p class="small muted">${msg[1]}</p></div></div>`;
      return;
    }
    if (st === "on") {
      box.innerHTML = `<div class="notify-card on"><span class="notify-ico">${BELL}</span>
        <div><strong>Avisos ligados neste aparelho</strong><p class="small muted">Para ${esc(AUTHORS[who] || "você")}: quando o outro guardar algo novo, nos aniversários dos Marcos e quando uma cartinha abrir.</p></div>
        <div class="notify-actions"><button class="btn btn-secondary" data-notify="test">Enviar teste</button><button class="btn btn-ghost" data-notify="off">Desligar</button></div></div>`;
      return;
    }
    box.innerHTML = `<div class="notify-card"><span class="notify-ico">${BELL}</span>
      <div><strong>Receber avisos no celular</strong><p class="small muted">Quando o outro guardar algo novo, nos aniversários dos Marcos e quando uma cartinha trancada abrir.</p>
        <div class="choices" role="radiogroup" aria-label="Quem usa este aparelho" style="margin-top:12px">
          <span class="small subtle" style="align-self:center">Este aparelho é de:</span>
          ${["gabriel", "naomy"].map((p) => `<button class="choice" role="radio" aria-checked="${who === p}" data-notify-who="${p}">${AUTHORS[p]}</button>`).join("")}
        </div></div>
      <div class="notify-actions"><button class="btn btn-primary" data-notify="on">Ativar avisos <span class="arrow" aria-hidden="true">›</span></button></div></div>`;
  }

  async function notifyAction(kind, btn) {
    const box = $("#notifyCard");
    try {
      if (kind === "on") {
        const person = $('[data-notify-who][aria-checked="true"]')?.dataset.notifyWho || "gabriel";
        btn.disabled = true;
        await Notify.enable(person);
        toast("Avisos ligados neste aparelho.", { mood: "apaixonado" });
        const r = btn.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
      } else if (kind === "off") {
        await Notify.disable();
        toast("Avisos desligados neste aparelho.", { mood: "tranquilo" });
      } else if (kind === "test") {
        btn.disabled = true;
        await Notify.test();
        toast("Teste enviado. Deve chegar em alguns segundos.", { mood: "feliz" });
      }
    } catch (e) {
      toast(e.message || "Não deu certo agora.", { mood: "saudade" });
    } finally {
      btn.disabled = false;
      renderNotifyCard(box);
    }
  }

  /** No Início: se hoje é aniversário de algum Marco, mostra em destaque. */
  async function showAnniversaries(el) {
    const list = await anniversariesToday();
    if (!list.length || !el.isConnected) return;
    const html = `<section class="ann-card card card-feature" data-anim>
      ${M({ mood: "rindo" })}
      <div><span class="kicker">Hoje é dia especial</span>
        ${list.map(({ m, years }) => `<h2 class="h-card" style="margin-top:8px">Hoje faz ${years} ${years === 1 ? "ano" : "anos"}: ${esc(m.title)}</h2>`).join("")}
        <p class="small muted" style="margin-top:4px">${esc(fmtLong(list[0].m.date))}</p></div>
      <button class="btn btn-primary" data-go="primeiras">Ver os marcos <span class="arrow" aria-hidden="true">›</span></button>
    </section>`;
    const stats = $(".stats", el);
    if (stats) stats.insertAdjacentHTML("beforebegin", html);
    setTimeout(() => burst(innerWidth / 2, innerHeight / 3, 16), 500);
  }

  /* ---------------- MARCOS (quanto tempo faz) ----------------
     Qualquer momento pode ser um marco, de qualquer categoria
     (ex.: um momento "Romântico" também aparece aqui). O item é um
     momento com milestone: true. Momentos antigos da categoria
     "Primeira vez" contam como marco, a não ser que alguém tire. */
  const FIRST_IDEAS = ["Primeiro encontro", "Primeiro beijo", "Pedido de namoro", "Primeira viagem", "Primeiro “eu te amo”", "Primeiro presente"];
  const isMilestone = (m) => m.milestone === true || (m.milestone !== false && m.category === "primeira");

  /** Diferença em anos, meses e dias entre duas datas ISO (a ≤ b). */
  function ymd(aISO, bISO) {
    const a = parseISO(aISO), b = parseISO(bISO);
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return { y, m, d };
  }
  function fmtYmd({ y, m, d }) {
    const parts = [];
    if (y) parts.push(`${y} ${y === 1 ? "ano" : "anos"}`);
    if (m) parts.push(`${m} ${m === 1 ? "mês" : "meses"}`);
    if (d || !parts.length) parts.push(`${d} ${d === 1 ? "dia" : "dias"}`);
    return parts.length > 1 ? parts.slice(0, -1).join(", ") + " e " + parts[parts.length - 1] : parts[0];
  }
  /** Próximo aniversário de uma data: { iso, years, inDays }. */
  function nextAnniversary(dateISO, todayISO_) {
    const [y, mo, d] = dateISO.split("-").map(Number);
    const t = parseISO(todayISO_);
    let year = t.getFullYear();
    let cand = new Date(year, mo - 1, d);
    if (cand < t) cand = new Date(++year, mo - 1, d);
    const iso = `${cand.getFullYear()}-${pad(cand.getMonth() + 1)}-${pad(cand.getDate())}`;
    return { iso, years: cand.getFullYear() - y, inDays: daysBetween(todayISO_, iso) };
  }
  /** Marcos que fazem aniversário hoje (1 ano ou mais). */
  async function anniversariesToday() {
    const today = todayISO();
    return (await Store.list("moments")).filter((m) => isMilestone(m) && m.date && m.date < today && m.date.slice(5) === today.slice(5))
      .map((m) => ({ m, years: Number(today.slice(0, 4)) - Number(m.date.slice(0, 4)) }));
  }

  RENDER.primeiras = async function (el) {
    const [moments, days] = await Promise.all([Store.list("moments"), Store.list("days")]);
    const today = todayISO();
    const marks = moments.filter((m) => isMilestone(m) && m.date).sort((a, b) => b.date.localeCompare(a.date));
    const past = marks.filter((f) => f.date <= today);
    const oldest = past[past.length - 1];
    const upcoming = past.map((f) => ({ f, a: nextAnniversary(f.date, today) })).filter((x) => x.a.years >= 1).sort((a, b) => a.a.inDays - b.a.inDays)[0];

    const card = (f) => {
      const future = f.date > today;
      const n = Math.abs(daysBetween(f.date, today));
      const day = days.find((d) => d.date === f.date);
      const cat = CATS[f.category] || CATS.simples;
      const ann = !future ? nextAnniversary(f.date, today) : null;
      const isToday = ann && ann.inDays === 0 && ann.years >= 1;
      return `<article class="first ${isToday ? "is-anniversary" : ""}" data-anim>
        <div class="first-count">
          <span class="num first-n" data-count="${n}">0</span>
          <span class="first-unit">${future ? (n === 1 ? "dia para" : "dias para") : n === 1 ? "dia atrás" : "dias atrás"}</span>
        </div>
        <div class="first-body">
          <span class="kicker">${esc(cat.label)} · ${esc(fmtLong(f.date))}${f.example ? " · Exemplo" : ""}</span>
          <h3 class="h-card">${esc(f.title)}</h3>
          <p class="first-since">${isToday ? `Hoje faz ${ann.years} ${ann.years === 1 ? "ano" : "anos"}!` : future ? `Falta${n === 1 ? "" : "m"} ${fmtYmd(ymd(today, f.date))}.` : n === 0 ? "Foi hoje!" : `Faz ${fmtYmd(ymd(f.date, today))}.`}</p>
          ${ann && !isToday && ann.years >= 1 ? `<p class="small subtle">Faz ${ann.years} ${ann.years === 1 ? "ano" : "anos"} ${ann.inDays === 1 ? "amanhã" : `em ${ann.inDays} dias`} (${esc(fmtShort(ann.iso))}).</p>` : ""}
          ${f.text ? `<p class="small muted first-text">${esc(f.text)}</p>` : ""}
          <div class="moment-actions">
            ${day ? `<button class="btn btn-ghost" data-day="${day.id}">Abrir o dia</button>` : ""}
            <button class="btn btn-ghost" data-edit-first="${f.id}">Editar</button>
            <button class="btn btn-ghost" data-unmark="${f.id}">Tirar dos marcos</button>
          </div>
        </div>
        <div class="first-mascot" aria-hidden="true">${M({ mood: isToday ? "rindo" : future ? "tranquilo" : cat.mood, arms: false })}</div>
      </article>`;
    };

    el.innerHTML = head({
      kicker: "Marcos · quanto tempo faz", l1: "Quanto tempo faz", l2: "cada momento marcante.",
      text: "Qualquer momento pode virar um marco, seja de qual categoria for. O site conta há quanto tempo foi e avisa quando fizer aniversário.",
      actions: `<button class="btn btn-primary" data-act="new-first">Novo marco <span class="arrow" aria-hidden="true">›</span></button>`,
    }) + (marks.length ? `
      <div class="first-summary" data-anim>
        <div><span class="num" data-count="${marks.length}">0</span><span class="label">${marks.length === 1 ? "Marco" : "Marcos"}</span></div>
        ${oldest ? `<div><span class="num" data-count="${daysBetween(oldest.date, today)}">0</span><span class="label">Dias desde o mais antigo</span></div>` : ""}
        ${upcoming ? `<div><span class="num" data-count="${upcoming.a.inDays}">0</span><span class="label">Dias para o próximo aniversário: ${esc(upcoming.f.title)}</span></div>` : ""}
      </div>
      <div class="firsts">${marks.map(card).join("")}</div>
      <div class="first-ideas" data-anim><span class="label">Mais ideias</span><div class="choices">
        ${FIRST_IDEAS.filter((t) => !marks.some((f) => f.title.toLowerCase() === t.toLowerCase())).map((t) => `<button class="choice" data-first-idea="${esc(t)}">${esc(t)}</button>`).join("")}
      </div>
      <p class="small subtle" style="margin-top:16px">Dica: em Momentos, ao criar ou editar qualquer momento, ligue “Contar em Marcos”.</p></div>`
    : `<div class="empty" data-anim>${M({ mood: "apaixonado" })}<h3 class="h-card">Qual momento vocês querem contar?</h3>
        <p>Escolha uma ideia ou escreva a sua. Coloque a data, e o site conta há quanto tempo foi.</p>
        <div class="choices" style="justify-content:center;margin-bottom:24px">${FIRST_IDEAS.map((t) => `<button class="choice" data-first-idea="${esc(t)}">${esc(t)}</button>`).join("")}</div>
        <div class="row"><button class="btn btn-primary" data-act="new-first">Escrever o meu <span class="arrow" aria-hidden="true">›</span></button></div></div>`);

    const todays = marks.filter((f) => { const a = f.date <= today && nextAnniversary(f.date, today); return a && a.inDays === 0 && a.years >= 1; });
    if (todays.length) setTimeout(() => burst(innerWidth / 2, innerHeight / 3, 14), 600);
  };

  async function firstForm(existing = null, presetTitle = "") {
    const days = await Store.list("days");
    const f = { ...(existing || { title: presetTitle, date: "", text: "", category: /beijo|pedido|amo|encontro/i.test(presetTitle) ? "romantico" : /viagem/i.test(presetTitle) ? "viagem" : "primeira", favorite: false }) };
    const catOpts = Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v.label]));
    openModal({
      label: existing ? "Editar marco" : "Novo marco",
      html: `<div class="modal-head"><div><span class="kicker">${existing ? "Editar marco" : "Novo marco"}</span><h2 class="h-page">${existing ? "Ajustar" : "Quando foi?"}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar">${X_ICON}</button></div>
        <form class="modal-form" id="f" novalidate>
          <div class="field"><label class="label" for="pTitle">O momento</label><input class="input" id="pTitle" value="${esc(f.title)}" list="pIdeas" maxlength="80" placeholder="Ex.: pedido de namoro" ${presetTitle ? "" : "autofocus"} />
            <datalist id="pIdeas">${FIRST_IDEAS.map((t) => `<option value="${esc(t)}"></option>`).join("")}</datalist></div>
          <div class="field"><label class="label" for="pDate">Data</label><input class="input" type="date" id="pDate" value="${esc(f.date)}" ${presetTitle ? "autofocus" : ""} /></div>
          ${authorPicker(f.category, "Categoria", catOpts, "category")}
          <div class="field"><label class="label" for="pText">Como foi (opcional)</label><textarea class="textarea" id="pText" style="min-height:110px" placeholder="Um detalhe para nunca esquecer…">${esc(f.text || "")}</textarea></div>
          <p class="field-error" id="pErr"></p>
          <div class="modal-foot" style="margin-top:0"><button type="button" class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${existing ? "Salvar" : "Guardar"} <span class="arrow" aria-hidden="true">›</span></button></div>
        </form>`,
      onMount(box, api) {
        wireRadios(box);
        $("#f", box).addEventListener("submit", (e) => {
          e.preventDefault();
          guard(async () => {
            const title = $("#pTitle", box).value.trim(), date = $("#pDate", box).value;
            if (!title) { $("#pErr", box).textContent = "Escreva qual foi o momento."; $("#pTitle", box).focus(); return; }
            if (!date) { $("#pErr", box).textContent = "Escolha a data."; $("#pDate", box).focus(); return; }
            const day = days.find((d) => d.date === date);
            await Store.upsert("moments", {
              ...f, milestone: true, title, date, text: $("#pText", box).value.trim(), dayId: f.dayId || (day ? day.id : null),
              category: box.querySelector('[data-pick="category"][aria-checked=true]')?.dataset.val || "primeira",
            });
            api.close();
            savedPing();
            toast(existing ? "Atualizado." : "Marco guardado.", { mood: "apaixonado" });
            if (!existing) { burst(innerWidth / 2, innerHeight / 2); window.Notify && Notify.event({ title: "Novo marco", body: title, url: "#primeiras" }); }
            go(current === "momentos" ? "momentos" : "primeiras");
          });
        });
      },
    });
  }

  /* ---------------- LINHA DO TEMPO: índice "ir para" ---------------- */
  let tlOrder = "desc";
  let tlObserver = null;

  /** Altura do que fica grudado no topo (menu + índice no celular), para não esconder o mês. */
  function stickyOffset() {
    const top = $(".topbar")?.offsetHeight || 0;
    const jump = $(".tl-jump");
    const bar = jump && getComputedStyle(jump).position === "sticky" && innerWidth < 900 ? jump.offsetHeight : 0;
    return top + bar + 12;
  }

  function tlScrollTo(target, block = "start") {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const y = block === "center" ? r.top + scrollY - (innerHeight - r.height) / 2 : r.top + scrollY - stickyOffset();
    window.scrollTo({ top: Math.max(0, y), behavior: REDUCE ? "auto" : "smooth" });
  }

  function tlSetActive(k) {
    const box = $("#tlYears");
    if (!box) return;
    $$(".tl-m", box).forEach((b) => b.setAttribute("aria-current", String(b.dataset.tljump === k)));
    const cur = $(`.tl-m[data-tljump="${k}"]`, box);
    // no celular o índice rola para o lado: mantém o mês atual à vista (sem mexer na página)
    if (cur && box.scrollWidth > box.clientWidth) {
      const left = cur.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft - 24;
      box.scrollTo({ left: Math.max(0, left), behavior: REDUCE ? "auto" : "smooth" });
    }
  }

  /** Marca no índice o mês que está na tela. */
  function tlSpy(el) {
    if (tlObserver) tlObserver.disconnect();
    const months = $$(".month", el);
    if (!months.length) return;
    tlSetActive(months[0].dataset.month);
    tlObserver = new IntersectionObserver((ents) => {
      const vis = ents.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) tlSetActive(vis.target.dataset.month);
    }, { rootMargin: "-25% 0px -65% 0px" });
    months.forEach((m) => tlObserver.observe(m));
  }

  /** Vai para a pasta da data escolhida, ou para a mais perto dela. */
  function tlJumpDate(iso) {
    const rows = $$(".tl-row[data-date]");
    if (!rows.length || !iso) return;
    const t = parseISO(iso).getTime();
    let best = rows[0], diff = Infinity;
    rows.forEach((r) => { const d = Math.abs(parseISO(r.dataset.date).getTime() - t); if (d < diff) { diff = d; best = r; } });
    if (best.dataset.date !== iso) toast(`Não tem pasta em ${fmtShort(iso)}. Mostrei a mais perto: ${fmtShort(best.dataset.date)}.`, { mood: "rindo" });
    const item = $(".tl-item", best);
    if (G) G.set(item, { clearProps: "transform,opacity" }); // garante que aparece mesmo se ainda não "entrou" com o scroll
    tlScrollTo(best, "center");
    const body = $(".folder-body", best);
    if (body) { body.classList.remove("pulse"); void body.offsetWidth; body.classList.add("pulse"); }
  }

  /* ---------------- CALENDÁRIO ---------------- */
  const WEEK = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

  async function calendarIndex() {
    const [days, moments, letters] = await Promise.all([Store.list("days"), Store.list("moments"), Store.list("letters")]);
    const map = {};
    const at = (d) => (map[d] = map[d] || { day: null, moments: [], letters: [] });
    days.forEach((d) => d.date && (at(d.date).day = d));
    moments.forEach((m) => m.date && at(m.date).moments.push(m));
    letters.forEach((l) => l.date && at(l.date).letters.push(l));
    return map;
  }
  const calCount = (e) => (e ? (e.day ? 1 : 0) + e.moments.length + e.letters.length : 0);
  const calMood = (e) => e.day?.mood || (e.moments[0] && (CATS[e.moments[0].category] || CATS.simples).mood) || "apaixonado";

  function calGridHTML(month, map) {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(y, m - 1, 1).getDay();
    const total = new Date(y, m, 0).getDate();
    const today = todayISO();
    let cells = "";
    for (let i = 0; i < first; i++) cells += `<span class="cal-cell blank" aria-hidden="true"></span>`;
    for (let d = 1; d <= total; d++) {
      const iso = `${month}-${pad(d)}`;
      const e = map[iso];
      const n = calCount(e);
      const lv = n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : 3;
      const parts = [];
      if (e?.day) parts.push(`pasta “${e.day.title}”`);
      if (e?.moments.length) parts.push(`${e.moments.length} momento${e.moments.length > 1 ? "s" : ""}`);
      if (e?.letters.length) parts.push(`${e.letters.length} cartinha${e.letters.length > 1 ? "s" : ""}`);
      const label = `${fmtLong(iso)}: ${parts.length ? parts.join(", ") : "nada registrado ainda"}`;
      cells += `<button class="cal-cell lv${lv} ${iso === today ? "today" : ""}" data-cal-date="${iso}" aria-label="${esc(label)}">
        <span class="cal-num num">${d}</span>
        ${n ? `<span class="cal-mood" aria-hidden="true">${M({ mood: calMood(e), arms: false, soft: lv === 1 })}</span>` : ""}
        ${n > 1 ? `<span class="cal-count num" aria-hidden="true">${n}</span>` : ""}
      </button>`;
    }
    return cells;
  }

  function calMonthStats(month, map) {
    const keys = Object.keys(map).filter((k) => k.startsWith(month + "-"));
    return { active: keys.filter((k) => calCount(map[k]) > 0).length, total: new Date(...month.split("-").map(Number), 0).getDate() };
  }

  RENDER.calendario = async function (el) {
    calMonth = calMonth || monthKey(todayISO());
    const map = await calendarIndex();
    const st = calMonthStats(calMonth, map);
    el.innerHTML = head({
      kicker: "Calendário", l1: "Os dias que", l2: "ficaram coloridos.",
      text: "Cada dia com uma pasta, um momento ou uma cartinha ganha cor. Quanto mais coisa no dia, mais forte a cor. Toque num dia vazio para criar a pasta dele.",
    }) + `
      <div class="cal-layout">
        <aside class="cal-side" data-anim>
          <span class="label">Neste mês</span>
          <div class="cal-stat"><span class="num" id="calActive" data-count="${st.active}">0</span><span class="subtle num" id="calTotal"> / ${st.total}</span></div>
          <p class="small muted">dias com alguma lembrança</p>
          <div class="cal-legend" aria-label="Legenda">
            <span><i class="sw lv0"></i>Nada ainda</span>
            <span><i class="sw lv1"></i>1 lembrança</span>
            <span><i class="sw lv2"></i>2 lembranças</span>
            <span><i class="sw lv3"></i>3 ou mais</span>
          </div>
        </aside>
        <div class="cal" data-anim>
          <div class="cal-head">
            <button class="icon-btn" data-cal-nav="-1" aria-label="Mês anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
            <div class="cal-title">
              <button class="cal-title-btn" id="calTitleBtn" aria-expanded="false" aria-controls="calPicker" aria-label="Escolher mês, ano ou data">
                <span class="line-mask"><span class="h-page" id="calTitle">${esc(fmtMonth(calMonth))}</span></span>
                <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </button>
            </div>
            <button class="icon-btn" data-cal-nav="1" aria-label="Próximo mês"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
            <button class="btn btn-secondary cal-today" data-cal-nav="0">Hoje</button>
          </div>
          <div class="cal-picker" id="calPicker" hidden>
            <div class="cal-picker-row">
              <div class="field"><label class="label" for="calYear">Ano</label><select class="input select" id="calYear">${calYears(map).map((y) => `<option value="${y}">${y}</option>`).join("")}</select></div>
              <div class="field"><label class="label" for="calJump">Ir direto para um dia</label><input class="input" type="date" id="calJump" /></div>
            </div>
            <span class="label" id="calMonthsLbl">Mês</span>
            <div class="cal-months" role="group" aria-labelledby="calMonthsLbl" id="calMonths"></div>
          </div>
          <div class="cal-week" aria-hidden="true">${WEEK.map((w) => `<span>${w}</span>`).join("")}</div>
          <div class="cal-grid" id="calGrid">${calGridHTML(calMonth, map)}</div>
        </div>
      </div>`;
    calPickerSync(map);
    if (G && !REDUCE) G.from($$(".cal-cell:not(.blank)", el), { scale: 0.6, opacity: 0, duration: 0.6, stagger: { each: 0.012, from: "start" }, ease: "back.out(2)", delay: 0.15, clearProps: "transform,opacity" });
  };

  /* anos oferecidos: do registro mais antigo (ou 5 anos atrás) até 5 anos à frente */
  function calYears(map) {
    const now = new Date().getFullYear();
    const dataYears = Object.keys(map).map((k) => Number(k.slice(0, 4))).filter(Boolean);
    const from = Math.min(now - 5, ...dataYears, Number(calMonth.slice(0, 4)));
    const to = Math.max(now + 5, ...dataYears, Number(calMonth.slice(0, 4)));
    const ys = [];
    for (let y = to; y >= from; y--) ys.push(y);
    return ys;
  }

  /* deixa o seletor (ano, meses, data) igual ao mês mostrado */
  function calPickerSync(map) {
    const year = calMonth.slice(0, 4);
    const ysel = $("#calYear");
    if (!ysel) return;
    if (![...ysel.options].some((o) => o.value === year)) ysel.insertAdjacentHTML("afterbegin", `<option value="${year}">${year}</option>`);
    ysel.value = year;
    const names = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""));
    $("#calMonths").innerHTML = names.map((n, i) => {
      const k = `${year}-${pad(i + 1)}`;
      const has = Object.keys(map).some((d) => d.startsWith(k + "-") && calCount(map[d]) > 0);
      return `<button class="choice cal-month ${has ? "has" : ""}" data-cal-month="${k}" aria-pressed="${k === calMonth}" aria-label="${esc(fmtMonth(k))}${has ? ", tem lembranças" : ""}">${n}</button>`;
    }).join("");
  }

  function calPickerToggle(open) {
    const p = $("#calPicker"), b = $("#calTitleBtn");
    if (!p) return;
    const willOpen = open ?? p.hidden;
    if (willOpen === !p.hidden) return;
    p.hidden = !willOpen;
    b.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) {
      if (G && !REDUCE) G.fromTo(p, { y: -12, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "elastic.out(1, 0.8)", clearProps: "transform,opacity" });
      setTimeout(() => $(`#calMonths [aria-pressed="true"]`)?.focus(), 30);
    }
  }

  async function calShift(dir) {
    const [y, m] = calMonth.split("-").map(Number);
    const target = dir === 0 ? monthKey(todayISO()) : (() => { const d = new Date(y, m - 1 + dir, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; })();
    return calGoTo(target, dir === 0 ? todayISO() : null);
  }

  async function calGoTo(target, focusDate = null) {
    const map = await calendarIndex();
    const grid = $("#calGrid"), title = $("#calTitle");
    if (!grid) return;
    const highlight = () => {
      if (!focusDate) return;
      const c = $(`[data-cal-date="${focusDate}"]`);
      if (!c) return;
      c.focus({ preventScroll: true });
      c.classList.remove("pulse"); void c.offsetWidth; c.classList.add("pulse");
      c.scrollIntoView({ block: "nearest", behavior: REDUCE ? "auto" : "smooth" });
    };
    if (target === calMonth) { calPickerSync(map); return highlight(); }
    const back = target < calMonth;
    calMonth = target;
    const st = calMonthStats(calMonth, map);
    const swap = () => {
      grid.innerHTML = calGridHTML(calMonth, map);
      title.textContent = fmtMonth(calMonth);
      $("#calTotal").textContent = ` / ${st.total}`;
      countUp($("#calActive"), st.active, 0.6);
      calPickerSync(map);
      highlight();
    };
    if (!G || REDUCE) return swap();
    const sx = back ? 40 : -40;
    G.killTweensOf([grid, title]);
    let swapped = false;
    G.to([grid, title], { x: sx, opacity: 0, duration: 0.18, ease: "power3.in", onComplete: () => {
      if (swapped) return;
      swapped = true;
      swap();
      G.fromTo(grid, { x: -sx, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: "elastic.out(1, 0.8)", clearProps: "transform,opacity" });
      G.fromTo(title, { yPercent: 110, x: 0, opacity: 1 }, { yPercent: 0, duration: 0.5, ease: "power4.out", clearProps: "transform,opacity" });
    } });
    // segurança: se a animação não rodar, troca o mês mesmo assim
    setTimeout(() => { if (!swapped) { swapped = true; G.killTweensOf([grid, title]); G.set([grid, title], { clearProps: "all" }); swap(); } }, 500);
  }

  async function calOpen(iso) {
    const map = await calendarIndex();
    const e = map[iso];
    if (e?.day) return dayDetail(e.day.id);
    if (!calCount(e)) return dayForm(null, iso);
    openModal({
      label: fmtLong(iso),
      html: `<div class="modal-head"><div><span class="kicker">${esc(fmtWeekday(iso))}</span><h2 class="h-page">${esc(fmtLong(iso))}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <p class="muted">Esse dia ainda não tem pasta, mas já tem lembranças:</p>
        <div class="sub-list">
          ${e.moments.map((m) => `<div class="sub-item">${M({ mood: (CATS[m.category] || CATS.simples).mood, arms: false })}<div><strong style="color:var(--text)">${esc(m.title)}</strong><div class="small subtle">Momento · ${esc((CATS[m.category] || CATS.simples).label)}</div></div></div>`).join("")}
          ${e.letters.map((l) => `<div class="sub-item">${M({ mood: "apaixonado", arms: false })}<div><strong style="color:var(--text)">${esc(l.title)}</strong><div class="small subtle">Cartinha de ${esc(AUTHORS[l.from])}</div></div></div>`).join("")}
        </div>
        <div class="modal-foot"><button class="btn btn-secondary" data-close>Fechar</button><button class="btn btn-primary" id="calNewDay">Criar a pasta deste dia <span class="arrow" aria-hidden="true">›</span></button></div>`,
      onMount(box, api) { $("#calNewDay", box).addEventListener("click", () => { api.close(); setTimeout(() => dayForm(null, iso), 280); }); },
    });
  }

  /* ---------------- IDEIAS (o que falta no site) ---------------- */
  RENDER.ideias = async function (el) {
    Store.invalidateSettings(); // pega as ideias e votos mais novos (o outro pode ter mexido)
    const settings = await Store.getSettings();
    const votes = settings.votes || {};
    const mine = (settings.customIdeas || []).map((i) => ({ ...i, needs: i.done ? "feito" : "nossa" }));
    const groups = [
      ...(mine.length ? [{ group: "Ideias de vocês", intro: "O que vocês mesmos pensaram para o site.", items: mine, custom: true }] : []),
      ...(window.IDEAS || []),
    ];
    const all = groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group, custom: !!g.custom })));
    const vcount = (id) => (votes[id] || []).length;
    const both = all.filter((i) => vcount(i.id) === 2).length;
    const local = all.filter((i) => i.needs === "site").length;

    const row = (i, n) => {
      const v = votes[i.id] || [];
      return `<li class="idea" data-anim>
        <span class="idea-n num" aria-hidden="true">${pad(n)}</span>
        <div class="idea-body">
          <h3 class="h-card">${esc(i.title)}</h3>
          ${i.why ? `<p>${esc(i.why)}</p>` : ""}
          <span class="idea-needs ${i.needs}">${i.needs === "feito" ? "Já está no site" : i.needs === "supabase" ? "Depois do Supabase" : i.needs === "nossa" ? `Ideia ${i.by === "naomy" ? "da Naomy" : i.by === "gabriel" ? "do Gabriel" : "de vocês"}` : "Dá para fazer já"}${ideasSort === "votos" ? ` · ${esc(i.group)}` : ""}</span>
          ${i.custom ? `<div class="moment-actions"><button class="btn btn-ghost" data-idea-done="${i.id}">${i.done ? "Marcar como pendente" : "Marcar como feita"}</button><button class="btn btn-ghost" data-idea-edit="${i.id}">Editar</button><button class="btn btn-ghost" data-idea-del="${i.id}">Excluir</button></div>` : ""}
        </div>
        <div class="idea-votes" role="group" aria-label="Quem quer: ${esc(i.title)}">
          ${["gabriel", "naomy"].map((p) => `<button class="choice vote" data-vote="${i.id}" data-who="${p}" aria-pressed="${v.includes(p)}">${v.includes(p) ? M({ mood: "apaixonado", arms: false }) : ""}${p === "gabriel" ? "Gabriel" : "Naomy"} quer</button>`).join("")}
        </div>
      </li>`;
    };

    let n = 0;
    const body = ideasSort === "votos"
      ? `<ol class="idea-list">${[...all].sort((a, b) => vcount(b.id) - vcount(a.id)).map((i) => row(i, ++n)).join("")}</ol>`
      : groups.map((g) => `
        <section class="idea-group">
          <div class="idea-group-head" data-anim><span class="kicker">${g.items.length} ideias</span><h2 class="h-page">${esc(g.group)}</h2><p class="muted">${esc(g.intro)}</p></div>
          <ol class="idea-list">${g.items.map((i) => row({ ...i, group: g.group, custom: !!g.custom }, ++n)).join("")}</ol>
        </section>`).join("");

    el.innerHTML = head({
      kicker: "Próximos capítulos", l1: "O que ainda falta", l2: "no nosso cantinho.",
      text: "Marquem o que vocês querem, e o que os dois quiserem vem primeiro. Teve uma ideia? Adicione aqui.",
      actions: `<button class="btn btn-primary" data-act="new-idea">Adicionar ideia <span class="arrow" aria-hidden="true">›</span></button>`,
    }) + `
      <div class="idea-summary" data-anim>
        <div><span class="num" data-count="${all.length}">0</span><span class="label">Ideias</span></div>
        <div><span class="num" data-count="${both}">0</span><span class="label">Os dois querem</span></div>
        <div><span class="num" data-count="${local}">0</span><span class="label">Dá para fazer já</span></div>
        <div class="filters" role="group" aria-label="Ordenar ideias" style="margin:0;margin-left:auto">
          <button class="choice" data-isort="tema" aria-pressed="${ideasSort === "tema"}">Por tema</button>
          <button class="choice" data-isort="votos" aria-pressed="${ideasSort === "votos"}">Mais desejadas</button>
        </div>
      </div>
      ${body}`;
  };

  /** Ideia escrita por vocês (fica nas configurações, sem tabela nova). */
  async function ideaForm(existing = null) {
    const i = { ...(existing || { title: "", why: "", by: localStorage.getItem("gn:who") || "gabriel" }) };
    openModal({
      label: existing ? "Editar ideia" : "Nova ideia",
      html: `<div class="modal-head"><div><span class="kicker">${existing ? "Editar ideia" : "Nova ideia"}</span><h2 class="h-page">${existing ? "Ajustar a ideia" : "O que falta no site?"}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar">${X_ICON}</button></div>
        <form class="modal-form" id="f" novalidate>
          <div class="field"><label class="label" for="iTitle">A ideia</label><input class="input" id="iTitle" value="${esc(i.title)}" maxlength="90" placeholder="Ex.: um mural de fotos do mês" autofocus /></div>
          <div class="field"><label class="label" for="iWhy">Por que seria legal (opcional)</label><textarea class="textarea" id="iWhy" style="min-height:100px" maxlength="300">${esc(i.why || "")}</textarea></div>
          ${authorPicker(i.by, "Ideia de", { gabriel: "Gabriel", naomy: "Naomy" }, "by")}
          <p class="field-error" id="iErr"></p>
          <div class="modal-foot" style="margin-top:0"><button type="button" class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${existing ? "Salvar" : "Adicionar"} <span class="arrow" aria-hidden="true">›</span></button></div>
        </form>`,
      onMount(box, api) {
        wireRadios(box);
        $("#f", box).addEventListener("submit", (e) => {
          e.preventDefault();
          guard(async () => {
            const title = $("#iTitle", box).value.trim();
            if (!title) { $("#iErr", box).textContent = "Escreva a ideia."; $("#iTitle", box).focus(); return; }
            const by = box.querySelector('[data-pick="by"][aria-checked=true]')?.dataset.val || "gabriel";
            Store.invalidateSettings();
            const list = [...((await Store.getSettings()).customIdeas || [])];
            const item = { ...i, id: i.id || "minha-" + Photos.newId(), title, why: $("#iWhy", box).value.trim(), by, createdAt: i.createdAt || new Date().toISOString() };
            const at = list.findIndex((x) => x.id === item.id);
            if (at >= 0) list[at] = item; else list.unshift(item);
            await Store.saveSettings({ customIdeas: list });
            api.close();
            savedPing();
            toast(existing ? "Ideia atualizada." : "Ideia adicionada.", { mood: "feliz" });
            if (!existing) window.Notify && Notify.event({ title: "Nova ideia para o site", body: title, url: "#ideias" });
            go("ideias");
          });
        });
      },
    });
  }

  async function updateIdeas(fn) {
    Store.invalidateSettings();
    const list = [...((await Store.getSettings()).customIdeas || [])];
    await Store.saveSettings({ customIdeas: fn(list) });
    savedPing();
  }

  function momentCard(m, days) {
    const day = m.dayId && days.find((d) => d.id === m.dayId);
    const cat = CATS[m.category] || CATS.simples;
    return `<article class="moment" data-anim data-moment="${m.id}">
      ${m.photos?.length
        ? `<button class="polaroid has-photo" data-mlight="${m.id}" aria-label="Ver ${m.photos.length} foto${m.photos.length > 1 ? "s" : ""} de ${esc(m.title)}">${M({ mood: cat.mood })}${photoImg(m.photos[0], "cover-img")}${m.photos.length > 1 ? `<span class="ph-count num">+${m.photos.length - 1}</span>` : ""}</button>`
        : `<div class="polaroid" aria-hidden="true">${M({ mood: cat.mood, soft: m.category === "simples" })}</div>`}
      <div class="moment-head">
        <span class="kicker">${esc(cat.label)}${m.date ? " · " + esc(fmtShort(m.date)) : ""}${isMilestone(m) ? ` · <span class="mark-tag">Marco</span>` : ""}</span>
        <button class="fav" aria-pressed="${!!m.favorite}" aria-label="${m.favorite ? "Tirar dos favoritos" : "Favoritar"}" data-fav="${m.id}"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9-8.8C1.5 7.7 3.6 4.5 7 4.5c2 0 3.4 1.2 5 3 1.6-1.8 3-3 5-3 3.4 0 5.5 3.2 4 6.7C19 15.6 12 20 12 20Z"/></svg></button>
      </div>
      <h3 class="h-card">${esc(m.title)}</h3>
      ${m.text ? `<p>${esc(m.text)}</p>` : ""}
      ${m.example ? `<p class="example-tag" style="margin-top:12px">Exemplo</p>` : ""}
      <div class="moment-actions">
        ${day ? `<button class="btn btn-ghost" data-day="${day.id}">Abrir o dia ${esc(fmtShort(day.date))}</button>` : ""}
        <button class="btn btn-ghost" data-edit-moment="${m.id}">Editar</button>
        <button class="btn btn-ghost" data-del-moment="${m.id}">Excluir</button>
      </div>
    </article>`;
  }

  /* ---------- cartinhas trancadas até um dia especial ---------- */
  const LOCK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;
  const isLocked = (l) => !!(l && l.unlockAt && l.unlockAt > todayISO());
  const daysUntil = (iso) => daysBetween(todayISO(), iso);
  const whenText = (n) => (n === 1 ? "amanhã" : `em ${n} dias`);

  function envelope(l) {
    const locked = isLocked(l);
    const n = locked ? daysUntil(l.unlockAt) : 0;
    const label = locked
      ? `Cartinha trancada de ${AUTHORS[l.from]}: abre ${whenText(n)}${l.unlockLabel ? `, ${l.unlockLabel}` : ""}`
      : `Abrir cartinha de ${AUTHORS[l.from]} para ${AUTHORS[l.to]}: ${l.title}`;
    return `<div data-anim><button class="envelope ${locked ? "locked" : ""}" data-letter="${l.id}" aria-label="${esc(label)}">
      <span class="env-back" style="z-index:0"></span>
      <span class="env-letter" style="z-index:1"><span class="kicker">${esc(fmtShort(l.date))}</span><span class="h-card" style="display:block;margin-top:8px">${esc(l.title || "Para você")}</span><p>${locked ? "Só abre no dia certo." : esc(l.text)}</p></span>
      <span class="env-front" style="z-index:2"><svg viewBox="0 0 300 200" preserveAspectRatio="none"><path d="M0 0 L150 118 L300 0 L300 200 L0 200 Z" style="fill:var(--brand-100)"/><path d="M0 200 L150 115 L300 200" fill="none" style="stroke:var(--brand-200)" stroke-width="2"/></svg></span>
      <span class="env-flap"><svg viewBox="0 0 300 116" preserveAspectRatio="none"><path d="M0 0 H300 L150 116 Z" style="fill:var(--brand-400)"/></svg></span>
      <span class="env-seal">${locked ? `<span class="env-lock">${LOCK_ICON}</span>` : M({ mood: "apaixonado", arms: false })}</span>
      ${locked ? `<span class="env-until"><span class="num">${n}</span><span>${n === 1 ? "dia" : "dias"}</span></span>` : ""}
      <span class="env-meta">${locked
        ? `Abre ${esc(fmtShort(l.unlockAt))}${l.unlockLabel ? ` · ${esc(l.unlockLabel)}` : ""}`
        : `De ${esc(AUTHORS[l.from])} · para ${esc(AUTHORS[l.to])}${l.unlockLabel ? ` · ${esc(l.unlockLabel)}` : ""}${l.example ? " · Exemplo" : ""}`}</span>
    </button></div>`;
  }

  /** Cartinha ainda trancada: mostra quanto falta, sem revelar o texto. */
  function lockedLetter(btn, l) {
    if (G && !REDUCE) G.fromTo(btn, { x: 0 }, { keyframes: { x: [-8, 7, -5, 3, 0] }, duration: 0.45, ease: "power2.out" });
    const n = daysUntil(l.unlockAt);
    openModal({
      label: "Cartinha trancada",
      html: `<div class="modal-head"><div><span class="kicker">Cartinha trancada · de ${esc(AUTHORS[l.from])}</span><h2 class="h-page">${esc(l.title)}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar">${X_ICON}</button></div>
        <div class="lock-count">
          <div class="lock-ico">${LOCK_ICON}</div>
          <div><span class="num lock-n" data-count="${n}">0</span><span class="lock-unit">${n === 1 ? "dia" : "dias"}</span>
          <p class="muted">para abrir${l.unlockLabel ? `: <strong style="color:var(--text)">${esc(l.unlockLabel)}</strong>` : ""}, em ${esc(fmtLong(l.unlockAt))}.</p></div>
        </div>
        <p class="small subtle" style="margin-top:20px">Até lá, só dá para olhar o envelope.</p>
        <div class="modal-foot"><button class="btn btn-danger" id="lDel">Excluir</button><span class="spacer"></span><button class="btn btn-primary" data-close>Esperar o dia</button></div>`,
      onMount(box, api) {
        $$("[data-count]", box).forEach((x) => countUp(x, Number(x.dataset.count), 0.9));
        $("#lDel", box).addEventListener("click", async () => {
          if (!(await confirmModal({ title: "Excluir esta cartinha?", text: "Ela some do correio sem ser lida, e não dá para desfazer." }))) return;
          await Store.remove("letters", l.id);
          api.close(); savedPing(); go("cartinhas");
        });
      },
    });
  }

  /* ---------- tilt 3D + parallax do herói ---------- */
  let tiltHandler;
  function initHeroTilt(el) {
    if (tiltHandler) window.removeEventListener("pointermove", tiltHandler);
    const t = $("#heroTilt", el), w = $("#heroWord", el);
    if (!t || !G || !FINE || REDUCE) return;
    const rx = G.quickTo(t, "rotationX", { duration: 0.6, ease: "power3.out" });
    const ry = G.quickTo(t, "rotationY", { duration: 0.6, ease: "power3.out" });
    const wx = G.quickTo(w, "x", { duration: 1, ease: "power3.out" });
    const wy = G.quickTo(w, "y", { duration: 1, ease: "power3.out" });
    tiltHandler = (e) => {
      if (current !== "inicio") return;
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      ry(nx * 40); rx(-ny * 30); wx(-nx * 30); wy(-ny * 20);
    };
    window.addEventListener("pointermove", tiltHandler, { passive: true });
  }

  /* =========================================================
     FORMULÁRIOS
     ========================================================= */
  const moodPicker = (sel) => `<div class="field"><span class="label" id="moodLbl">Como foi o dia</span>
    <div class="choices" role="radiogroup" aria-labelledby="moodLbl">${Object.entries(Mascot.MOODS).map(([k, v]) =>
      `<button type="button" class="choice mood-choice" role="radio" aria-checked="${sel === k}" data-mood="${k}">${M({ mood: k, arms: false })}<span>${v.label}</span></button>`).join("")}</div></div>`;

  const authorPicker = (sel, label = "Quem escreveu", opts = AUTHORS, name = "author") => `<div class="field"><span class="label" id="${name}Lbl">${label}</span>
    <div class="choices" role="radiogroup" aria-labelledby="${name}Lbl">${Object.entries(opts).map(([k, v]) =>
      `<button type="button" class="choice" role="radio" aria-checked="${sel === k}" data-pick="${name}" data-val="${k}">${v}</button>`).join("")}</div></div>`;

  function wireRadios(box) {
    box.addEventListener("click", (e) => {
      const b = e.target.closest('[role="radio"]');
      if (!b) return;
      const group = b.closest('[role="radiogroup"]');
      $$('[role="radio"]', group).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      if (G && !REDUCE) G.fromTo(b, { scale: 0.9 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.6)" });
    });
    box.addEventListener("keydown", (e) => {
      const b = e.target.closest('[role="radio"]');
      if (!b || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      const all = $$('[role="radio"]', b.closest('[role="radiogroup"]'));
      const n = all[(all.indexOf(b) + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length];
      n.focus(); n.click(); e.preventDefault();
    });
  }

  /* ---------- Dia ---------- */
  async function dayForm(existing = null, presetDate = null) {
    const d = { ...(existing || { date: presetDate || todayISO(), mood: "feliz", author: "nos", title: "", text: "" }) };
    d.id = d.id || Photos.newId();
    const ph = { photos: [...(d.photos || [])], added: [], removed: [], pending: 0 };
    let saved = false;
    openModal({
      label: existing ? "Editar dia" : "Novo dia",
      onClose() { if (!saved) Photos.remove(ph.added); },
      html: `<div class="modal-head"><div><span class="kicker">${existing ? "Editar pasta" : "Nova pasta"}</span><h2 class="h-page">${existing ? "Ajustar este dia" : "Como foi o dia?"}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <form class="modal-form" id="f" novalidate>
          <div class="form-row">
            <div class="field"><label class="label" for="fDate">Data</label><input class="input" type="date" id="fDate" value="${esc(d.date)}" required /></div>
            <div class="field"><label class="label" for="fTitle">Título do dia</label><input class="input" id="fTitle" value="${esc(d.title)}" placeholder="Ex.: o dia do sorvete" maxlength="80" autofocus /></div>
          </div>
          ${moodPicker(d.mood)}
          ${authorPicker(d.author)}
          <div class="field"><label class="label" for="fText">O que aconteceu</label><textarea class="textarea" id="fText" placeholder="Conta tudo: onde estavam, o que comeram, do que riram…">${esc(d.text)}</textarea></div>
          ${photoField(ph.photos)}
          <p class="field-error" id="fErr"></p>
          <div class="modal-foot" style="margin-top:0"><button type="button" class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${existing ? "Salvar" : "Criar pasta"} <span class="arrow" aria-hidden="true">›</span></button></div>
        </form>`,
      onMount(box, api) {
        wireRadios(box);
        wirePhotoField(box, ph, `dias/${d.id}`);
        $("#f", box).addEventListener("submit", (e) => {
          e.preventDefault();
          guard(async () => {
            const date = $("#fDate", box).value;
            if (!date) { $("#fErr", box).textContent = "Escolha a data do dia."; return; }
            if (ph.pending) { $("#fErr", box).textContent = "Espere as fotos terminarem de subir."; return; }
            const days = await Store.list("days");
            const clash = days.find((x) => x.date === date && x.id !== d.id);
            if (clash) {
              api.close();
              toast(ph.added.length ? "Esse dia já tem uma pasta. Abri ela: adicione as fotos por lá." : "Esse dia já tem uma pasta. Abri ela para você.", { mood: "rindo" });
              setTimeout(() => dayDetail(clash.id), 320);
              return;
            }
            const row = await Store.upsert("days", {
              ...d, date,
              title: $("#fTitle", box).value.trim() || "Um dia nosso",
              text: $("#fText", box).value.trim(),
              mood: box.querySelector("[data-mood][aria-checked=true]")?.dataset.mood || "feliz",
              author: box.querySelector('[data-pick="author"][aria-checked=true]')?.dataset.val || "nos",
              photos: ph.photos,
            });
            saved = true;
            Photos.remove(ph.removed);
            api.close();
            savedPing();
            toast(existing ? "Dia atualizado." : "Pasta criada. Que dia bom!", { mood: row.mood });
            if (!existing) {
              burst(innerWidth / 2, innerHeight / 2);
              window.Notify && Notify.event({ title: "Novo dia na linha do tempo", body: `${row.title} · ${fmtShort(row.date)}`, url: "#dias" });
            }
            await go(["inicio", "calendario"].includes(current) ? current : "dias");
          });
        });
      },
    });
  }

  async function dayDetail(id) {
    const d = await Store.get("days", id);
    if (!d) return;
    const moments = (await Store.list("moments")).filter((m) => m.dayId === id);
    let dirty = false;
    openModal({
      wide: true, label: `Dia ${fmtLong(d.date)}`,
      html: `<div class="day-detail-cover ${d.photos?.length ? "has-photo" : ""}" aria-hidden="true">${M({ mood: d.mood || "feliz" })}${d.photos?.length ? photoImg(d.photos[0], "cover-img") : ""}</div>
        <div class="modal-head"><div>
          <span class="kicker">${esc(fmtLong(d.date))} · ${esc(AUTHORS[d.author] || "Nós dois")}${d.example ? " · Exemplo" : ""}</span>
          <h2 class="h-page"><span class="inline-title" contenteditable="true" spellcheck="true" role="textbox" aria-label="Título do dia (clique para editar)" id="dTitle">${esc(d.title)}</span></h2>
          <p class="small subtle" style="margin-top:8px">${esc(Mascot.MOODS[d.mood]?.label || "")}. Clique no título para editar ali mesmo.</p>
        </div>
        <button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        ${d.text ? `<p class="day-text measure">${esc(d.text)}</p>` : `<p class="muted">Este dia ainda não tem texto. Use “Editar” para contar como foi.</p>`}
        <div style="margin-top:40px">
          <div class="section-head" style="margin-bottom:12px"><span class="kicker">Momentos deste dia</span><button class="btn btn-secondary" id="dAddMoment">Adicionar momento</button></div>
          ${moments.length ? `<div class="sub-list">${moments.map((m) => `<div class="sub-item">${M({ mood: (CATS[m.category] || CATS.simples).mood, arms: false })}<div><strong style="color:var(--text)">${esc(m.title)}</strong><div class="small subtle">${esc((CATS[m.category] || CATS.simples).label)}</div></div></div>`).join("")}</div>`
            : `<p class="small muted">Nenhum momento ligado a este dia ainda.</p>`}
        </div>
        <div style="margin-top:40px" id="dPhotos"></div>
        <div class="modal-foot"><button class="btn btn-danger" id="dDel">Excluir dia</button><span class="spacer"></span><button class="btn btn-secondary" id="dEdit">Editar</button><button class="btn btn-primary" data-close>Fechar</button></div>`,
      onClose() { if (dirty) refresh(); },
      onMount(box, api) {
        /* galeria do dia: adicionar direto aqui, ver em tela cheia, excluir */
        const wrap = $("#dPhotos", box);
        const drawGallery = () => {
          const ps = d.photos || [];
          wrap.innerHTML = `<div class="section-head" style="margin-bottom:12px"><span class="kicker">Fotos deste dia${ps.length ? ` · ${ps.length}` : ""}</span></div>
            ${ps.length ? `<div class="gallery">${ps.map((p, i) => `<button class="g-item" data-gi="${i}" aria-label="Ver foto ${i + 1} de ${ps.length}">${photoImg(p)}</button>`).join("")}</div>` : ""}
            ${photoField([])}`;
          const st = { photos: [...ps], added: [], removed: [], pending: 0 };
          wirePhotoField(wrap, st, `dias/${d.id}`, async () => {
            d.photos = st.photos;
            await Store.upsert("days", d);
            dirty = true;
            savedPing();
            toast("Fotos guardadas na pasta.", { mood: "apaixonado" });
            window.Notify && Notify.event({ title: "Fotos novas", body: `${d.title} · ${fmtShort(d.date)}`, url: "#dias" });
            drawGallery();
          });
          const thumbs = wrap.querySelector(".photo-thumbs");
          if (thumbs) thumbs.innerHTML = ""; // as fotos já aparecem na galeria acima
          wrap.querySelector(".field > .label")?.remove(); // o título "Fotos deste dia" já basta
          Photos.hydrate(wrap);
        };
        wrap.addEventListener("click", (e) => {
          const g = e.target.closest("[data-gi]");
          if (!g) return;
          lightbox([...(d.photos || [])], Number(g.dataset.gi), {
            async onDelete(p) {
              d.photos = (d.photos || []).filter((x) => x.path !== p.path);
              await Store.upsert("days", d);
              await Photos.remove([p.path]);
              dirty = true;
              savedPing();
              drawGallery();
              const cover = $(".day-detail-cover", box);
              if (cover && !d.photos.length) cover.querySelector(".cover-img")?.remove();
            },
          });
        });
        drawGallery();

        const t = $("#dTitle", box);
        t.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); t.blur(); } });
        t.addEventListener("blur", async () => {
          const v = t.textContent.trim();
          if (!v) { t.textContent = d.title; return; }
          if (v === d.title) return;
          d.title = v;
          await Store.upsert("days", d);
          t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash");
          savedPing();
          go(current);
        });
        $("#dEdit", box).addEventListener("click", () => { api.close(); setTimeout(() => dayForm(d), 280); });
        $("#dAddMoment", box).addEventListener("click", () => { api.close(); setTimeout(() => momentForm(null, d), 280); });
        $("#dDel", box).addEventListener("click", async () => {
          const ok = await confirmModal({ title: `Excluir “${d.title}”?`, text: moments.length ? `A pasta some, e os ${moments.length} momento(s) dela continuam em Momentos, só que sem dia.` : "A pasta deste dia vai sumir. Isso não dá para desfazer." });
          if (!ok) return;
          for (const m of moments) await Store.upsert("moments", { ...m, dayId: null });
          await Store.remove("days", d.id);
          await Photos.remove(photoPaths(d));
          dirty = false;
          api.close();
          savedPing();
          toast("Dia excluído.", { mood: "saudade" });
          go(current);
        });
      },
    });
  }

  /* ---------- Momento ---------- */
  async function momentForm(existing = null, day = null) {
    const days = [...(await Store.list("days"))].sort((a, b) => b.date.localeCompare(a.date));
    const m = { ...(existing || { title: "", date: day ? day.date : todayISO(), category: "romantico", dayId: day ? day.id : null, text: "", favorite: false }) };
    m.id = m.id || Photos.newId();
    const ph = { photos: [...(m.photos || [])], added: [], removed: [], pending: 0 };
    let saved = false;
    openModal({
      label: existing ? "Editar momento" : "Novo momento",
      onClose() { if (!saved) Photos.remove(ph.added); },
      html: `<div class="modal-head"><div><span class="kicker">${existing ? "Editar" : "Novo momento"}</span><h2 class="h-page">${existing ? "Ajustar momento" : "Guardar para sempre"}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <form class="modal-form" id="f" novalidate>
          <div class="field"><label class="label" for="mTitle">O momento</label><input class="input" id="mTitle" value="${esc(m.title)}" placeholder="Ex.: quando você riu até chorar no ônibus" maxlength="100" autofocus /><p class="field-error" id="mErr" style="min-height:0"></p></div>
          <div class="form-row">
            <div class="field"><label class="label" for="mDate">Data</label><input class="input" type="date" id="mDate" value="${esc(m.date || "")}" /></div>
            <div class="field"><label class="label" for="mDay">Dentro da pasta do dia</label>
              <select class="select input" id="mDay"><option value="">Nenhuma</option>${days.map((d) => `<option value="${d.id}" ${m.dayId === d.id ? "selected" : ""}>${esc(fmtShort(d.date))} · ${esc(d.title)}</option>`).join("")}</select></div>
          </div>
          ${authorPicker(m.category, "Categoria", Object.fromEntries(Object.entries(CATS).map(([k, v]) => [k, v.label])), "category")}
          <div class="field"><label class="label" for="mText">Detalhes</label><textarea class="textarea" id="mText" placeholder="O que fez esse momento ser especial?">${esc(m.text)}</textarea></div>
          <div class="lock-opt"><div class="lock-opt-row">
            <button type="button" class="switch" role="switch" aria-checked="${isMilestone(m)}" id="mMark" aria-labelledby="mMarkLbl"></button>
            <div><span id="mMarkLbl" class="lock-opt-title">Contar em Marcos</span>
            <span class="small subtle" style="display:block">Mostra há quanto tempo foi e avisa quando fizer aniversário.</span></div>
          </div></div>
          ${photoField(ph.photos)}
          <div class="modal-foot" style="margin-top:0"><button type="button" class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-primary" type="submit">${existing ? "Salvar" : "Guardar momento"} <span class="arrow" aria-hidden="true">›</span></button></div>
        </form>`,
      onMount(box, api) {
        wireRadios(box);
        wirePhotoField(box, ph, `momentos/${m.id}`);
        const mark = $("#mMark", box);
        mark.addEventListener("click", () => mark.setAttribute("aria-checked", String(mark.getAttribute("aria-checked") !== "true")));
        const dateI = $("#mDate", box), dayS = $("#mDay", box);
        dateI.addEventListener("change", () => { const match = days.find((d) => d.date === dateI.value); if (match) dayS.value = match.id; });
        dayS.addEventListener("change", () => { const d = days.find((x) => x.id === dayS.value); if (d) dateI.value = d.date; });
        $("#f", box).addEventListener("submit", (e) => {
          e.preventDefault();
          guard(async () => {
            const title = $("#mTitle", box).value.trim();
            if (!title) { $("#mErr", box).textContent = "Dê um nome para o momento."; $("#mTitle", box).focus(); return; }
            if (ph.pending) { $("#mErr", box).textContent = "Espere as fotos terminarem de subir."; return; }
            const milestone = mark.getAttribute("aria-checked") === "true";
            if (milestone && !dateI.value) { $("#mErr", box).textContent = "Para contar em Marcos, o momento precisa de uma data."; dateI.focus(); return; }
            await Store.upsert("moments", {
              ...m, title, date: dateI.value, dayId: dayS.value || null, text: $("#mText", box).value.trim(),
              category: box.querySelector('[data-pick="category"][aria-checked=true]')?.dataset.val || "simples",
              photos: ph.photos, milestone,
            });
            if (!existing) window.Notify && Notify.event({ title: "Novo momento", body: title, url: "#momentos" });
            saved = true;
            Photos.remove(ph.removed);
            api.close();
            savedPing();
            toast(existing ? "Momento atualizado." : "Momento guardado.", { mood: "apaixonado" });
            go(["inicio", "dias", "calendario"].includes(current) ? current : "momentos");
          });
        });
      },
    });
  }

  /* ---------- Cartinha ---------- */
  async function letterForm() {
    // nomes de dias especiais já usados viram sugestões (ex.: o que vocês mesmos digitaram antes)
    const labels = [...new Set((await Store.list("letters")).map((x) => x.unlockLabel).filter(Boolean))];
    const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
    openModal({
      label: "Escrever cartinha",
      html: `<div class="modal-head"><div><span class="kicker">Nova cartinha</span><h2 class="h-page">Escreve com carinho</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <form class="modal-form" id="f" novalidate>
          ${authorPicker("gabriel", "Quem está escrevendo", { gabriel: "Gabriel", naomy: "Naomy" }, "from")}
          <div class="field"><label class="label" for="lTitle">Título</label><input class="input" id="lTitle" placeholder="Ex.: para ler quando bater saudade" maxlength="80" autofocus /></div>
          <div class="field"><label class="label" for="lText">Cartinha</label><textarea class="textarea" id="lText" style="min-height:200px" placeholder="Meu amor…"></textarea></div>
          <div class="lock-opt">
            <div class="lock-opt-row">
              <button type="button" class="switch" role="switch" aria-checked="false" id="lLock" aria-labelledby="lLockLbl"></button>
              <div><span id="lLockLbl" class="lock-opt-title">Só abrir num dia especial</span>
              <span class="small subtle" style="display:block">O envelope fica trancado até a data escolhida.</span></div>
            </div>
            <div class="lock-fields" id="lLockFields" hidden>
              <div class="field"><label class="label" for="lLabel">Nome do dia</label>
                <input class="input" id="lLabel" list="lLabels" maxlength="60" placeholder="Ex.: nosso aniversário" autocomplete="off" />
                <datalist id="lLabels">${labels.map((x) => `<option value="${esc(x)}"></option>`).join("")}</datalist></div>
              <div class="field"><label class="label" for="lUnlock">Abre em</label><input class="input" type="date" id="lUnlock" min="${tomorrow}" /></div>
            </div>
          </div>
          <p class="field-error" id="lErr"></p>
          <div class="modal-foot" style="margin-top:0"><button type="button" class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-primary" type="submit" id="lSubmit">Fechar o envelope <span class="arrow" aria-hidden="true">›</span></button></div>
        </form>`,
      onMount(box, api) {
        wireRadios(box);
        const lock = $("#lLock", box), fields = $("#lLockFields", box);
        lock.addEventListener("click", () => {
          const on = lock.getAttribute("aria-checked") !== "true";
          lock.setAttribute("aria-checked", String(on));
          fields.hidden = !on;
          $("#lSubmit", box).firstChild.textContent = on ? "Trancar o envelope " : "Fechar o envelope ";
          if (on) {
            if (G && !REDUCE) G.fromTo(fields, { y: -8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "elastic.out(1, 0.8)", clearProps: "transform,opacity" });
            setTimeout(() => $("#lLabel", box).focus(), 30);
          }
        });
        $("#f", box).addEventListener("submit", (e) => {
          e.preventDefault();
          guard(async () => {
            const err = $("#lErr", box);
            err.textContent = "";
            const text = $("#lText", box).value.trim();
            if (!text) { err.textContent = "Escreva pelo menos uma frase."; $("#lText", box).focus(); return; }
            const locked = lock.getAttribute("aria-checked") === "true";
            const unlockAt = locked ? $("#lUnlock", box).value : "";
            const unlockLabel = locked ? $("#lLabel", box).value.trim() : "";
            if (locked && !unlockAt) { err.textContent = "Escolha o dia em que a cartinha vai abrir."; $("#lUnlock", box).focus(); return; }
            if (locked && unlockAt <= todayISO()) { err.textContent = "O dia para abrir precisa ser depois de hoje."; $("#lUnlock", box).focus(); return; }
            const from = box.querySelector('[data-pick="from"][aria-checked=true]')?.dataset.val || "gabriel";
            await Store.upsert("letters", {
              from, to: from === "gabriel" ? "naomy" : "gabriel", title: $("#lTitle", box).value.trim() || "Para você", text, date: todayISO(),
              ...(locked ? { unlockAt, unlockLabel } : {}),
            });
            api.close();
            savedPing();
            toast(locked ? `Cartinha trancada até ${fmtShort(unlockAt)}.` : "Cartinha enviada para o envelope.", { mood: "apaixonado" });
            // o aviso nunca mostra o texto da cartinha, só que ela chegou
            window.Notify && Notify.event(locked
              ? { title: "Chegou uma cartinha trancada", body: `Abre em ${fmtShort(unlockAt)}${unlockLabel ? ` · ${unlockLabel}` : ""}`, url: "#cartinhas" }
              : { title: "Chegou uma cartinha para você", body: $("#lTitle", box).value.trim() || "Para você", url: "#cartinhas" });
            burst(innerWidth / 2, innerHeight / 2);
            go("cartinhas");
          });
        });
      },
    });
  }

  async function openLetter(btn, id) {
    const l = await Store.get("letters", id);
    if (!l) return;
    if (isLocked(l)) return lockedLetter(btn, l);
    const special = l.unlockAt
      ? (l.unlockAt === todayISO() ? `Hoje é o dia${l.unlockLabel ? `: ${l.unlockLabel}` : ""}!` : `Guardada até ${fmtShort(l.unlockAt)}${l.unlockLabel ? ` · ${l.unlockLabel}` : ""}`)
      : "";
    const show = () => openModal({
      label: l.title,
      html: `<div class="modal-head"><div><span class="kicker">${special ? `${esc(special)} · ` : ""}De ${esc(AUTHORS[l.from])} para ${esc(AUTHORS[l.to])} · ${esc(fmtLong(l.date))}</span><h2 class="h-page">${esc(l.title)}</h2></div>
        <button class="icon-btn" data-close aria-label="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <p class="letter-full measure">${esc(l.text)}</p>
        <p class="letter-sign">Com amor, ${esc(AUTHORS[l.from])}</p>
        <div class="modal-foot"><button class="btn btn-danger" id="lDel">Excluir</button><span class="spacer"></span><button class="btn btn-primary" data-close>Guardar de volta</button></div>`,
      onMount(box, api) {
        if (l.unlockAt === todayISO()) burst(innerWidth / 2, innerHeight / 3, 14);
        $("#lDel", box).addEventListener("click", async () => {
          if (!(await confirmModal({ title: "Excluir esta cartinha?", text: "Ela some do correio e não dá para desfazer." }))) return;
          await Store.remove("letters", id);
          api.close(); savedPing(); go("cartinhas");
        });
      },
      onClose() { if (G && btn.isConnected) G.set($(".env-flap", btn), { zIndex: 3 }); if (G && btn.isConnected) G.to([$(".env-flap", btn), $(".env-letter", btn), $(".env-seal", btn)], { rotationX: 0, y: 0, scale: 1, opacity: 1, duration: 0.5, ease: "power3.out" }); },
    });
    if (!G || REDUCE) return show();
    const flap = $(".env-flap", btn), letter = $(".env-letter", btn), seal = $(".env-seal", btn);
    G.timeline({ onComplete: show })
      .to(seal, { scale: 1.3, opacity: 0, duration: 0.25, ease: "power2.in" })
      .to(flap, { rotationX: 180, transformPerspective: 800, duration: 0.45, ease: "power3.inOut" }, 0.1)
      .set(flap, { zIndex: 0 }, 0.32)
      .to(letter, { y: -46, duration: 0.5, ease: "elastic.out(1, 0.7)" }, 0.35);
  }

  /* =========================================================
     EVENTOS GLOBAIS (delegação)
     ========================================================= */
  function initEvents() {
    $("#nav").addEventListener("click", (e) => { const b = e.target.closest(".nav-item"); if (b && b.dataset.view !== current) go(b.dataset.view); });
    addEventListener("resize", () => moveIndicator(true));
    $("#logout").addEventListener("click", async () => {
      await Auth.signOut();
      Store.useAdapter(Store.LocalAdapter);
      toast("Até logo!", { mood: "saudade" });
      showLogin();
    });

    document.addEventListener("click", async (e) => {
      const t = e.target;
      const goBtn = t.closest("[data-go]");
      if (goBtn && !$("#app").hidden) { if (goBtn.dataset.go !== current) go(goBtn.dataset.go); return; }

      const tj = t.closest("[data-tljump]");
      if (tj) {
        const sec = $(`#m-${tj.dataset.tljump}`);
        $$(".tl-item", sec).forEach((i) => G && G.set(i, { clearProps: "transform,opacity" }));
        tlSetActive(tj.dataset.tljump);
        return tlScrollTo(sec);
      }
      const to = t.closest("[data-tlorder]");
      if (to) { if (to.dataset.tlorder !== tlOrder) { tlOrder = to.dataset.tlorder; go("dias"); } return; }

      if (t.closest("#calTitleBtn")) return calPickerToggle();
      const cm = t.closest("[data-cal-month]");
      if (cm) { calPickerToggle(false); return calGoTo(cm.dataset.calMonth); }
      if (!t.closest("#calPicker")) calPickerToggle(false);
      const cn = t.closest("[data-cal-nav]");
      if (cn) return calShift(Number(cn.dataset.calNav));
      const cd = t.closest("[data-cal-date]");
      if (cd) return calOpen(cd.dataset.calDate);

      const retry = t.closest("[data-go-retry]");
      if (retry) return go(retry.dataset.goRetry);

      const act = t.closest("[data-act]")?.dataset.act;
      if (act === "upload-local") return guard(async () => {
        const b = t.closest("[data-act]");
        b.disabled = true;
        b.textContent = "Enviando…";
        try {
          const n = await Cloud.uploadLocal();
          Store.useAdapter(Store.SupabaseAdapter(Cloud.client));
          toast(`${n} ${n === 1 ? "memória enviada" : "memórias enviadas"} para a nuvem.`, { mood: "apaixonado" });
          burst(innerWidth / 2, innerHeight / 2, 12);
          go("inicio");
        } catch (err) {
          console.error(err);
          b.disabled = false;
          b.innerHTML = `Tentar de novo <span class="arrow" aria-hidden="true">›</span>`;
          toast("Não consegui enviar. Tente de novo.", { mood: "saudade" });
        }
      });
      if (act === "today") {
        const ex = (await Store.list("days")).find((d) => d.date === todayISO());
        return ex ? dayDetail(ex.id) : dayForm();
      }
      if (act === "new-day") return dayForm();
      if (act === "new-moment") return momentForm();
      if (act === "new-letter") return letterForm();
      if (act === "new-first") return firstForm();
      if (act === "new-idea") return ideaForm();
      const ie = t.closest("[data-idea-edit]");
      if (ie) return ideaForm(((await Store.getSettings()).customIdeas || []).find((x) => x.id === ie.dataset.ideaEdit));
      const idn = t.closest("[data-idea-done]");
      if (idn) { await updateIdeas((l) => l.map((x) => (x.id === idn.dataset.ideaDone ? { ...x, done: !x.done } : x))); return refresh(); }
      const idd = t.closest("[data-idea-del]");
      if (idd) {
        const it = ((await Store.getSettings()).customIdeas || []).find((x) => x.id === idd.dataset.ideaDel);
        if (!it || !(await confirmModal({ title: `Excluir “${it.title}”?`, text: "A ideia some da lista." }))) return;
        await updateIdeas((l) => l.filter((x) => x.id !== it.id));
        return refresh();
      }
      const fi = t.closest("[data-first-idea]");
      if (fi) return firstForm(null, fi.dataset.firstIdea);
      const nw = t.closest("[data-notify-who]");
      if (nw) { $$("[data-notify-who]").forEach((b) => b.setAttribute("aria-checked", String(b === nw))); Notify.setWho(nw.dataset.notifyWho); return; }
      const na = t.closest("[data-notify]");
      if (na) return notifyAction(na.dataset.notify, na);
      const um = t.closest("[data-unmark]");
      if (um) {
        const m = await Store.get("moments", um.dataset.unmark);
        if (!m) return;
        await Store.upsert("moments", { ...m, milestone: false });
        savedPing();
        toast("Saiu dos marcos. Ele continua em Momentos.", { mood: "tranquilo", action: { label: "Desfazer", fn: async () => { await Store.upsert("moments", { ...m, milestone: true }); refresh(); } } });
        return refresh();
      }
      const ef = t.closest("[data-edit-first]");
      if (ef) return firstForm(await Store.get("moments", ef.dataset.editFirst));
      if (act === "edit-since") {
        const s = await Store.getSettings();
        return openModal({
          label: "Data de início",
          html: `<div class="modal-head"><div><span class="kicker">Contador</span><h2 class="h-page">Quando tudo começou?</h2></div></div>
            <form class="modal-form" id="f"><div class="field"><label class="label" for="sDate">Data</label><input class="input" type="date" id="sDate" value="${esc(s.since || "")}" max="${todayISO()}" required autofocus /></div>
            <div class="modal-foot"><button type="button" class="btn btn-secondary" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Salvar <span class="arrow" aria-hidden="true">›</span></button></div></form>`,
          onMount(box, api) { $("#f", box).addEventListener("submit", async (ev) => { ev.preventDefault(); const v = $("#sDate", box).value; if (!v) return; await Store.saveSettings({ since: v }); api.close(); savedPing(); go("inicio"); }); },
        });
      }
      if (act === "examples") return guard(async () => { await Store.loadExamples(); toast("Exemplos carregados. Dá para limpar no Início.", { mood: "rindo" }); await go(current); });
      if (act === "clear-examples") return guard(async () => { await Store.clearExamples(); savedPing(); toast("Exemplos removidos."); await go(current); });

      const day = t.closest("[data-day]");
      if (day) return dayDetail(day.dataset.day);

      const f = t.closest("[data-filter]");
      if (f) { momentFilter = f.dataset.filter; return go("momentos"); }
      const lf = t.closest("[data-lfilter]");
      if (lf) { letterFilter = lf.dataset.lfilter; return go("cartinhas"); }

      const fav = t.closest("[data-fav]");
      if (fav) {
        const m = await Store.get("moments", fav.dataset.fav);
        m.favorite = !m.favorite;
        fav.setAttribute("aria-pressed", String(m.favorite));
        fav.setAttribute("aria-label", m.favorite ? "Tirar dos favoritos" : "Favoritar");
        if (m.favorite) { const r = fav.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 6); }
        if (G && !REDUCE) G.fromTo(fav.firstElementChild, { scale: 0.6 }, { scale: 1, duration: 0.8, ease: "elastic.out(1, 0.5)" });
        await Store.upsert("moments", m);
        savedPing();
        return;
      }
      const em = t.closest("[data-edit-moment]");
      if (em) return momentForm(await Store.get("moments", em.dataset.editMoment));
      const dm = t.closest("[data-del-moment]");
      if (dm) {
        const m = await Store.get("moments", dm.dataset.delMoment);
        if (!(await confirmModal({ title: `Excluir “${m.title}”?`, text: "Esse momento vai sumir e isso não dá para desfazer." }))) return;
        await Store.remove("moments", m.id);
        await Photos.remove(photoPaths(m));
        savedPing();
        return refresh();
      }

      const is = t.closest("[data-isort]");
      if (is) { ideasSort = is.dataset.isort; return go("ideias"); }
      const vote = t.closest("[data-vote]");
      if (vote) {
        Store.invalidateSettings();
        const s = await Store.getSettings();
        const votes = { ...(s.votes || {}) };
        const who = vote.dataset.who, id = vote.dataset.vote;
        const cur = new Set(votes[id] || []);
        const on = !cur.has(who);
        on ? cur.add(who) : cur.delete(who);
        votes[id] = [...cur];
        await Store.saveSettings({ votes });
        savedPing();
        if (on) {
          const r = vote.getBoundingClientRect();
          burst(r.left + r.width / 2, r.top + r.height / 2, cur.size === 2 ? 12 : 6);
          if (cur.size === 2) toast("Os dois querem! Essa vai para o topo.", { mood: "apaixonado" });
        }
        // atualiza no lugar, sem redesenhar a página
        vote.setAttribute("aria-pressed", String(on));
        vote.innerHTML = (on ? M({ mood: "apaixonado", arms: false }) : "") + (who === "gabriel" ? "Gabriel" : "Naomy") + " quer";
        if (G && !REDUCE) G.fromTo(vote, { scale: 0.9 }, { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.6)" });
        const bothEl = $$(".idea-summary [data-count]")[1];
        if (bothEl) countUp(bothEl, Object.values(votes).filter((v) => v.length === 2).length, 0.6);
        return;
      }

      const ml = t.closest("[data-mlight]");
      if (ml) {
        const m = await Store.get("moments", ml.dataset.mlight);
        if (!m) return;
        return lightbox([...(m.photos || [])], 0, {
          async onDelete(p) {
            m.photos = (m.photos || []).filter((x) => x.path !== p.path);
            await Store.upsert("moments", m);
            await Photos.remove([p.path]);
            savedPing();
            refresh();
          },
        });
      }

      const env = t.closest("[data-letter]");
      if (env) return openLetter(env, env.dataset.letter);

      const tg = t.closest("[data-toggle-dream]");
      if (tg) {
        const d = await Store.get("dreams", tg.dataset.toggleDream);
        d.done = !d.done;
        tg.setAttribute("aria-checked", String(d.done));
        tg.closest(".dream").classList.toggle("done", d.done);
        await Store.upsert("dreams", d);
        savedPing();
        if (d.done) { const r = tg.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); toast("Sonho realizado!", { mood: "apaixonado" }); }
        setTimeout(() => current === "sonhos" && go("sonhos"), 650);
        return;
      }
      const dd = t.closest("[data-del-dream]");
      if (dd) {
        const removed = await Store.remove("dreams", dd.dataset.delDream);
        await go("sonhos");
        toast("Sonho removido.", { mood: "saudade", action: { label: "Desfazer", fn: async () => { await Store.upsert("dreams", removed); go("sonhos"); } } });
        return;
      }
    });

    // seletor do calendário: ano e "ir direto para um dia"
    document.addEventListener("change", (e) => {
      if (e.target.id === "calYear") return calGoTo(`${e.target.value}-${calMonth.slice(5, 7)}`);
      if (e.target.id === "tlDate" && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return tlJumpDate(e.target.value);
      if (e.target.id === "calJump" && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
        const v = e.target.value;
        e.target.value = "";
        calPickerToggle(false);
        calGoTo(monthKey(v), v);
      }
    });

    // edição no lugar dos sonhos
    document.addEventListener("keydown", (e) => {
      const ed = e.target.closest && e.target.closest("[data-edit-dream]");
      if (ed && e.key === "Enter") { e.preventDefault(); ed.blur(); }
    });
    document.addEventListener("focusout", async (e) => {
      const ed = e.target.closest && e.target.closest("[data-edit-dream]");
      if (!ed) return;
      const d = await Store.get("dreams", ed.dataset.editDream);
      const v = ed.textContent.trim();
      if (!d) return;
      if (!v) { ed.textContent = d.title; return; }
      if (v === d.title) return;
      d.title = v;
      await Store.upsert("dreams", d);
      ed.classList.remove("flash"); void ed.offsetWidth; ed.classList.add("flash");
      savedPing();
    });

    // atalhos de teclado
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalStack.length) { modalStack[modalStack.length - 1].close(); return; }
      if (e.key === "Escape" && $("#calPicker") && !$("#calPicker").hidden) { calPickerToggle(false); $("#calTitleBtn").focus(); return; }
      if ($("#app").hidden || modalStack.length || isTyping(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.activeElement && document.activeElement.closest("#calPicker")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const i = VIEWS.indexOf(current);
        go(VIEWS[(i + (e.key === "ArrowRight" ? 1 : VIEWS.length - 1)) % VIEWS.length]);
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        ({ inicio: () => dayForm(), dias: () => dayForm(), calendario: () => dayForm(), primeiras: () => firstForm(), momentos: () => momentForm(), cartinhas: letterForm, sonhos: () => $("#dreamInput")?.focus(), ideias: () => {} })[current]();
      }
    });

    // swipe entre seções no celular
    let sx = 0, sy = 0;
    const v = $("#view");
    v.style.touchAction = "pan-y";
    v.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    v.addEventListener("touchend", (e) => {
      if (modalStack.length) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        const i = VIEWS.indexOf(current);
        go(VIEWS[(i + (dx < 0 ? 1 : VIEWS.length - 1)) % VIEWS.length]);
      }
    }, { passive: true });

    // olhinhos dos mascotes grandes seguem o cursor
    addEventListener("pointermove", (e) => {
      if ($("#app").hidden) return;
      $$("[data-look] .mascot").forEach((m) => Mascot.lookAt(m, e.clientX, e.clientY));
    }, { passive: true });
  }

  /* ---------- boot ---------- */
  function boot() {
    Mascot.ensureDefs();
    initDecor();
    initLogin();
    initEvents();
    Auth.isSignedIn().then((ok) => (ok ? showApp() : showLogin())).catch(() => showLogin());
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
