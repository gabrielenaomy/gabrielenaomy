/* =========================================================
   Coraçãozinho — o mascote do site.
   Gera um SVG de coração com olhos, bochechas, bracinhos e
   perninhas. Humores: feliz, apaixonado, saudade, rindo, tranquilo.
   ========================================================= */
(function () {
  const MOODS = {
    feliz:      { label: "Feliz" },
    apaixonado: { label: "Apaixonado" },
    rindo:      { label: "Rindo à toa" },
    tranquilo:  { label: "Tranquilo" },
    saudade:    { label: "Com saudade" },
  };

  // Gradiente radial compartilhado (luz no centro → tom médio → escuro nas bordas)
  function ensureDefs() {
    if (document.getElementById("mascot-defs")) return;
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("id", "mascot-defs");
    s.setAttribute("width", "0");
    s.setAttribute("height", "0");
    s.setAttribute("aria-hidden", "true");
    s.style.position = "absolute";
    s.innerHTML = `
      <defs>
        <radialGradient id="heartFill" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stop-color="#FF94AD"/>
          <stop offset="55%" stop-color="#EE3463"/>
          <stop offset="100%" stop-color="#B01141"/>
        </radialGradient>
        <radialGradient id="heartFillSoft" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stop-color="#FFC2D0"/>
          <stop offset="60%" stop-color="#FB5F84"/>
          <stop offset="100%" stop-color="#D41A4E"/>
        </radialGradient>
      </defs>`;
    document.body.prepend(s);
  }

  const HEART = "M60 100 C 22 76, 6 54, 13 35 C 20 16, 47 13, 60 32 C 73 13, 100 16, 107 35 C 114 54, 98 76, 60 100 Z";
  const tinyHeart = (x, y, s = 1) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4 C -5 0,-6 -4,-3 -6 C -1.5 -7, 0 -6, 0 -4.5 C 0 -6, 1.5 -7, 3 -6 C 6 -4, 5 0, 0 4 Z" fill="#B01141"/>`;

  function eyes(mood) {
    if (mood === "apaixonado") {
      return `<g class="m-eyes">${tinyHeart(46, 52, 1.6)}${tinyHeart(74, 52, 1.6)}</g>`;
    }
    if (mood === "rindo" || mood === "tranquilo") {
      const d = mood === "rindo" ? "M-6 2 Q0 -6 6 2" : "M-6 -1 Q0 5 6 -1";
      return `<g class="m-eyes" fill="none" stroke="#42051A" stroke-width="3" stroke-linecap="round">
        <path transform="translate(46 52)" d="${d}"/><path transform="translate(74 52)" d="${d}"/></g>`;
    }
    return `<g class="m-eyes">
      <ellipse cx="46" cy="51" rx="9" ry="10" fill="#fff"/>
      <ellipse cx="74" cy="51" rx="9" ry="10" fill="#fff"/>
      <g class="m-pupils">
        <circle class="m-pupil" cx="46" cy="53" r="5" fill="#2A0A14"/>
        <circle class="m-pupil" cx="74" cy="53" r="5" fill="#2A0A14"/>
        <circle cx="44" cy="50.5" r="1.8" fill="#fff"/>
        <circle cx="72" cy="50.5" r="1.8" fill="#fff"/>
      </g>
    </g>`;
  }

  function mouth(mood) {
    switch (mood) {
      case "saudade":
        return `<path d="M54 71 Q60 66 66 71" fill="none" stroke="#42051A" stroke-width="2.6" stroke-linecap="round"/>
                <path class="m-tear" d="M38 60 C 36 64, 36 67, 38.5 67.5 C 41 67.5, 41 64, 38 60 Z" fill="#9AD7FF"/>`;
      case "rindo":
        return `<path d="M52 65 Q60 77 68 65 Z" fill="#42051A"/><path d="M56 70 Q60 73 64 70" fill="#FF94AD"/>`;
      case "apaixonado":
        return `<path d="M53 66 Q60 73 67 66" fill="none" stroke="#42051A" stroke-width="2.6" stroke-linecap="round"/>`;
      default:
        return `<path class="m-mouth" d="M53 65 Q60 72 67 65" fill="none" stroke="#42051A" stroke-width="2.6" stroke-linecap="round"/>`;
    }
  }

  /**
   * @param {object} o
   * @param {string} [o.mood]
   * @param {boolean} [o.soft]  cor mais clarinha
   * @param {boolean} [o.arms]  com bracinhos (default true)
   * @param {string} [o.cls]
   */
  function svg(o = {}) {
    const mood = o.mood || "feliz";
    const fill = o.soft ? "url(#heartFillSoft)" : "url(#heartFill)";
    const arms = o.arms === false ? "" : `
      <g class="m-arms" fill="none" stroke="#8F123B" stroke-width="4" stroke-linecap="round">
        <line class="m-arm m-arm-l" x1="16" y1="58" x2="5" y2="72"/>
        <line class="m-arm m-arm-r" x1="104" y1="58" x2="115" y2="72"/>
      </g>
      <g class="m-hands" fill="#EE3463" stroke="#8F123B" stroke-width="2">
        <circle class="m-hand m-hand-l" cx="5" cy="72" r="4.5"/>
        <circle class="m-hand m-hand-r" cx="115" cy="72" r="4.5"/>
      </g>`;
    return `<svg class="mascot ${o.cls || ""}" viewBox="-2 0 124 128" aria-hidden="true" focusable="false">
      <g class="m-legs" stroke="#8F123B" stroke-width="4.5" stroke-linecap="round" fill="#8F123B">
        <g class="m-leg m-leg-l"><line x1="50" y1="92" x2="48" y2="114"/><ellipse cx="45" cy="116" rx="6.5" ry="3.6" stroke="none"/></g>
        <g class="m-leg m-leg-r"><line x1="70" y1="92" x2="72" y2="114"/><ellipse cx="75" cy="116" rx="6.5" ry="3.6" stroke="none"/></g>
      </g>
      <g class="m-body">
        <path d="${HEART}" fill="${fill}"/>
        <ellipse cx="35" cy="34" rx="9" ry="5" fill="#fff" opacity=".35" transform="rotate(-28 35 34)"/>
        <ellipse cx="34" cy="64" rx="7" ry="4.2" fill="#FF94AD" opacity=".85"/>
        <ellipse cx="86" cy="64" rx="7" ry="4.2" fill="#FF94AD" opacity=".85"/>
        ${eyes(mood)}
        ${mouth(mood)}
      </g>
      ${arms}
    </svg>`;
  }

  /** Faz as pupilas de um mascote seguirem um ponto (x,y em coords de tela). */
  function lookAt(el, x, y, max = 3.2) {
    const pupils = el.querySelector(".m-pupils");
    if (!pupils) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.42;
    const dx = x - cx, dy = y - cy;
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / 260);
    pupils.setAttribute("transform", `translate(${(dx / d) * max * k} ${(dy / d) * max * k})`);
  }

  window.Mascot = { svg, lookAt, ensureDefs, MOODS };
})();
