/* =========================================================
   Coraçõezinhos do fundo — personagens com articulação.
   Cada um é diferente e faz a sua coisa o tempo todo:
     acenando · com balão · casalzinho · dorminhoco · pulando · dançando
   Braços têm OMBRO + COTOVELO, pernas têm QUADRIL + JOELHO.
   Coordenadas em viewBox "0 0 200 200" (origem 0,0 para que o
   transform-origin em px funcione igual em todos os navegadores).
   O corpo do coração é desenhado em coordenadas "internas" e
   deslocado por (40, 40).
   ========================================================= */
(function () {
  const OX = 40, OY = 40;
  const HEART = "M60 100 C 22 76, 6 54, 13 35 C 20 16, 47 13, 60 32 C 73 13, 100 16, 107 35 C 114 54, 98 76, 60 100 Z";
  const INK = "#8F123B";
  const tinyHeart = (x, y, s, fill = "#B01141") =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4 C -5 0,-6 -4,-3 -6 C -1.5 -7, 0 -6, 0 -4.5 C 0 -6, 1.5 -7, 3 -6 C 6 -4, 5 0, 0 4 Z" fill="${fill}"/>`;

  /* ---------- rosto (coordenadas internas) ---------- */
  function eyes(kind) {
    if (kind === "love") return `<g class="c-eyes">${tinyHeart(46, 52, 1.7)}${tinyHeart(74, 52, 1.7)}</g>`;
    if (kind === "sleep") return `<g class="c-eyes" fill="none" stroke="#42051A" stroke-width="3" stroke-linecap="round"><path d="M40 52 Q46 57 52 52"/><path d="M68 52 Q74 57 80 52"/></g>`;
    if (kind === "happy") return `<g class="c-eyes" fill="none" stroke="#42051A" stroke-width="3" stroke-linecap="round"><path d="M40 54 Q46 46 52 54"/><path d="M68 54 Q74 46 80 54"/></g>`;
    const look = kind === "left" ? -2.5 : kind === "right" ? 2.5 : 0;
    return `<g class="c-eyes c-blink">
      <ellipse cx="46" cy="51" rx="9" ry="10" fill="#fff"/><ellipse cx="74" cy="51" rx="9" ry="10" fill="#fff"/>
      <g class="m-pupils" transform="translate(${look} 0)">
        <circle cx="46" cy="53" r="5" fill="#2A0A14"/><circle cx="74" cy="53" r="5" fill="#2A0A14"/>
        <circle cx="44" cy="50.5" r="1.8" fill="#fff"/><circle cx="72" cy="50.5" r="1.8" fill="#fff"/>
      </g></g>`;
  }
  function mouth(kind) {
    if (kind === "open") return `<path d="M52 65 Q60 78 68 65 Z" fill="#42051A"/><path d="M56 70 Q60 73.5 64 70" fill="#FF94AD"/>`;
    if (kind === "o") return `<ellipse cx="60" cy="69" rx="3.4" ry="4" fill="#42051A"/>`;
    if (kind === "kiss") return `<path d="M57 64 Q63 66 59 68.5 Q63 71 57 73" fill="none" stroke="#42051A" stroke-width="2.6" stroke-linecap="round"/>`;
    return `<path d="M53 65 Q60 72 67 65" fill="none" stroke="#42051A" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  function body({ soft = false, eye = "open", mo = "smile" } = {}) {
    return `<path d="${HEART}" fill="url(#${soft ? "heartFillSoft" : "heartFill"})"/>
      <ellipse cx="35" cy="34" rx="9" ry="5" fill="#fff" opacity=".35" transform="rotate(-28 35 34)"/>
      <ellipse cx="34" cy="64" rx="7" ry="4.2" fill="#FF94AD" opacity=".85"/><ellipse cx="86" cy="64" rx="7" ry="4.2" fill="#FF94AD" opacity=".85"/>
      ${eyes(eye)}${mouth(mo)}`;
  }

  /* ---------- membros articulados (coordenadas externas) ---------- */
  const P = (x, y) => ({ x: x + OX, y: y + OY });
  const SHOULDER = { l: P(16, 58), r: P(104, 58) };
  const HIP = { l: P(50, 92), r: P(70, 92) };

  /** Braço: ombro S, vetor do braço u, vetor do antebraço f. */
  function arm(cls, S, u, f) {
    const E = { x: S.x + u[0], y: S.y + u[1] }, H = { x: E.x + f[0], y: E.y + f[1] };
    return `<g class="j ${cls}-u" style="transform-origin:${S.x}px ${S.y}px">
      <line x1="${S.x}" y1="${S.y}" x2="${E.x}" y2="${E.y}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <g class="j ${cls}-f" style="transform-origin:${E.x}px ${E.y}px">
        <line x1="${E.x}" y1="${E.y}" x2="${H.x}" y2="${H.y}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="${H.x}" cy="${H.y}" r="5.5" fill="#EE3463" stroke="${INK}" stroke-width="2"/>
      </g></g>`;
  }
  /** Perna: quadril Q, coxa t, canela s, pé virado para dir (-1 ou 1). */
  function leg(cls, Q, t, s, dir) {
    const K = { x: Q.x + t[0], y: Q.y + t[1] }, F = { x: K.x + s[0], y: K.y + s[1] };
    return `<g class="j ${cls}-t" style="transform-origin:${Q.x}px ${Q.y}px">
      <line x1="${Q.x}" y1="${Q.y}" x2="${K.x}" y2="${K.y}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <g class="j ${cls}-s" style="transform-origin:${K.x}px ${K.y}px">
        <line x1="${K.x}" y1="${K.y}" x2="${F.x}" y2="${F.y}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="${F.x + dir * 3}" cy="${F.y + 2}" rx="7" ry="4" fill="${INK}"/>
      </g></g>`;
  }
  const legs = () => leg("ll", HIP.l, [-1, 11], [-1, 11], -1) + leg("rl", HIP.r, [1, 11], [1, 11], 1);
  const restArmL = () => arm("la", SHOULDER.l, [-10, 12], [-2, 13]);
  const restArmR = () => arm("ra", SHOULDER.r, [10, 12], [2, 13]);
  const shadow = (cx = 100, w = 30, cy = OY + 120) => `<ellipse class="c-shadow" cx="${cx}" cy="${cy}" rx="${w}" ry="5" fill="#771437" opacity=".16" style="transform-origin:${cx}px ${cy}px"/>`;
  const svg = (name, inner, label) => `<svg class="critter c-${name}" viewBox="0 0 200 200" aria-hidden="true" focusable="false" data-critter="${label}">${inner}</svg>`;

  /* ---------- personagens ---------- */
  const C = {
    // 1. Acenando: ombro sobe, cotovelo faz o tchau
    wave: () => svg("wave", `${shadow()}
      <g class="c-all">
        ${legs()}
        <g transform="translate(${OX} ${OY})">${body({ eye: "open", mo: "open" })}</g>
        ${restArmL()}
        ${arm("ra", SHOULDER.r, [16, -8], [4, -20])}
      </g>`, "acenando"),

    // 2. Com balão: o balão balança preso na mão levantada
    balloon: () => {
      const H = { x: SHOULDER.l.x - 14 - 4, y: SHOULDER.l.y - 12 - 20 };
      return svg("balloon", `${shadow()}
        <g class="c-all">
          ${legs()}
          <g transform="translate(${OX} ${OY})">${body({ soft: true, eye: "right", mo: "smile" })}</g>
          ${restArmR()}
          <g class="c-balloon" style="transform-origin:${H.x}px ${H.y}px">
            <path d="M${H.x} ${H.y} C ${H.x - 8} ${H.y - 14}, ${H.x + 6} ${H.y - 26}, ${H.x - 4} ${H.y - 38}" fill="none" stroke="${INK}" stroke-width="1.6"/>
            <g transform="translate(${H.x - 4} ${H.y - 52}) scale(.3) translate(-60 -60)"><path d="${HEART}" fill="url(#heartFill)"/><ellipse cx="35" cy="34" rx="9" ry="5" fill="#fff" opacity=".5" transform="rotate(-28 35 34)"/></g>
          </g>
          ${arm("la", SHOULDER.l, [-14, -12], [-4, -20])}
        </g>`, "balão");
    },

    // 3. Casalzinho: de mãos dadas, se inclinam um para o outro, solta coraçãozinho
    couple: () => {
      const A = `<g class="c-a" style="transform-origin:49px 154px"><g transform="translate(12 82) scale(.62)">
          ${leg("ll", { x: 50, y: 92 }, [-1, 11], [-1, 11], -1)}${leg("rl", { x: 70, y: 92 }, [1, 11], [1, 11], 1)}
          ${body({ eye: "love", mo: "smile" })}
          <line x1="16" y1="58" x2="4" y2="76" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="4" cy="76" r="5.5" fill="#EE3463" stroke="${INK}" stroke-width="2"/>
          <line x1="104" y1="58" x2="128" y2="74" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        </g></g>`;
      const B = `<g class="c-b" style="transform-origin:133px 154px"><g transform="translate(96 82) scale(.62)">
          ${leg("ll", { x: 50, y: 92 }, [-1, 11], [-1, 11], -1)}${leg("rl", { x: 70, y: 92 }, [1, 11], [1, 11], 1)}
          ${body({ soft: true, eye: "left", mo: "smile" })}
          <line x1="16" y1="58" x2="-8" y2="74" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
          <line x1="104" y1="58" x2="116" y2="76" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="116" cy="76" r="5.5" fill="#EE3463" stroke="${INK}" stroke-width="2"/>
        </g></g>`;
      return svg("couple", `${shadow(91, 60, 157)}
        <g class="c-all">${A}${B}
          <circle class="c-hands" cx="91" cy="128" r="4.4" fill="#EE3463" stroke="${INK}" stroke-width="1.4"/>
          <g class="c-pop" style="transform-origin:100px 80px">${tinyHeart(100, 80, 2.2, "#EE3463")}</g>
        </g>`, "casalzinho");
    },

    // 4. Dorminhoco: respira devagar e solta zzz
    sleep: () => svg("sleep", `${shadow()}
      <g class="c-all">
        ${legs()}
        <g class="c-breathe" style="transform-origin:100px 140px">
          <g transform="translate(${OX} ${OY})">${body({ soft: true, eye: "sleep", mo: "o" })}</g>
          ${arm("la", SHOULDER.l, [-6, 14], [10, 6])}${arm("ra", SHOULDER.r, [6, 14], [-10, 6])}
        </g>
        <g font-family="Montserrat, sans-serif" font-weight="800" fill="#D41A4E">
          <text class="c-z z1" x="150" y="62" font-size="16">z</text>
          <text class="c-z z2" x="160" y="48" font-size="20">z</text>
          <text class="c-z z3" x="172" y="32" font-size="24">z</text>
        </g>
      </g>`, "dorminhoco"),

    // 5. Pulando: agacha (joelhos dobram), pula com os braços pra cima, aterrissa amassando
    hop: () => svg("hop", `${shadow()}
      <g class="c-jump" style="transform-origin:100px 170px">
        ${legs()}
        <g transform="translate(${OX} ${OY})">${body({ eye: "happy", mo: "open" })}</g>
        ${restArmL()}${restArmR()}
      </g>`, "pulando"),

    // 6. Dançando: rebola, braços alternam com cotovelo, pernas dão passinho
    dance: () => svg("dance", `${shadow()}
      <g class="c-groove" style="transform-origin:100px 165px">
        ${legs()}
        <g transform="translate(${OX} ${OY})">${body({ eye: "love", mo: "open" })}</g>
        ${restArmL()}${restArmR()}
      </g>
      <g font-family="Montserrat, sans-serif" font-weight="800" fill="#D41A4E">
        <text class="c-note n1" x="22" y="70" font-size="20">♪</text>
        <text class="c-note n2" x="168" y="60" font-size="18">♫</text>
      </g>`, "dançando"),

    // 7. Mandando beijo: mão vai na boca e um coraçãozinho voa
    kiss: () => svg("kiss", `${shadow()}
      <g class="c-all">
        ${legs()}
        <g transform="translate(${OX} ${OY})">${body({ eye: "happy", mo: "kiss" })}</g>
        ${restArmL()}
        ${arm("ra", SHOULDER.r, [8, 14], [2, 14])}
        <g class="c-kissheart" style="transform-origin:112px 104px">${tinyHeart(112, 104, 2.4, "#EE3463")}</g>
      </g>`, "beijo"),
  };

  window.Critters = C;
})();
