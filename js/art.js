/* =========================================================
   art.js – Built-in antique illustrations (pure SVG, offline)
   Each illustration draws only the object (transparent background),
   so it can also be shown as a black silhouette for Mystery lots.
   Usage: GAA.art('vase') or GAA.art('coin:gold')
   ========================================================= */
(function () {
  'use strict';
  window.GAA = window.GAA || {};
  let counter = 0;

  function defs(u) {
    const lg = (id, stops, x2 = 1, y2 = 1) =>
      `<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
        .map((s, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${s}"/>`)
        .join('')}</linearGradient>`;
    const rg = (id, stops, cx = 0.4, cy = 0.35) =>
      `<radialGradient id="${u}${id}" cx="${cx}" cy="${cy}" r="0.75">${stops
        .map((s, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${s}"/>`)
        .join('')}</radialGradient>`;
    return `<defs>
      ${lg('gold', ['#fff4c2', '#e6bd55', '#a07422', '#f2d27a', '#b8892c'])}
      ${lg('silver', ['#ffffff', '#c9ced6', '#7d858f', '#e3e7eb', '#9aa1aa'])}
      ${lg('bronze', ['#f0b97a', '#a8662f', '#5e3516', '#c98a4b'])}
      ${lg('wood', ['#b97a45', '#7b4521', '#5a3015', '#94582c'], 1, 0.2)}
      ${lg('dwood', ['#5a331b', '#2e170a', '#4a2913'], 1, 0.3)}
      ${lg('iron', ['#a9b0b8', '#59606a', '#2c3138', '#7c848e'])}
      ${lg('steel', ['#ffffff', '#cfd6de', '#8d96a1', '#eef2f5'], 1, 0)}
      ${lg('terra', ['#f0a066', '#c4602d', '#8e3c17'], 1, 0.4)}
      ${lg('red', ['#ff6b6b', '#c0232b', '#6e0a10'])}
      ${lg('blue', ['#6f9cff', '#2450c8', '#0c2468'])}
      ${lg('green', ['#7fd18f', '#2a8a45', '#0f4a22'])}
      ${lg('enamel', ['#7aa8ff', '#1f49c9', '#0a1f6e', '#3d6ae0'])}
      ${lg('sky', ['#4b5d78', '#8a9bb0', '#d9c79a'], 0, 1)}
      ${lg('ivory', ['#fffdf5', '#efe6cf', '#cdbf9c'])}
      ${lg('leather', ['#8a2a1c', '#5a140c', '#7a2416'], 1, 0.3)}
      ${lg('leatherG', ['#2f6b47', '#143b25', '#24583a'], 1, 0.3)}
      ${lg('vellum', ['#f4e6c4', '#e2cc98', '#c9ab6c'])}
      ${lg('brass', ['#fff0a8', '#d4a83a', '#8a6414', '#e8c55c'])}
      ${rg('marble', ['#ffffff', '#eeeae2', '#c9c2b5', '#9e9686'])}
      ${rg('porc', ['#ffffff', '#f2f5fa', '#d3dbe8', '#a8b4c8'])}
      ${rg('glassR', ['#ffd6d6', '#e0343a', '#7a0b12'])}
      ${rg('glassG', ['#fff4c0', '#d9a520', '#7a5208'])}
      ${rg('glassB', ['#d6e6ff', '#3a6fe0', '#0d2a78'])}
      ${rg('glassS', ['#ffffff', '#c0c8d4', '#5d6672'])}
      ${rg('shine', ['rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'], 0.32, 0.28)}
      ${rg('ruby', ['#ffb3b3', '#e01b2a', '#5c0010'])}
      ${rg('pearl', ['#ffffff', '#f1ece2', '#b9b1a2'])}
      ${rg('garnet', ['#ff9a9a', '#9e0f22', '#3d0008'])}
      ${rg('dial', ['#ffffff', '#f7f1e3', '#ddd2b8'])}
      <filter id="${u}blur"><feGaussianBlur stdDeviation="7"/></filter>
      <filter id="${u}real" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="hb"/>
        <feDiffuseLighting in="hb" surfaceScale="2.6" diffuseConstant="1.22" lighting-color="#fff" result="df"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
        <feComposite in="SourceGraphic" in2="df" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="lit"/>
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="7" result="nz"/>
        <feColorMatrix in="nz" type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0 1" result="nzg"/>
        <feComponentTransfer in="nzg" result="grain"><feFuncR type="linear" slope="0.12" intercept="0.94"/><feFuncG type="linear" slope="0.12" intercept="0.94"/><feFuncB type="linear" slope="0.12" intercept="0.94"/></feComponentTransfer>
        <feComposite in="lit" in2="grain" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="tex"/>
        <feSpecularLighting in="hb" surfaceScale="3" specularConstant="0.55" specularExponent="34" lighting-color="#fff3d6" result="sp"><fePointLight x="120" y="-40" z="160"/></feSpecularLighting>
        <feComposite in="tex" in2="sp" operator="arithmetic" k1="0" k2="1" k3="0.38" k4="0" result="shiny"/>
        <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="ao"/>
        <feOffset in="ao" dx="6" dy="9" result="aoo"/>
        <feComposite in="SourceAlpha" in2="aoo" operator="out" result="rim"/>
        <feFlood flood-color="#000" flood-opacity="0.35"/><feComposite in2="rim" operator="in" result="rimDark"/>
        <feMerge result="m"><feMergeNode in="shiny"/></feMerge>
        <feComposite in="m" in2="SourceAlpha" operator="in"/>
      </filter>
    </defs>`;
  }

  const F = (u, id) => `url(#${u}${id})`;

  /* ---------- Individual illustrations ---------- */
  const draw = {
    coin(u, v) {
      const m = v === 'gold' ? 'gold' : 'silver';
      return `<path id="${u}arc" d="M-92,0 A92,92 0 1,1 92,0" fill="none"/>
      <g transform="translate(200,190)">
        <circle r="130" fill="${F(u, m)}"/>
        <circle r="121" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="4" stroke-dasharray="3 7"/>
        <circle r="110" fill="${F(u, m)}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>
        <path d="M-18,-72 C24,-82 52,-52 46,-16 C45,-2 56,8 52,15 C48,20 42,21 42,27 C44,35 38,41 30,41 C30,53 24,62 10,64 L6,92 L-52,92 C-46,60 -62,40 -57,10 C-54,-30 -46,-63 -18,-72Z" fill="rgba(0,0,0,.2)" stroke="rgba(255,255,255,.45)" stroke-width="2.5"/>
        ${[-60, -40, -20, 0, 20].map((a, i) => `<ellipse cx="${-40 + i * 9}" cy="${-62 + Math.abs(i - 2) * 6}" rx="5" ry="11" transform="rotate(${a} ${-40 + i * 9} ${-62 + Math.abs(i - 2) * 6})" fill="rgba(0,0,0,.22)"/>`).join('')}
        <text font-family="Georgia,serif" font-size="19" letter-spacing="5" fill="rgba(0,0,0,.35)"><textPath href="#${u}arc" startOffset="50%" text-anchor="middle">${v === 'gold' ? 'CAESAR · AVGVSTVS' : 'ROMA · DENARIVS'}</textPath></text>
        <circle r="130" fill="${F(u, 'shine')}"/>
      </g>`;
    },
    hoard(u) {
      const coin = (x, y, r, rot) => `<g transform="translate(${x},${y}) rotate(${rot})"><ellipse rx="${r}" ry="${r * 0.42}" fill="${F(u, 'silver')}" stroke="rgba(0,0,0,.3)" stroke-width="1.5"/><ellipse rx="${r * 0.72}" ry="${r * 0.3}" fill="none" stroke="rgba(0,0,0,.18)"/></g>`;
      return `<path d="M120,150 C100,200 105,300 150,345 L250,345 C295,300 300,200 280,150 Z" fill="${F(u, 'terra')}"/>
      <path d="M110,150 L290,150 C292,135 285,125 270,122 L130,122 C115,125 108,135 110,150Z" fill="#b0532a"/>
      <path d="M135,200 Q200,215 265,200" stroke="rgba(0,0,0,.18)" stroke-width="6" fill="none"/>
      <path d="M140,250 Q200,265 260,250" stroke="rgba(255,255,255,.12)" stroke-width="4" fill="none"/>
      ${coin(160, 118, 24, -8)}${coin(205, 110, 26, 6)}${coin(245, 120, 23, -4)}${coin(185, 98, 22, 12)}${coin(228, 96, 22, -12)}${coin(205, 82, 21, 0)}
      ${coin(300, 345, 22, 10)}${coin(105, 350, 20, -14)}${coin(330, 330, 18, 30)}${coin(75, 338, 17, -30)}
      <ellipse cx="170" cy="230" rx="22" ry="60" fill="${F(u, 'shine')}" opacity=".5"/>`;
    },
    scarab(u) {
      return `<g transform="translate(200,200)">
        <ellipse rx="105" ry="138" fill="#1b5c8f"/>
        <ellipse rx="105" ry="138" fill="url(#${u}glassB)" opacity=".85"/>
        <path d="M-100,-40 Q0,-55 100,-40" stroke="#0b2c4a" stroke-width="6" fill="none"/>
        <path d="M0,-40 L0,130" stroke="#0b2c4a" stroke-width="6"/>
        <ellipse cx="0" cy="-95" rx="58" ry="38" fill="#24709f" stroke="#0b2c4a" stroke-width="5"/>
        <path d="M-35,-120 Q0,-150 35,-120" stroke="#0b2c4a" stroke-width="5" fill="none"/>
        ${[-1, 1].map(s => `<path d="M${s * 100},-20 L${s * 140},-50 M${s * 104},40 L${s * 150},40 M${s * 92},100 L${s * 135},140" stroke="#163f63" stroke-width="9" stroke-linecap="round"/>`).join('')}
        <path d="M-60,10 q15,25 0,50 M60,10 q-15,25 0,50" stroke="#0b2c4a" stroke-width="4" fill="none"/>
        <ellipse cx="-35" cy="-60" rx="30" ry="55" fill="${F(u, 'shine')}"/>
      </g>`;
    },
    mask(u) {
      return `<g transform="translate(200,205)">
        <path d="M-120,-80 C-130,-150 130,-150 120,-80 L135,120 C110,160 -110,160 -135,120Z" fill="${F(u, 'blue')}"/>
        ${[...Array(9)].map((_, i) => `<path d="M${-128 + i * 32},-60 L${-132 + i * 33},130" stroke="${F(u, 'gold')}" stroke-width="9"/>`).join('')}
        <path d="M-78,-90 C-80,-150 80,-150 78,-90 L80,40 C70,110 -70,110 -80,40Z" fill="${F(u, 'gold')}"/>
        <path d="M-60,-40 q25,-14 48,0 M12,-40 q25,-14 48,0" stroke="#1d2a4a" stroke-width="6" fill="none"/>
        <ellipse cx="-36" cy="-22" rx="22" ry="11" fill="#fff"/><ellipse cx="36" cy="-22" rx="22" ry="11" fill="#fff"/>
        <circle cx="-36" cy="-22" r="8" fill="#111"/><circle cx="36" cy="-22" r="8" fill="#111"/>
        <path d="M-58,-22 L-75,-10 M58,-22 L75,-10" stroke="#1d2a4a" stroke-width="5"/>
        <path d="M0,-15 L-10,30 L10,30Z" fill="rgba(0,0,0,.15)"/>
        <path d="M-24,55 Q0,68 24,55" stroke="#8a5a14" stroke-width="7" fill="none"/>
        <path d="M-16,90 L-12,150 L12,150 L16,90Z" fill="${F(u, 'gold')}"/>
        ${[...Array(5)].map((_, i) => `<path d="M-100,${110 + i * 8} Q0,${135 + i * 8} 100,${110 + i * 8}" stroke="${i % 2 ? '#c0392b' : '#2a6cc9'}" stroke-width="7" fill="none"/>`).join('')}
        <ellipse cx="-35" cy="-80" rx="35" ry="55" fill="${F(u, 'shine')}"/>
      </g>`;
    },
    sword(u) {
      return `<g transform="rotate(-38 200 200)">
        <path d="M193,40 L207,40 L211,265 L189,265Z" fill="${F(u, 'steel')}" stroke="#6c7480" stroke-width="2"/>
        <path d="M200,30 L211,48 L189,48Z" fill="${F(u, 'steel')}"/>
        <path d="M200,48 L200,262" stroke="#8b939e" stroke-width="2"/>
        <rect x="140" y="262" width="120" height="16" rx="8" fill="${F(u, 'bronze')}"/>
        <rect x="191" y="278" width="18" height="70" fill="#4a2a17"/>
        ${[...Array(6)].map((_, i) => `<path d="M191,${284 + i * 11} L209,${290 + i * 11}" stroke="#2a160b" stroke-width="3"/>`).join('')}
        <circle cx="200" cy="360" r="17" fill="${F(u, 'bronze')}"/>
        <path d="M197,90 l6,0 l-3,8z" fill="#a8762c"/>
      </g>`;
    },
    katana(u) {
      return `<g transform="rotate(-30 200 200)">
        <path d="M110,95 Q210,40 330,60 L332,70 Q215,58 118,112Z" fill="${F(u, 'steel')}" stroke="#7d8692" stroke-width="1.5"/>
        <path d="M120,100 Q215,55 328,64" stroke="#e9eef3" stroke-width="2.5" fill="none" stroke-dasharray="10 4 6 4"/>
        <ellipse cx="112" cy="108" rx="9" ry="22" transform="rotate(-25 112 108)" fill="${F(u, 'gold')}"/>
        <path d="M108,112 L40,150 L46,162 L114,124Z" fill="#1d1d24"/>
        ${[...Array(6)].map((_, i) => `<path d="M${100 - i * 11},${118 + i * 6} l6,12" stroke="#c7b07a" stroke-width="4"/>`).join('')}
        <path d="M90,250 Q210,190 340,210 L342,226 Q215,210 96,268Z" fill="#2a0f12"/>
        <path d="M120,236 Q215,195 330,212" stroke="#8b1a22" stroke-width="3" fill="none"/>
        ${[160, 230, 300].map(x => `<rect x="${x}" y="${215 - (x - 160) * 0.12}" width="8" height="18" fill="${F(u, 'gold')}" transform="rotate(-12 ${x} 220)"/>`).join('')}
      </g>`;
    },
    pocketwatch(u, v) {
      const m = v === 'silver' ? 'silver' : 'gold';
      return `<g transform="translate(200,215)">
        <path d="M0,-150 C-30,-170 -30,-205 0,-205 C30,-205 30,-170 0,-150" fill="none" stroke="${F(u, m)}" stroke-width="10"/>
        <rect x="-16" y="-158" width="32" height="26" rx="6" fill="${F(u, m)}"/>
        <circle r="132" fill="${F(u, m)}"/>
        <circle r="112" fill="${F(u, 'dial')}" stroke="rgba(0,0,0,.25)" stroke-width="3"/>
        ${[...Array(12)].map((_, i) => { const a = (i * 30 - 90) * Math.PI / 180; return `<text x="${Math.cos(a) * 88}" y="${Math.sin(a) * 88 + 7}" font-family="Georgia,serif" font-size="20" text-anchor="middle" fill="#1d1d24">${['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]}</text>`; }).join('')}
        <circle cy="45" r="22" fill="none" stroke="#999" stroke-width="1.5"/>
        <path d="M0,0 L-38,-52" stroke="#16224a" stroke-width="6" stroke-linecap="round"/>
        <path d="M0,0 L58,-30" stroke="#16224a" stroke-width="4" stroke-linecap="round"/>
        <circle r="7" fill="#16224a"/>
        <circle r="132" fill="${F(u, 'shine')}"/>
      </g>`;
    },
    painting(u) {
      return `<g>
        <rect x="40" y="60" width="320" height="260" fill="${F(u, 'gold')}"/>
        <rect x="58" y="78" width="284" height="224" fill="#6b4a1c"/>
        <rect x="66" y="86" width="268" height="208" fill="${F(u, 'sky')}"/>
        <path d="M66,150 C110,120 150,160 200,130 C250,105 290,140 334,120 L334,86 L66,86Z" fill="#3a465a" opacity=".7"/>
        <path d="M66,240 C120,225 200,235 334,220 L334,294 L66,294Z" fill="#4e5a2a"/>
        <path d="M66,262 C150,250 230,262 334,250 L334,294 L66,294Z" fill="#3a4320"/>
        <rect x="236" y="180" width="22" height="50" fill="#5a3a1c"/>
        <path d="M230,182 L247,160 L264,182Z" fill="#3e2812"/>
        <g transform="translate(247,170)">${[0, 90, 45, 135].map(a => `<rect x="-3" y="-48" width="6" height="96" fill="#d8c9a0" transform="rotate(${a + 20})"/>`).join('')}</g>
        <path d="M100,236 L104,222 L108,236Z M118,240 L122,228 L126,240Z" fill="#2a2a1a"/>
        <rect x="58" y="78" width="284" height="224" fill="none" stroke="#3b260c" stroke-width="3"/>
        <rect x="40" y="60" width="320" height="260" fill="none" stroke="#8a6216" stroke-width="4"/>
        <text x="320" y="286" font-family="Georgia,serif" font-style="italic" font-size="11" fill="#1d1d10" text-anchor="end">vR·1652</text>
      </g>`;
    },
    portrait(u) {
      return `<g>
        <ellipse cx="200" cy="195" rx="140" ry="170" fill="${F(u, 'gold')}"/>
        <ellipse cx="200" cy="195" rx="118" ry="148" fill="#2c2416"/>
        <ellipse cx="200" cy="195" rx="110" ry="140" fill="#3d4b5a"/>
        <path d="M110,330 C115,260 150,240 200,240 C250,240 285,260 290,330Z" fill="${F(u, 'blue')}"/>
        <path d="M168,240 Q200,280 232,240" fill="#f4dcc8"/>
        <rect x="186" y="200" width="28" height="44" fill="#f0d2bc"/>
        <ellipse cx="200" cy="178" rx="40" ry="50" fill="#f6dfcc"/>
        <path d="M150,170 C140,90 260,90 250,170 C262,130 250,70 200,66 C150,70 138,130 150,170Z" fill="#f2f0ea"/>
        ${[[150, 120], [250, 120], [165, 92], [235, 92], [200, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="20" fill="#f7f5f0"/>`).join('')}
        <circle cx="185" cy="178" r="3.5" fill="#333"/><circle cx="215" cy="178" r="3.5" fill="#333"/>
        <path d="M190,206 Q200,212 210,206" stroke="#b5485a" stroke-width="3.5" fill="none"/>
        <circle cx="178" cy="195" r="6" fill="#f0a0a0" opacity=".5"/><circle cx="222" cy="195" r="6" fill="#f0a0a0" opacity=".5"/>
        <path d="M160,262 Q200,276 240,262" stroke="#fff" stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round" fill="none"/>
        <ellipse cx="200" cy="195" rx="118" ry="148" fill="none" stroke="#7a5512" stroke-width="3"/>
      </g>`;
    },
    necklace(u) {
      const beads = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, a = Math.PI * (0.08 + 0.84 * t);
        const x = 200 - Math.cos(a) * 140, y = 90 + Math.sin(a) * 180;
        beads.push(i % 2 ? `<circle cx="${x}" cy="${y}" r="10" fill="${F(u, 'pearl')}"/>` : `<rect x="${x - 11}" y="${y - 11}" width="22" height="22" rx="4" fill="${F(u, 'gold')}" transform="rotate(45 ${x} ${y})"/><circle cx="${x}" cy="${y}" r="6" fill="${F(u, 'garnet')}"/>`);
      }
      return `${beads.join('')}
        <g transform="translate(200,300)">
          <path d="M0,-30 L36,0 L0,62 L-36,0Z" fill="${F(u, 'gold')}"/>
          <ellipse cy="8" rx="20" ry="26" fill="${F(u, 'garnet')}"/>
          <circle cy="-36" r="8" fill="${F(u, 'pearl')}"/>
          ${[-1, 1].map(s => `<circle cx="${s * 44}" cy="2" r="8" fill="${F(u, 'pearl')}"/>`).join('')}
          <circle cy="70" r="9" fill="${F(u, 'pearl')}"/>
        </g>`;
    },
    brooch(u) {
      const petals = [...Array(12)].map((_, i) => { const a = i * 30 * Math.PI / 180; return `<circle cx="${200 + Math.cos(a) * 92}" cy="${200 + Math.sin(a) * 92}" r="15" fill="${F(u, 'glassS')}" stroke="${F(u, 'gold')}" stroke-width="4"/>`; }).join('');
      return `<circle cx="200" cy="200" r="122" fill="${F(u, 'gold')}"/>
        <circle cx="200" cy="200" r="108" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="3" stroke-dasharray="2 5"/>
        ${petals}
        <ellipse cx="200" cy="200" rx="56" ry="66" fill="${F(u, 'gold')}"/>
        <ellipse cx="200" cy="200" rx="46" ry="56" fill="${F(u, 'ruby')}"/>
        <path d="M200,148 L235,190 L200,252 L165,190Z" fill="rgba(255,255,255,.18)"/>
        <ellipse cx="185" cy="180" rx="12" ry="20" fill="rgba(255,255,255,.55)"/>`;
    },
    carpet(u, v) {
      const main = v === 'blue' ? '#1f3f7a' : '#8e1b1f', mid = v === 'blue' ? '#c8742a' : '#1d2f5e', acc = v === 'blue' ? '#e9d7a8' : '#e8c77a';
      const geo = v === 'blue'
        ? [0, 1, 2].map(i => `<path d="M200,${120 + i * 70} l40,30 l-40,30 l-40,-30z" fill="${i % 2 ? acc : '#b0302a'}" stroke="${acc}" stroke-width="4"/>`).join('')
        : `<ellipse cx="200" cy="200" rx="70" ry="95" fill="${mid}"/><ellipse cx="200" cy="200" rx="48" ry="70" fill="${main}" stroke="${acc}" stroke-width="4"/><path d="M200,145 C230,180 230,220 200,255 C170,220 170,180 200,145Z" fill="${acc}"/>`;
      return `<g transform="rotate(-6 200 200)">
        ${[...Array(14)].map((_, i) => `<path d="M${88 + i * 17},40 l0,-14 M${88 + i * 17},360 l0,14" stroke="${acc}" stroke-width="3"/>`).join('')}
        <rect x="80" y="40" width="240" height="320" fill="${main}"/>
        <rect x="92" y="52" width="216" height="296" fill="none" stroke="${acc}" stroke-width="10"/>
        <rect x="108" y="68" width="184" height="264" fill="none" stroke="${mid}" stroke-width="6" stroke-dasharray="12 6"/>
        ${geo}
        ${[[130, 100], [270, 100], [130, 300], [270, 300]].map(([x, y]) => `<path d="M${x},${y - 16} l12,16 l-12,16 l-12,-16z" fill="${acc}"/>`).join('')}
        <rect x="80" y="40" width="240" height="320" fill="url(#${u}shine)" opacity=".25"/>
      </g>`;
    },
    vase(u) {
      return `<path d="M168,52 L232,52 L226,92 C300,120 318,220 285,290 C268,325 255,345 250,352 L150,352 C145,345 132,325 115,290 C82,220 100,120 174,92Z" fill="${F(u, 'porc')}"/>
        <rect x="164" y="44" width="72" height="14" rx="4" fill="#e7edf6"/>
        <path d="M180,60 L220,60 M176,78 L224,78" stroke="#1d3fa0" stroke-width="5"/>
        <path d="M130,150 C170,165 230,165 270,150" stroke="#1d3fa0" stroke-width="5" fill="none"/>
        <path d="M118,280 C170,295 230,295 282,280" stroke="#1d3fa0" stroke-width="5" fill="none"/>
        <path d="M140,215 C160,180 190,240 210,200 C225,170 250,190 262,215 C250,232 236,220 228,236 C215,262 186,232 170,250 C158,262 142,240 140,215Z" fill="#2347ad" opacity=".9"/>
        <circle cx="236" cy="202" r="5" fill="#fff"/>
        ${[...Array(9)].map((_, i) => `<path d="M${132 + i * 17},${305 + (i % 2) * 4} l8,20 l8,-20" stroke="#1d3fa0" stroke-width="3" fill="none"/>`).join('')}
        ${[...Array(7)].map((_, i) => `<circle cx="${150 + i * 17}" cy="122" r="5" fill="#2347ad"/>`).join('')}
        <ellipse cx="160" cy="200" rx="18" ry="70" fill="${F(u, 'shine')}"/>`;
    },
    bowl(u) {
      return `<path d="M60,150 L340,150 C335,250 280,300 200,300 C120,300 65,250 60,150Z" fill="${F(u, 'porc')}"/>
        <ellipse cx="200" cy="150" rx="140" ry="30" fill="#f7f9fc" stroke="#d7a64a" stroke-width="5"/>
        <ellipse cx="200" cy="150" rx="122" ry="22" fill="#e9eef5"/>
        <path d="M150,300 L250,300 L240,330 L160,330Z" fill="${F(u, 'porc')}" stroke="#d7a64a" stroke-width="3"/>
        ${[[120, 215], [200, 240], [280, 212]].map(([x, y]) => `<g transform="translate(${x},${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-13" rx="9" ry="14" fill="#f08aa6" transform="rotate(${a})"/>`).join('')}<circle r="6" fill="#f2c94c"/></g>`).join('')}
        <path d="M95,240 C130,250 160,232 180,250 M220,252 C250,232 280,250 305,232" stroke="#4f9a5a" stroke-width="4" fill="none"/>
        ${[[150, 232], [255, 238]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="5" fill="#5aac66"/>`).join('')}
        <path d="M78,180 C120,195 280,195 322,180" stroke="#d7a64a" stroke-width="3" fill="none"/>
        <ellipse cx="120" cy="210" rx="14" ry="40" fill="${F(u, 'shine')}"/>`;
    },
    violin(u) {
      return `<g transform="rotate(-18 200 210)">
        <path d="M200,140 C150,140 140,160 148,185 C155,205 138,215 138,235 C138,255 155,262 148,285 C138,320 160,350 200,350 C240,350 262,320 252,285 C245,262 262,255 262,235 C262,215 245,205 252,185 C260,160 250,140 200,140Z" fill="${F(u, 'wood')}"/>
        <path d="M200,140 C150,140 140,160 148,185 C155,205 138,215 138,235 C138,255 155,262 148,285 C138,320 160,350 200,350 C240,350 262,320 252,285 C245,262 262,255 262,235 C262,215 245,205 252,185 C260,160 250,140 200,140Z" fill="none" stroke="#3a1a0a" stroke-width="4"/>
        <path d="M172,225 c-8,10 -8,30 4,40 M228,225 c8,10 8,30 -4,40" stroke="#1a0a04" stroke-width="5" fill="none"/>
        <rect x="192" y="40" width="16" height="200" fill="#151515"/>
        <rect x="178" y="285" width="44" height="8" rx="3" fill="#1d120a"/>
        <path d="M188,330 L212,330 L206,350 L194,350Z" fill="#151515"/>
        ${[194, 198, 202, 206].map(x => `<path d="M${x},50 L${x},330" stroke="#e2e2e2" stroke-width="1"/>`).join('')}
        <path d="M192,40 C188,25 196,10 205,14 C214,18 212,30 204,32" stroke="#4a260f" stroke-width="7" fill="none"/>
        <path d="M186,52 l-14,-4 M186,66 l-14,-4 M214,52 l14,-4 M214,66 l14,-4" stroke="#1a0a04" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="175" cy="200" rx="10" ry="40" fill="${F(u, 'shine')}"/>
      </g>`;
    },
    gramophone(u) {
      return `<rect x="90" y="270" width="200" height="80" rx="6" fill="${F(u, 'dwood')}"/>
        <rect x="100" y="280" width="180" height="60" rx="4" fill="none" stroke="${F(u, 'brass')}" stroke-width="3"/>
        <ellipse cx="190" cy="268" rx="88" ry="12" fill="#111"/>
        <ellipse cx="190" cy="266" rx="26" ry="4" fill="#9b1d1d"/>
        <path d="M290,300 l30,0 l0,-8" stroke="${F(u, 'brass')}" stroke-width="7" fill="none"/>
        <path d="M150,262 L170,215 L215,190" stroke="${F(u, 'brass')}" stroke-width="10" fill="none" stroke-linecap="round"/>
        <path d="M215,190 C240,175 250,140 260,100 C270,60 330,40 360,60 C360,120 330,170 280,190 C255,200 235,200 215,190Z" fill="${F(u, 'brass')}"/>
        <path d="M260,100 C290,90 330,70 360,60 M262,130 C300,120 340,95 356,85 M255,160 C290,155 320,140 345,120" stroke="rgba(0,0,0,.2)" stroke-width="3" fill="none"/>
        <ellipse cx="320" cy="110" rx="26" ry="50" transform="rotate(35 320 110)" fill="#3a2a10" opacity=".55"/>`;
    },
    chair(u) {
      return `<path d="M130,70 C130,40 270,40 270,70 L262,200 L138,200Z" fill="${F(u, 'gold')}"/>
        <path d="M146,78 C150,58 250,58 254,78 L248,190 L152,190Z" fill="#7a2d3e"/>
        ${[...Array(5)].map((_, i) => `<path d="M${165 + i * 18},${90 + (i % 2) * 20} l5,10 l-5,10 l-5,-10z" fill="#d8a64e" opacity=".6"/>`).join('')}
        <path d="M110,215 C110,195 290,195 290,215 L290,240 C290,252 110,252 110,240Z" fill="#7a2d3e" stroke="${F(u, 'gold')}" stroke-width="6"/>
        <path d="M108,160 C80,170 92,215 115,215 M292,160 C320,170 308,215 285,215" stroke="${F(u, 'wood')}" stroke-width="12" fill="none" stroke-linecap="round"/>
        <path d="M125,246 C118,280 140,300 120,350 M275,246 C282,280 260,300 280,350" stroke="${F(u, 'wood')}" stroke-width="14" fill="none" stroke-linecap="round"/>
        <path d="M160,250 C158,290 170,320 165,345 M240,250 C242,290 230,320 235,345" stroke="#5a3015" stroke-width="10" fill="none" stroke-linecap="round"/>
        <circle cx="200" cy="52" r="12" fill="${F(u, 'gold')}"/>`;
    },
    cabinet(u) {
      return `<rect x="85" y="60" width="230" height="250" rx="6" fill="#151010"/>
        <path d="M75,60 L325,60 L310,40 L90,40Z" fill="${F(u, 'gold')}"/>
        <rect x="100" y="78" width="95" height="210" fill="#2a1a12" stroke="${F(u, 'gold')}" stroke-width="4"/>
        <rect x="205" y="78" width="95" height="210" fill="#2a1a12" stroke="${F(u, 'gold')}" stroke-width="4"/>
        ${[147, 252].map(x => `<g transform="translate(${x},183)"><path d="M0,-70 C25,-40 25,40 0,70 C-25,40 -25,-40 0,-70Z" fill="#7a3a12" stroke="${F(u, 'brass')}" stroke-width="3"/><path d="M0,-40 C12,-20 12,20 0,40 C-12,20 -12,-20 0,-40Z" fill="${F(u, 'brass')}"/><circle r="6" fill="#7a3a12"/></g>`).join('')}
        <circle cx="190" cy="183" r="5" fill="${F(u, 'gold')}"/><circle cx="210" cy="183" r="5" fill="${F(u, 'gold')}"/>
        <rect x="80" y="310" width="240" height="14" fill="${F(u, 'gold')}"/>
        ${[100, 300].map(x => `<path d="M${x - 10},324 C${x - 14},340 ${x + 14},340 ${x + 10},324Z M${x - 6},338 l-4,18 l20,0 l-4,-18" fill="${F(u, 'gold')}"/>`).join('')}
        <path d="M180,40 C190,18 210,18 220,40" fill="${F(u, 'gold')}"/>`;
    },
    map(u) {
      return `<path d="M60,90 L340,70 L350,320 L70,340Z" fill="${F(u, 'vellum')}"/>
        <path d="M60,90 C40,95 40,330 70,340" fill="#c9ab6c"/>
        <path d="M110,140 C150,120 180,160 220,140 C250,125 270,150 300,140 L310,180 C280,200 250,180 220,200 C190,215 160,190 120,210Z" fill="#b7a46a" stroke="#6b4e1e" stroke-width="2"/>
        <path d="M100,260 C140,240 190,280 240,255 C270,240 300,270 320,260 L325,300 L105,310Z" fill="#b7a46a" stroke="#6b4e1e" stroke-width="2"/>
        <g transform="translate(205,235)" stroke="#8a1d1d" stroke-width="1" opacity=".55">${[...Array(16)].map((_, i) => `<path d="M0,0 L${Math.cos(i * Math.PI / 8) * 180},${Math.sin(i * Math.PI / 8) * 180}"/>`).join('')}</g>
        <g transform="translate(205,235)"><circle r="30" fill="#f4e6c4" stroke="#6b4e1e" stroke-width="2"/>
          ${[0, 90, 180, 270].map(a => `<path d="M0,-34 L7,0 L0,34 L-7,0Z" fill="${a % 180 ? '#1d3f7a' : '#8a1d1d'}" transform="rotate(${a / 2})"/>`).join('')}<circle r="4" fill="${F(u, 'gold')}"/></g>
        <path d="M150,100 q10,-8 20,0 q10,8 20,0" stroke="#3a5a8a" stroke-width="2" fill="none"/>
        <g transform="translate(290,105)"><path d="M0,0 l-12,18 l24,0z" fill="#6b4e1e"/><path d="M0,0 l0,-14 l12,6z" fill="#8a1d1d"/><path d="M-16,18 q16,10 32,0" fill="#6b4e1e"/></g>`;
    },
    globe(u) {
      return `<path d="M200,350 L200,320" stroke="${F(u, 'brass')}" stroke-width="12"/>
        <path d="M130,360 C150,330 250,330 270,360Z" fill="${F(u, 'dwood')}"/>
        <circle cx="200" cy="185" r="120" fill="#d9c58f"/>
        <path d="M120,130 C150,110 170,150 160,180 C150,210 175,230 160,260 C130,250 110,200 120,130Z" fill="#8a6d3a"/>
        <path d="M210,90 C250,90 280,120 270,150 C262,175 230,160 220,190 C210,220 250,240 240,280 C215,290 195,250 205,220 C212,195 185,180 195,150 C200,130 195,105 210,90Z" fill="#8a6d3a"/>
        ${[...Array(5)].map((_, i) => `<ellipse cx="200" cy="185" rx="${120 - i * 28}" ry="120" fill="none" stroke="rgba(80,50,10,.35)" stroke-width="1.5"/>`).join('')}
        ${[-80, -40, 0, 40, 80].map(y => `<path d="M${200 - Math.sqrt(14400 - y * y)},${185 + y} L${200 + Math.sqrt(14400 - y * y)},${185 + y}" stroke="rgba(80,50,10,.35)" stroke-width="1.5"/>`).join('')}
        <circle cx="200" cy="185" r="120" fill="${F(u, 'shine')}"/>
        <path d="M60,185 A140,140 0 0,1 340,185" stroke="${F(u, 'brass')}" stroke-width="12" fill="none" transform="rotate(-20 200 185)"/>
        <path d="M200,45 A140,140 0 0,1 200,325" stroke="${F(u, 'brass')}" stroke-width="10" fill="none"/>`;
    },
    bust(u) {
      return `<rect x="140" y="320" width="120" height="30" fill="${F(u, 'marble')}"/>
        <path d="M155,320 L245,320 L230,295 L170,295Z" fill="${F(u, 'marble')}"/>
        <path d="M85,295 C90,235 140,215 200,215 C260,215 310,235 315,295Z" fill="${F(u, 'marble')}"/>
        <path d="M120,260 C150,250 170,275 200,262 M220,255 C250,270 275,250 290,272" stroke="rgba(0,0,0,.12)" stroke-width="5" fill="none"/>
        <rect x="178" y="175" width="44" height="50" fill="${F(u, 'marble')}"/>
        <ellipse cx="200" cy="135" rx="54" ry="66" fill="${F(u, 'marble')}"/>
        <path d="M148,150 C150,215 250,215 252,150 C245,190 155,190 148,150Z" fill="#d8d2c6"/>
        ${[...Array(9)].map((_, i) => `<circle cx="${158 + i * 10.5}" cy="${190 + Math.sin(i / 8 * Math.PI) * 18}" r="9" fill="#e2ddd2"/>`).join('')}
        ${[...Array(9)].map((_, i) => `<circle cx="${152 + i * 12}" cy="${82 - Math.sin(i / 8 * Math.PI) * 14}" r="12" fill="#e9e5dc"/>`).join('')}
        <path d="M178,128 q8,-5 16,0 M206,128 q8,-5 16,0" stroke="rgba(0,0,0,.25)" stroke-width="3" fill="none"/>
        <path d="M200,135 l-6,25 l10,0" stroke="rgba(0,0,0,.18)" stroke-width="3" fill="none"/>
        <ellipse cx="180" cy="120" rx="20" ry="45" fill="${F(u, 'shine')}"/>`;
    },
    book(u, v) {
      const lth = v === 'green' ? 'leatherG' : 'leather';
      return `<path d="M95,85 L300,65 L315,300 L110,325Z" fill="#f2e6c9"/>
        <path d="M90,80 L295,60 L310,295 L105,320Z" fill="${F(u, lth)}"/>
        <path d="M90,80 L105,320 L92,326 L78,86Z" fill="#3a0e06"/>
        <path d="M115,100 L275,84 L288,280 L128,298Z" fill="none" stroke="${F(u, 'gold')}" stroke-width="6"/>
        <path d="M130,112 L262,98 L274,268 L142,284Z" fill="none" stroke="${F(u, 'gold')}" stroke-width="2"/>
        <g transform="translate(202,190) rotate(-4)">
          <path d="M0,-50 L30,0 L0,50 L-30,0Z" fill="${F(u, 'gold')}"/>
          <circle r="14" fill="${v === 'green' ? '#8a1d1d' : '#1d3f7a'}" stroke="${F(u, 'gold')}" stroke-width="3"/>
          ${[[0, -70], [0, 70], [-50, 0], [50, 0]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="${F(u, 'gold')}"/>`).join('')}
        </g>
        <path d="M300,140 l22,-3 l3,30 l-22,3z M305,220 l22,-3 l3,30 l-22,3z" fill="${F(u, 'brass')}"/>`;
    },
    clock(u) {
      return `<path d="M100,330 L300,330 L290,300 L110,300Z" fill="${F(u, 'gold')}"/>
        <rect x="120" y="140" width="160" height="162" rx="10" fill="${F(u, 'gold')}"/>
        <circle cx="200" cy="200" r="56" fill="${F(u, 'gold')}"/>
        <circle cx="200" cy="200" r="46" fill="${F(u, 'dial')}"/>
        ${[...Array(12)].map((_, i) => { const a = i * 30 * Math.PI / 180; return `<circle cx="${200 + Math.sin(a) * 38}" cy="${200 - Math.cos(a) * 38}" r="2.5" fill="#222"/>`; }).join('')}
        <path d="M200,200 L200,172 M200,200 L222,212" stroke="#1d1d24" stroke-width="4" stroke-linecap="round"/>
        <path d="M150,140 C140,110 160,70 185,62 C195,40 210,40 215,62 C240,70 260,110 250,140Z" fill="${F(u, 'gold')}"/>
        <circle cx="200" cy="52" r="10" fill="${F(u, 'gold')}"/>
        <path d="M130,280 C150,265 250,265 270,280" stroke="#8a6216" stroke-width="5" fill="none"/>
        ${[130, 270].map(x => `<rect x="${x - 8}" y="150" width="16" height="140" rx="6" fill="#b8892c" stroke="#7a5512"/>`).join('')}
        <rect x="120" y="140" width="160" height="162" rx="10" fill="${F(u, 'shine')}" opacity=".5"/>`;
    },
    cuckoo(u) {
      return `<path d="M200,40 L345,150 L320,160 L200,72 L80,160 L55,150Z" fill="${F(u, 'dwood')}"/>
        ${[...Array(7)].map((_, i) => `<path d="M${70 + i * 22},${152 - i * 13 + (i > 3 ? (i - 3) * 26 : 0)} l12,14 l12,-14" fill="none"/>`).join('')}
        <rect x="95" y="140" width="210" height="190" fill="${F(u, 'wood')}"/>
        ${[...Array(10)].map((_, i) => `<path d="M${100 + i * 21},140 l10,-16 l10,16" fill="#4a2913"/>`).join('')}
        <circle cx="200" cy="230" r="58" fill="#3a1f0c"/><circle cx="200" cy="230" r="50" fill="${F(u, 'ivory')}"/>
        ${[...Array(12)].map((_, i) => { const a = i * 30 * Math.PI / 180; return `<rect x="${198 + Math.sin(a) * 40}" y="${226 - Math.cos(a) * 40}" width="4" height="8" fill="#222" transform="rotate(${i * 30} ${200 + Math.sin(a) * 40} ${230 - Math.cos(a) * 40})"/>`; }).join('')}
        <path d="M200,230 L200,196 M200,230 L226,240" stroke="#1d1d24" stroke-width="5" stroke-linecap="round"/>
        <rect x="180" y="95" width="40" height="38" fill="#2a1508"/>
        <path d="M188,120 C190,105 205,100 214,110 L226,106 L214,116 C210,124 196,126 188,120Z" fill="#c9a24a"/>
        ${[[110, 160], [290, 160], [120, 315], [280, 315]].map(([x, y]) => `<path d="M${x},${y} c-14,-20 14,-20 0,0 c20,-14 20,14 0,0 c14,20 -14,20 0,0 c-20,14 -20,-14 0,0" fill="#2f6b2a" stroke="#1d4019" stroke-width="2"/>`).join('')}
        <path d="M150,330 L150,370 M250,330 L250,360" stroke="#555" stroke-width="2" stroke-dasharray="3 3"/>
        <path d="M140,370 l10,-20 l10,20 l-4,28 l-12,0z M240,360 l10,-20 l10,20 l-4,28 l-12,0z" fill="${F(u, 'bronze')}"/>`;
    },
    amphora(u) {
      return `<path d="M172,52 L228,52 L222,95 C290,115 305,205 280,270 C262,315 225,335 212,345 L188,345 C175,335 138,315 120,270 C95,205 110,115 178,95Z" fill="${F(u, 'terra')}"/>
        <path d="M178,95 C140,85 120,70 130,55 L150,60 C142,70 155,80 178,80 M222,95 C260,85 280,70 270,55 L250,60 C258,70 245,80 222,80" stroke="#2a130a" stroke-width="9" fill="none"/>
        <rect x="165" y="44" width="70" height="12" rx="3" fill="#1d0f08"/>
        <path d="M128,150 C170,160 230,160 272,150 L282,250 C230,262 170,262 118,250Z" fill="#1d0f08"/>
        <g fill="${F(u, 'terra')}">
          <path d="M150,245 l8,-40 l-10,-18 l12,-8 l8,16 l14,-4 l-4,-18 l10,0 l2,26 l-14,8 l-6,38z"/>
          <path d="M215,245 l6,-38 l-12,-14 l10,-10 l10,14 l14,-2 l-2,-20 l10,0 l2,26 l-16,8 l-4,36z"/>
        </g>
        <path d="M120,270 C170,282 230,282 280,270" stroke="#1d0f08" stroke-width="5" fill="none"/>
        ${[...Array(10)].map((_, i) => `<path d="M${135 + i * 13},282 l6,18 l6,-18" fill="#1d0f08"/>`).join('')}
        <path d="M180,345 L220,345 L226,360 L174,360Z" fill="#1d0f08"/>`;
    },
    helmet(u) {
      return `<path d="M120,190 C80,150 70,90 95,50 C100,90 120,120 150,140Z" fill="${F(u, 'ivory')}" stroke="#8a7a5a" stroke-width="3"/>
        <path d="M280,190 C320,150 330,90 305,50 C300,90 280,120 250,140Z" fill="${F(u, 'ivory')}" stroke="#8a7a5a" stroke-width="3"/>
        <path d="M110,250 C105,150 150,110 200,110 C250,110 295,150 290,250Z" fill="${F(u, 'iron')}"/>
        <path d="M110,250 L290,250 L290,272 L110,272Z" fill="${F(u, 'bronze')}"/>
        <path d="M200,110 L200,250" stroke="${F(u, 'bronze')}" stroke-width="16"/>
        ${[...Array(9)].map((_, i) => `<circle cx="${125 + i * 19}" cy="261" r="3.5" fill="#3a2410"/>`).join('')}
        <path d="M150,272 C150,300 175,320 190,320 L190,272 M250,272 C250,300 225,320 210,320 L210,272" fill="${F(u, 'iron')}"/>
        <path d="M190,272 L210,272 L206,340 L194,340Z" fill="${F(u, 'iron')}"/>
        <ellipse cx="160" cy="180" rx="18" ry="45" fill="${F(u, 'shine')}"/>`;
    },
    egg(u) {
      return `<path d="M175,330 L225,330 L240,360 L160,360Z" fill="${F(u, 'gold')}"/>
        <path d="M200,320 L200,330" stroke="${F(u, 'gold')}" stroke-width="16"/>
        <ellipse cx="200" cy="190" rx="100" ry="135" fill="${F(u, 'enamel')}"/>
        ${[...Array(10)].map((_, i) => `<ellipse cx="200" cy="190" rx="${100 - i * 9}" ry="135" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="2"/>`).join('')}
        <path d="M104,150 C150,165 250,165 296,150 M100,230 C150,245 250,245 300,230" stroke="${F(u, 'gold')}" stroke-width="8" fill="none"/>
        <path d="M200,55 L200,325" stroke="${F(u, 'gold')}" stroke-width="6"/>
        ${[...Array(7)].map((_, i) => `<circle cx="${130 + i * 23}" cy="${158 + Math.sin(i / 6 * Math.PI) * 9}" r="5" fill="#fff"/><circle cx="${130 + i * 23}" cy="${238 + Math.sin(i / 6 * Math.PI) * 9}" r="5" fill="#fff"/>`).join('')}
        <g transform="translate(200,195)"><circle r="22" fill="${F(u, 'gold')}"/><circle r="13" fill="${F(u, 'ruby')}"/></g>
        <circle cx="200" cy="52" r="12" fill="${F(u, 'gold')}"/><path d="M190,46 L200,30 L210,46" fill="${F(u, 'gold')}"/>
        <ellipse cx="160" cy="130" rx="22" ry="55" fill="${F(u, 'shine')}"/>`;
    },
    bauble(u) {
      const b = (x, y, r, g) => `<g transform="translate(${x},${y})"><path d="M0,${-r - 18} q-12,-14 0,-22 q12,8 0,22" stroke="#999" stroke-width="2" fill="none"/><rect x="-9" y="${-r - 14}" width="18" height="14" rx="2" fill="${F(u, 'silver')}"/><circle r="${r}" fill="${F(u, g)}"/><path d="M${-r * 0.8},0 Q0,${r * 0.35} ${r * 0.8},0" stroke="rgba(255,255,255,.6)" stroke-width="3" fill="none"/><ellipse cx="${-r * 0.35}" cy="${-r * 0.35}" rx="${r * 0.22}" ry="${r * 0.32}" fill="#fff" opacity=".7"/></g>`;
      return `<path d="M60,250 L340,250 L320,350 L80,350Z" fill="#6b3a1a"/><path d="M60,250 L340,250 L330,268 L70,268Z" fill="#8a4e24"/>
        <path d="M70,268 L330,268" stroke="${F(u, 'gold')}" stroke-width="3"/>
        ${b(130, 175, 52, 'glassR')}${b(232, 150, 58, 'glassG')}${b(305, 210, 36, 'glassB')}
        <g transform="translate(95,236)"><path d="M0,-34 C22,-34 26,-6 0,14 C-26,-6 -22,-34 0,-34Z" fill="${F(u, 'glassS')}"/><path d="M0,-36 l0,-10" stroke="#999" stroke-width="2"/></g>
        <g transform="translate(185,240)"><path d="M-30,0 C-30,-26 20,-30 32,-8 L46,-14 L38,4 C30,18 -20,20 -30,0Z" fill="${F(u, 'glassB')}"/><circle cx="22" cy="-10" r="3" fill="#111"/></g>
        <path d="M70,268 L80,350 M330,268 L320,350" stroke="rgba(0,0,0,.25)" stroke-width="3"/>`;
    },
    astrolabe(u) {
      return `<g transform="translate(200,205)">
        <path d="M-18,-150 C-18,-178 18,-178 18,-150" stroke="${F(u, 'brass')}" stroke-width="10" fill="none"/><rect x="-24" y="-150" width="48" height="28" rx="6" fill="${F(u, 'brass')}"/>
        <circle r="130" fill="${F(u, 'brass')}"/><circle r="112" fill="#6b4a14"/><circle r="108" fill="${F(u, 'brass')}"/>
        ${[...Array(72)].map((_, i) => { const a = i * 5 * Math.PI / 180, r1 = i % 6 ? 100 : 92; return `<path d="M${Math.cos(a) * r1},${Math.sin(a) * r1} L${Math.cos(a) * 108},${Math.sin(a) * 108}" stroke="#5a3d10" stroke-width="${i % 6 ? 1 : 2}"/>`; }).join('')}
        <circle r="78" fill="none" stroke="#5a3d10" stroke-width="2"/><ellipse cy="18" rx="78" ry="44" fill="none" stroke="#5a3d10" stroke-width="2"/><ellipse cy="36" rx="56" ry="24" fill="none" stroke="#5a3d10" stroke-width="1.5"/>
        <path d="M-80,0 L80,0 M0,-80 L0,80" stroke="#5a3d10" stroke-width="1.5"/>
        <g opacity=".9">${[[-40, -40], [30, -55], [50, 10], [-55, 20], [10, 45], [-20, -10]].map(([x, y]) => `<path d="M0,0 Q${x / 2},${y / 2 - 15} ${x},${y}" stroke="${F(u, 'gold')}" stroke-width="5" fill="none"/><circle cx="${x}" cy="${y}" r="4" fill="${F(u, 'gold')}"/>`).join('')}</g>
        <path d="M-120,-20 L120,20" stroke="${F(u, 'gold')}" stroke-width="10" stroke-linecap="round"/><circle r="10" fill="${F(u, 'gold')}"/>
        <circle r="130" fill="${F(u, 'shine')}"/></g>`;
    },
    telescope(u) {
      return `<path d="M200,230 L140,350 M200,230 L260,350 M200,230 L200,355" stroke="${F(u, 'dwood')}" stroke-width="12" stroke-linecap="round"/>
        <g transform="rotate(-22 200 200)">
          <rect x="40" y="178" width="120" height="44" rx="6" fill="${F(u, 'leather')}"/><rect x="150" y="172" width="120" height="56" rx="6" fill="${F(u, 'brass')}"/>
          <rect x="262" y="166" width="96" height="68" rx="6" fill="${F(u, 'brass')}"/><ellipse cx="358" cy="200" rx="8" ry="34" fill="#1d2a3a"/>
          ${[150, 262, 352].map(x => `<rect x="${x}" y="${x === 150 ? 168 : 162}" width="10" height="${x === 150 ? 64 : 76}" rx="3" fill="${F(u, 'gold')}"/>`).join('')}
          <rect x="22" y="186" width="24" height="28" rx="4" fill="${F(u, 'brass')}"/>
          <rect x="40" y="180" width="300" height="10" fill="#fff" opacity=".18"/></g>
        <circle cx="200" cy="232" r="12" fill="${F(u, 'brass')}"/>`;
    },
    icon(u) {
      return `<rect x="70" y="40" width="260" height="320" rx="6" fill="${F(u, 'dwood')}"/><rect x="84" y="54" width="232" height="292" fill="${F(u, 'gold')}"/>
        <path d="M100,120 C100,76 300,76 300,120 L300,330 L100,330Z" fill="#7a1d1d"/>
        <circle cx="200" cy="140" r="52" fill="${F(u, 'gold')}"/><circle cx="200" cy="140" r="44" fill="none" stroke="#8a6214" stroke-width="2" stroke-dasharray="3 4"/>
        <ellipse cx="200" cy="146" rx="26" ry="32" fill="#c8956a"/><path d="M174,136 C176,100 224,100 226,136 C226,118 214,108 200,108 C186,108 174,118 174,136Z" fill="#3a2414"/>
        <path d="M188,144 q6,-3 10,0 M202,144 q6,-3 10,0" stroke="#3a2414" stroke-width="2" fill="none"/><path d="M194,166 q6,3 12,0" stroke="#7a3a2a" stroke-width="2" fill="none"/>
        <path d="M130,330 C130,230 160,190 200,186 C240,190 270,230 270,330Z" fill="#1d3f7a"/><path d="M160,330 C162,250 180,214 200,212 C220,214 238,250 240,330Z" fill="#7a1d1d"/>
        <path d="M200,212 L200,330" stroke="${F(u, 'gold')}" stroke-width="3"/>
        ${[[110, 70], [290, 70], [110, 336], [290, 336]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${F(u, 'ruby')}"/>`).join('')}
        <rect x="84" y="54" width="232" height="292" fill="url(#${u}shine)" opacity=".25"/>`;
    },
    tankard(u) {
      return `<path d="M120,330 L280,330 L272,352 L128,352Z" fill="${F(u, 'silver')}"/>
        <path d="M128,110 L272,110 L280,330 L120,330Z" fill="${F(u, 'silver')}"/>
        <path d="M272,140 C350,140 350,290 276,296" stroke="${F(u, 'silver')}" stroke-width="22" fill="none"/>
        <path d="M118,96 C150,70 250,70 282,96 L282,112 L118,112Z" fill="${F(u, 'gold')}"/><path d="M262,74 C280,50 300,60 296,84" stroke="${F(u, 'gold')}" stroke-width="10" fill="none"/>
        <circle cx="200" cy="76" r="12" fill="${F(u, 'gold')}"/>
        ${[160, 230, 300].map(y => `<path d="M${124 + (y - 110) * 0.02},${y} L${276 + (y - 110) * 0.02},${y}" stroke="${F(u, 'gold')}" stroke-width="7"/>`).join('')}
        <g transform="translate(200,215)"><path d="M0,-40 C30,-40 34,-10 22,10 C12,28 -12,28 -22,10 C-34,-10 -30,-40 0,-40Z" fill="none" stroke="#7d858f" stroke-width="3"/>${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="-22" rx="6" ry="14" fill="#9aa1aa" transform="rotate(${a})"/>`).join('')}</g>
        <path d="M150,120 L144,320" stroke="#fff" stroke-width="10" opacity=".35"/>`;
    },
    tanagra(u) {
      return `<rect x="150" y="330" width="100" height="26" fill="${F(u, 'dwood')}"/>
        <path d="M170,330 C160,280 150,230 165,190 C175,160 225,160 235,190 C250,230 240,280 230,330Z" fill="${F(u, 'terra')}"/>
        <path d="M165,190 C140,210 135,250 150,290 C165,250 175,220 185,200Z" fill="#c4744a"/>
        <path d="M235,190 C255,215 262,250 252,285 C240,250 228,222 218,202Z" fill="#b8683e"/>
        <path d="M178,220 C190,260 186,300 180,330 M214,224 C206,262 212,300 218,330 M196,215 C200,260 198,300 200,330" stroke="#8e3c17" stroke-width="2.5" fill="none" opacity=".7"/>
        <rect x="190" y="150" width="20" height="22" fill="${F(u, 'terra')}"/>
        <ellipse cx="200" cy="128" rx="24" ry="28" fill="${F(u, 'terra')}"/><path d="M176,124 C178,96 222,96 224,124 C230,110 218,92 200,92 C182,92 170,110 176,124Z" fill="#9a4a24"/>
        <path d="M170,108 C190,80 240,86 246,104 L234,106 C224,94 196,92 180,112Z" fill="#c4744a"/>
        ${[[180, 240], [222, 270], [190, 300]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#6aa0c8" opacity=".35"/>`).join('')}
        <ellipse cx="185" cy="230" rx="10" ry="40" fill="${F(u, 'shine')}" opacity=".5"/>`;
    },
    buddha(u) {
      return `<path d="M90,330 L310,330 L300,356 L100,356Z" fill="${F(u, 'gold')}"/>${[...Array(9)].map((_, i) => `<ellipse cx="${108 + i * 23}" cy="324" rx="14" ry="10" fill="${F(u, 'gold')}"/>`).join('')}
        <path d="M110,320 C100,280 130,250 170,246 L230,246 C270,250 300,280 290,320Z" fill="${F(u, 'gold')}"/>
        <path d="M150,250 C140,200 150,160 200,156 C250,160 260,200 250,250Z" fill="${F(u, 'gold')}"/>
        <path d="M150,250 C160,230 180,222 200,240 C220,222 240,230 250,250" stroke="#8a6214" stroke-width="3" fill="none"/>
        <ellipse cx="200" cy="292" rx="40" ry="12" fill="#b8892c"/>
        <ellipse cx="200" cy="118" rx="34" ry="40" fill="${F(u, 'gold')}"/><path d="M168,104 C170,70 230,70 232,104 C230,84 216,76 200,76 C184,76 170,84 168,104Z" fill="#7a5512"/>
        <circle cx="200" cy="70" r="12" fill="#7a5512"/><ellipse cx="166" cy="124" rx="6" ry="18" fill="${F(u, 'gold')}"/><ellipse cx="234" cy="124" rx="6" ry="18" fill="${F(u, 'gold')}"/>
        <path d="M186,118 q6,3 10,0 M204,118 q6,3 10,0" stroke="#6b4a10" stroke-width="2" fill="none"/><path d="M194,140 q6,3 12,0" stroke="#6b4a10" stroke-width="2" fill="none"/>
        <circle cx="200" cy="104" r="2.5" fill="${F(u, 'ruby')}"/>
        <ellipse cx="200" cy="200" rx="110" ry="150" fill="none" stroke="${F(u, 'gold')}" stroke-width="6" opacity=".5"/>
        <ellipse cx="180" cy="190" rx="14" ry="50" fill="${F(u, 'shine')}"/>`;
    },
    covered(u) {
      return `<defs><linearGradient id="${u}vel" x1="0" x2="1"><stop offset="0" stop-color="#2a0a2e"/><stop offset=".2" stop-color="#5a1a5e"/><stop offset=".45" stop-color="#3a0f40"/><stop offset=".7" stop-color="#6a2470"/><stop offset="1" stop-color="#240826"/></linearGradient></defs>
        <path d="M150,340 L120,370 M250,340 L280,370 M200,320 L200,372" stroke="${F(u, 'dwood')}" stroke-width="10" stroke-linecap="round"/>
        <path d="M70,60 C120,30 280,30 330,60 L345,330 C320,350 300,322 270,346 C245,322 220,352 200,334 C176,354 150,322 128,346 C100,322 82,350 55,330 Z" fill="url(#${u}vel)"/>
        ${[110, 150, 200, 250, 292].map((x, i) => `<path d="M${x},${50 + (i % 2) * 6} C${x + (i - 2) * 6},150 ${x - (i - 2) * 8},250 ${x + (i - 2) * 4},336" stroke="#000" stroke-opacity=".28" stroke-width="7" fill="none"/>`).join('')}
        ${[130, 175, 225, 270].map(x => `<path d="M${x},60 C${x + 4},160 ${x - 6},250 ${x},330" stroke="#fff" stroke-opacity=".07" stroke-width="5" fill="none"/>`).join('')}
        <path d="M70,60 C120,30 280,30 330,60" stroke="${F(u, 'gold')}" stroke-width="5" fill="none"/>
        <path d="M300,62 C310,120 296,160 304,190" stroke="${F(u, 'gold')}" stroke-width="4" fill="none"/><path d="M296,190 l16,0 l-4,34 l-8,0z" fill="${F(u, 'gold')}"/>`;
    },
    unknown(u) {
      return `<rect x="110" y="90" width="180" height="220" rx="16" fill="${F(u, 'wood')}"/><text x="200" y="235" font-size="140" text-anchor="middle" font-family="Georgia,serif" fill="${F(u, 'gold')}">?</text>`;
    }
  };

  GAA.ART_TYPES = Object.keys(draw).filter(k => k !== 'unknown');
  GAA.ART_VARIANTS = { coin: ['silver', 'gold'], pocketwatch: ['gold', 'silver'], carpet: ['red', 'blue'], book: ['red', 'green'] };

  /** Return an SVG string for spec like "coin:gold". */
  GAA.art = function (spec, opt = {}) {
    const parts = String(spec || 'unknown').split(':');
    const type = parts[0];
    const fn = draw[type] || draw.unknown;
    const u = 'a' + (++counter) + '_';
    const body = fn(u, parts[1], parts[2], parts[3], parts[4]);
    const shadow = opt.noShadow ? '' : `<ellipse cx="200" cy="368" rx="130" ry="14" fill="#000" opacity=".5" filter="url(#${u}blur)"/>`;
    return `<svg class="art-svg" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs(u)}${shadow}${opt.real ? `<g filter="url(#${u}real)">${body}</g>` : body}</svg>`;
  };
  GAA.artDraw = draw;
})();
