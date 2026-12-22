/* =========================================================
   art-football.js – Illustrations for the Football Legends
   collection. Generic designs only: no club crests, sponsor
   logos or brand marks. Spec examples:
     jersey:barca:MESSI:10:frame   ball:telstar   boots:vintage
   ========================================================= */
(function () {
  'use strict';
  const draw = GAA.artDraw;
  const F = (u, id) => `url(#${u}${id})`;

  const KITS = {
    barca: { base: '#a50044', stripe: '#0b4ea2', stripes: 'v5', trim: '#0d1b3e', num: '#f2c94c', name: '#f2c94c' },
    united: { base: '#d0202a', trim: '#f4f4f4', num: '#ffffff', name: '#ffffff' },
    brazil: { base: '#ffd700', trim: '#159b48', num: '#159b48', name: '#159b48' },
    argentina: { base: '#ffffff', stripe: '#74b4e6', stripes: 'v7', trim: '#0d1b3e', num: '#111111', name: '#111111' },
    netherlands: { base: '#f47b20', trim: '#ffffff', num: '#111111', name: '#111111' },
    bayern: { base: '#c8102e', trim: '#ffffff', num: '#ffffff', name: '#ffffff' },
    madrid: { base: '#f7f5ef', trim: '#c9a227', num: '#3b2a6b', name: '#3b2a6b' },
    germany: { base: '#f5f5f2', trim: '#111111', num: '#111111', name: '#111111' },
    milan: { base: '#111111', stripe: '#c8102e', stripes: 'v7', trim: '#111111', num: '#ffffff', name: '#ffffff' },
    arsenal: { base: '#d50a1e', sleeves: '#ffffff', trim: '#ffffff', num: '#ffffff', name: '#ffffff' },
    spain: { base: '#c60b1e', trim: '#ffc400', num: '#ffc400', name: '#ffc400' }
  };

  function shirtPath() {
    return 'M140,62 C160,72 240,72 260,62 L322,92 L352,170 L312,188 L292,150 L294,338 C250,348 150,348 106,338 L108,150 L88,188 L48,170 L78,92 Z';
  }

  draw.jersey = function (u, kit = 'united', name = '', num = '10', mode = '') {
    const k = KITS[kit] || KITS.united;
    let stripes = '';
    if (k.stripes) {
      const n = k.stripes === 'v7' ? 7 : 5, w = 260 / n;
      for (let i = 1; i < n; i += 2) stripes += `<rect x="${70 + i * w}" y="50" width="${w}" height="300" fill="${k.stripe}"/>`;
    }
    const nm = String(name).toUpperCase();
    const fs = nm.length > 9 ? 24 : nm.length > 6 ? 27 : 31;
    const tl = Math.min(178, nm.length * fs * 0.78);
    const shirt = `
      <defs>
        <clipPath id="${u}sc"><path d="${shirtPath()}"/></clipPath>
        <linearGradient id="${u}fold" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".18" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset=".82" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
        <linearGradient id="${u}vfold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
        <pattern id="${u}knit" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="none"/><circle cx="1" cy="1" r=".7" fill="#000" opacity=".08"/><circle cx="3" cy="3" r=".7" fill="#fff" opacity=".06"/></pattern>
      </defs>
      <g clip-path="url(#${u}sc)">
        <rect x="40" y="50" width="320" height="300" fill="${k.base}"/>${stripes}
        ${k.sleeves ? `<path d="M40,50 L108,50 L108,200 L40,200Z M292,50 L360,50 L360,200 L292,200Z" fill="${k.sleeves}"/>` : ''}
        <rect x="40" y="50" width="320" height="300" fill="url(#${u}knit)"/>
        <path d="M150,120 C170,200 160,260 175,340" stroke="#000" stroke-opacity=".08" stroke-width="10" fill="none"/>
        <path d="M250,110 C232,190 246,260 228,340" stroke="#000" stroke-opacity=".08" stroke-width="12" fill="none"/>
        <path d="M120,300 C170,312 230,312 285,298" stroke="#fff" stroke-opacity=".08" stroke-width="6" fill="none"/>
        <rect x="40" y="50" width="320" height="300" fill="url(#${u}fold)"/>
        <rect x="40" y="50" width="320" height="300" fill="url(#${u}vfold)"/>
        <path d="M48,170 L88,188 M352,170 L312,188" stroke="${k.trim}" stroke-width="12"/>
        <path d="M106,334 C150,345 250,345 294,334" stroke="${k.trim}" stroke-width="6" fill="none" opacity=".8"/>
      </g>
      <path d="M140,62 C160,80 240,80 260,62" stroke="${k.trim}" stroke-width="9" fill="none"/>
      <path d="${shirtPath()}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2"/>
      ${nm ? `<path id="${u}na" d="M100,156 Q200,126 300,156" fill="none"/><text font-family="'Arial Black','Arial Narrow',Impact,sans-serif" font-weight="900" font-size="${fs}" fill="${k.name}" stroke="rgba(0,0,0,.25)" stroke-width=".8"><textPath href="#${u}na" startOffset="50%" text-anchor="middle" textLength="${tl.toFixed(0)}" lengthAdjust="spacingAndGlyphs">${nm}</textPath></text>` : ''}
      <text x="200" y="${nm ? 282 : 262}" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-weight="900" font-size="${String(num).length > 1 ? 118 : 130}" fill="${k.num}" stroke="rgba(0,0,0,.28)" stroke-width="2.5">${num}</text>`;
    if (mode === 'frame') {
      return `<rect x="20" y="22" width="360" height="342" rx="4" fill="${F(u, 'dwood')}"/>
        <rect x="32" y="34" width="336" height="318" fill="${F(u, 'gold')}"/>
        <rect x="38" y="40" width="324" height="306" fill="#14161c"/>
        <rect x="38" y="40" width="324" height="306" fill="url(#${u}shine)" opacity=".18"/>
        <g transform="translate(40,26) scale(.8)">${shirt}</g>
        <rect x="160" y="318" width="80" height="18" rx="2" fill="${F(u, 'brass')}"/><text x="200" y="331" text-anchor="middle" font-family="Georgia,serif" font-size="10" fill="#3a2410">No. ${num}</text>
        <path d="M38,40 L140,40 L60,346 L38,346Z" fill="#fff" opacity=".05"/>`;
    }
    return `<path d="M200,40 L200,24 C200,12 214,12 214,22" stroke="#9aa1aa" stroke-width="4" fill="none"/>
      <path d="M100,72 C150,46 250,46 300,72" stroke="${F(u, 'wood')}" stroke-width="12" fill="none" stroke-linecap="round"/>${shirt}`;
  };

  draw.ball = function (u, v = 'leather') {
    const defs = `<defs><radialGradient id="${u}bl" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#d79a5b"/><stop offset=".55" stop-color="#8a4f22"/><stop offset="1" stop-color="#3a1d0a"/></radialGradient>
      <radialGradient id="${u}bw" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e6e8ec"/><stop offset="1" stop-color="#8b9099"/></radialGradient>
      <clipPath id="${u}bc"><circle cx="200" cy="190" r="128"/></clipPath>
      <radialGradient id="${u}bs" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>`;
    const stand = `<path d="M150,330 L250,330 L268,356 L132,356Z" fill="${F(u, 'dwood')}"/><ellipse cx="200" cy="318" rx="44" ry="10" fill="${F(u, 'brass')}"/>`;
    let inner = '';
    if (v === 'leather' || v === 'wm54') {
      const seams = [];
      for (let i = -3; i <= 3; i++) seams.push(`<path d="M${200 + i * 40},60 C${200 + i * 58},140 ${200 + i * 58},240 ${200 + i * 40},320" stroke="#2a1405" stroke-width="3" fill="none" opacity=".75"/>`);
      [-1, 1].forEach(s => seams.push(`<path d="M72,${190 + s * 50} C150,${190 + s * 70} 250,${190 + s * 70} 328,${190 + s * 50}" stroke="#2a1405" stroke-width="3" fill="none" opacity=".75"/>`));
      inner = `<circle cx="200" cy="190" r="128" fill="url(#${u}bl)"/><g clip-path="url(#${u}bc)">${seams.join('')}
        ${[[150, 140, 22], [250, 250, 30], [120, 250, 14], [270, 120, 12]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="#2a1405" opacity=".22"/>`).join('')}
        <rect x="186" y="66" width="28" height="56" rx="6" fill="#6b3a17" stroke="#2a1405" stroke-width="2"/>
        ${[0, 1, 2, 3, 4].map(i => `<path d="M188,${72 + i * 10} L212,${78 + i * 10} M212,${72 + i * 10} L188,${78 + i * 10}" stroke="#e8d6b0" stroke-width="2.5"/>`).join('')}
        ${v === 'wm54' ? '<text x="200" y="262" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#e8d6b0" opacity=".65">BERN 1954</text>' : ''}</g>`;
    } else if (v === 'telstar') {
      const pent = (x, y, r, rot = 0) => `<path d="${[0, 1, 2, 3, 4].map(i => { const a = (rot + i * 72 - 90) * Math.PI / 180; return (i ? 'L' : 'M') + (x + Math.cos(a) * r).toFixed(1) + ',' + (y + Math.sin(a) * r).toFixed(1); }).join('')}Z" fill="#14161a"/>`;
      inner = `<circle cx="200" cy="190" r="128" fill="url(#${u}bw)"/><g clip-path="url(#${u}bc)">${pent(200, 190, 34)}
        ${[0, 1, 2, 3, 4].map(i => { const a = (i * 72 - 90 + 36) * Math.PI / 180; return pent(200 + Math.cos(a) * 112, 190 + Math.sin(a) * 112, 30, 36); }).join('')}
        ${[0, 1, 2, 3, 4].map(i => { const a = (i * 72 - 90) * Math.PI / 180, b = (i * 72 - 90 + 36) * Math.PI / 180; return `<path d="M${200 + Math.cos(a) * 34},${190 + Math.sin(a) * 34} L${200 + Math.cos(a) * 70},${190 + Math.sin(a) * 70} L${200 + Math.cos(b) * 82},${190 + Math.sin(b) * 82}" stroke="#9aa1aa" stroke-width="2" fill="none"/>`; }).join('')}</g>`;
    } else {
      const star = (x, y, r) => `<path d="${[...Array(10)].map((_, i) => { const a = (i * 36 - 90) * Math.PI / 180, rr = i % 2 ? r * 0.42 : r; return (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ',' + (y + Math.sin(a) * rr).toFixed(1); }).join('')}Z" fill="#0d1f4a" stroke="#c8ced8" stroke-width="2"/>`;
      inner = `<circle cx="200" cy="190" r="128" fill="url(#${u}bw)"/><g clip-path="url(#${u}bc)">${star(200, 190, 40)}${star(110, 110, 30)}${star(300, 120, 26)}${star(120, 290, 28)}${star(295, 280, 32)}${star(205, 60, 22)}</g>`;
    }
    return defs + stand + inner + `<circle cx="200" cy="190" r="128" fill="url(#${u}bs)"/><circle cx="200" cy="190" r="128" fill="url(#${u}shine)" opacity=".7"/>`;
  };

  draw.boots = function (u, v = 'vintage') {
    const col = v === 'modern' ? ['#1b1b1f', '#3a3a42'] : ['#6b3a17', '#3d1e08'];
    const boot = (dx, dy, s) => `<g transform="translate(${dx},${dy}) scale(${s})">
      <path d="M40,40 L130,30 L140,120 C200,128 260,140 280,170 C288,185 280,198 262,200 L40,200 C28,200 24,190 28,178 Z" fill="${col[0]}" stroke="${col[1]}" stroke-width="4"/>
      <path d="M40,40 L130,30 L134,60 L44,72Z" fill="${col[1]}"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${82 + i * 2},${56 + i * 14} L${132 + i * 3},${52 + i * 14}" stroke="#e8dcc0" stroke-width="3"/>`).join('')}
      <path d="M150,140 C200,146 240,156 262,176" stroke="${col[1]}" stroke-width="3" fill="none"/>
      ${v === 'modern' ? `<path d="M60,150 C120,140 200,150 250,180" stroke="#d4a537" stroke-width="5" fill="none"/><text x="70" y="120" font-family="Georgia,serif" font-size="30" fill="#d4a537">7</text>` : `<path d="M44,110 L140,104" stroke="${col[1]}" stroke-width="3"/>`}
      ${[50, 100, 150, 210, 250].map(x => `<rect x="${x}" y="200" width="16" height="${v === 'modern' ? 12 : 18}" rx="3" fill="${v === 'modern' ? '#c9ced6' : '#2a1405'}"/>`).join('')}
    </g>`;
    const pair = boot(40, 120, 0.95) + boot(70, 150, 0.95);
    if (v === 'modern') return `<rect x="30" y="80" width="340" height="270" rx="6" fill="rgba(200,220,255,.07)" stroke="rgba(220,235,255,.35)" stroke-width="3"/><rect x="24" y="340" width="352" height="22" fill="${F(u, 'dwood')}"/>${pair}<path d="M40,90 L120,90 L60,340 L40,340Z" fill="#fff" opacity=".07"/>`;
    return pair;
  };

  draw.poster = function (u) {
    return `<rect x="58" y="20" width="284" height="350" fill="${F(u, 'gold')}"/><rect x="68" y="30" width="264" height="330" fill="#efe3c4"/>
      <rect x="80" y="42" width="240" height="306" fill="#f3e8cc"/>
      <circle cx="200" cy="170" r="92" fill="#e2672a"/><circle cx="200" cy="170" r="70" fill="#f3e8cc"/><circle cx="200" cy="170" r="50" fill="#1f6b3a"/>
      <g transform="translate(200,170)">${[0, 72, 144, 216, 288].map(a => `<path d="M0,-50 L10,-30 L-10,-30Z" fill="#f3e8cc" transform="rotate(${a})"/>`).join('')}<circle r="14" fill="#f3e8cc"/></g>
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M80,${270 + i * 6} L320,${264 + i * 6}" stroke="${i % 2 ? '#1f6b3a' : '#e2672a'}" stroke-width="4"/>`).join('')}
      <text x="200" y="76" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-size="17" fill="#1d1d1d" letter-spacing="1">FUSSBALL-WM</text>
      <text x="200" y="330" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-size="40" fill="#1d1d1d">1974</text>
      <rect x="68" y="30" width="264" height="330" fill="url(#${u}shine)" opacity=".2"/>
      <path d="M90,46 l14,6 M300,340 l14,-4" stroke="#b8a070" stroke-width="2" opacity=".5"/>`;
  };

  draw.ticket = function (u) {
    return `<g transform="rotate(-6 200 200)"><rect x="70" y="40" width="210" height="290" fill="#efe6d0"/><rect x="70" y="40" width="210" height="80" fill="#1d3a6b"/>
      <text x="175" y="76" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="#fff" font-weight="bold">WORLD CUP</text><text x="175" y="102" text-anchor="middle" font-family="Georgia,serif" font-size="16" fill="#e8c35a">FINAL TIE</text>
      <text x="175" y="160" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#1d1d1d">WEMBLEY</text><text x="175" y="188" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#333">SATURDAY 30th JULY</text>
      <text x="175" y="240" text-anchor="middle" font-family="Georgia,serif" font-size="44" fill="#a32020" font-weight="bold">1966</text><text x="175" y="300" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#555">OFFICIAL PROGRAMME</text></g>
      <g transform="rotate(9 260 270)"><rect x="170" y="220" width="200" height="88" rx="4" fill="#f6eed8" stroke="#b9a37a" stroke-width="2"/><path d="M320,220 L320,308" stroke="#b9a37a" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="245" y="250" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#1d1d1d" font-weight="bold">ADMIT ONE</text><text x="245" y="272" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#333">TERRACE · ENTRANCE 21</text><text x="245" y="292" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="#333">KICK-OFF 3 P.M.</text>
      <text x="345" y="268" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#a32020" transform="rotate(-90 345 268)">No 04711</text></g>`;
  };

  draw.cards = function (u) {
    const sticker = (x, y, c, i) => `<rect x="${x}" y="${y}" width="44" height="58" rx="3" fill="#fff"/><rect x="${x + 4}" y="${y + 4}" width="36" height="40" fill="${c}"/>
      <circle cx="${x + 22}" cy="${y + 18}" r="8" fill="#e9c9a6"/><path d="M${x + 8},${y + 44} C${x + 10},${y + 30} ${x + 34},${y + 30} ${x + 36},${y + 44}Z" fill="${['#ffd700', '#fff', '#c8102e', '#74b4e6', '#f47b20'][i % 5]}"/><rect x="${x + 4}" y="${y + 47}" width="36" height="6" fill="#ccc"/>`;
    let left = '', right = '';
    const cs = ['#2c6b3a', '#1f4f8a', '#7a1d2a', '#2c6b3a', '#505a68', '#1f4f8a'];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { left += sticker(56 + c * 48, 130 + r * 64, cs[(r + c) % 6], r * 3 + c); if ((r + c) % 4 !== 3) right += sticker(212 + c * 48, 130 + r * 64, cs[(r * 2 + c) % 6], r + c * 2); else right += `<rect x="${212 + c * 48}" y="${130 + r * 64}" width="44" height="58" rx="3" fill="none" stroke="#bbb" stroke-dasharray="3 3"/><text x="${234 + c * 48}" y="${164 + r * 64}" text-anchor="middle" font-size="14" fill="#aaa" font-family="Arial">${17 + r * 9 + c}</text>`; }
    return `<path d="M40,90 L200,100 L360,90 L360,340 L200,350 L40,340Z" fill="#f4efe2"/><path d="M200,100 L200,350" stroke="#c8bfa8" stroke-width="3"/>
      <rect x="50" y="98" width="140" height="26" fill="#1f6b3a"/><text x="120" y="117" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-size="15" fill="#fff">MEXICO 70</text>
      <rect x="210" y="98" width="140" height="26" fill="#e2672a"/><text x="280" y="117" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-size="15" fill="#fff">STICKERS</text>${left}${right}
      <g transform="rotate(14 330 330)">${sticker(300, 300, '#7a1d2a', 2)}</g>`;
  };

  draw.pins = function (u) {
    const pin = (x, y, shape, c1, c2) => {
      const body = shape === 'shield' ? `<path d="M${x - 22},${y - 24} L${x + 22},${y - 24} L${x + 22},${y} C${x + 22},${y + 18} ${x},${y + 28} ${x},${y + 28} C${x},${y + 28} ${x - 22},${y + 18} ${x - 22},${y}Z" fill="${c1}" stroke="${F(u, 'gold')}" stroke-width="4"/><path d="M${x},${y - 22} L${x},${y + 24}" stroke="${c2}" stroke-width="10"/>`
        : shape === 'circle' ? `<circle cx="${x}" cy="${y}" r="24" fill="${c1}" stroke="${F(u, 'gold')}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="12" fill="${c2}"/>`
          : `<path d="M${x},${y - 28} L${x + 26},${y} L${x},${y + 28} L${x - 26},${y}Z" fill="${c1}" stroke="${F(u, 'gold')}" stroke-width="4"/><path d="M${x - 14},${y} L${x + 14},${y}" stroke="${c2}" stroke-width="8"/>`;
      return body + `<ellipse cx="${x - 8}" cy="${y - 10}" rx="6" ry="9" fill="#fff" opacity=".35"/>`;
    };
    const P = [['shield', '#c8102e', '#fff'], ['circle', '#1f4f8a', '#ffd700'], ['diamond', '#159b48', '#fff'], ['shield', '#111', '#ffd700'], ['circle', '#c8102e', '#fff'], ['diamond', '#f47b20', '#111'], ['shield', '#1f4f8a', '#c8102e'], ['circle', '#fff', '#159b48'], ['diamond', '#7a1d2a', '#74b4e6']];
    return `<rect x="40" y="60" width="320" height="280" rx="8" fill="${F(u, 'dwood')}"/><rect x="54" y="74" width="292" height="252" fill="#3a0f18"/>
      <rect x="54" y="74" width="292" height="252" fill="url(#${u}shine)" opacity=".1"/>
      ${P.map((p, i) => pin(110 + (i % 3) * 90, 125 + Math.floor(i / 3) * 80, p[0], p[1], p[2])).join('')}`;
  };

  draw.whistle = function (u) {
    return `<path d="M120,210 C60,240 40,320 120,330 C200,340 260,300 300,260" stroke="#1d2a4a" stroke-width="7" fill="none"/>
      <path d="M300,260 C320,240 330,220 316,206" stroke="#1d2a4a" stroke-width="7" fill="none"/>
      <rect x="90" y="140" width="150" height="64" rx="12" fill="${F(u, 'silver')}"/>
      <circle cx="240" cy="190" r="62" fill="${F(u, 'silver')}"/><circle cx="240" cy="190" r="50" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
      <rect x="140" y="146" width="40" height="18" rx="4" fill="#3a3f48"/>
      <rect x="66" y="150" width="34" height="44" rx="8" fill="${F(u, 'silver')}"/><rect x="62" y="160" width="10" height="24" rx="3" fill="#2a2f38"/>
      <circle cx="300" cy="190" r="12" fill="none" stroke="${F(u, 'silver')}" stroke-width="7"/>
      <ellipse cx="200" cy="158" rx="70" ry="8" fill="#fff" opacity=".45"/>`;
  };

  draw.armband = function (u) {
    return `<path d="M120,330 L280,330 L262,356 L138,356Z" fill="${F(u, 'dwood')}"/><rect x="186" y="230" width="28" height="100" fill="${F(u, 'brass')}"/>
      <ellipse cx="200" cy="190" rx="118" ry="64" fill="none" stroke="#d6a22a" stroke-width="56"/>
      <ellipse cx="200" cy="190" rx="118" ry="64" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="56" stroke-dasharray="0 230 380 1000"/>
      <path d="M82,190 C82,230 318,230 318,190" stroke="#8a6214" stroke-width="2" fill="none" stroke-dasharray="5 4"/>
      <path d="M90,166 C110,150 290,150 310,166" stroke="#fff3c8" stroke-opacity=".5" stroke-width="3" fill="none"/>
      <text x="200" y="250" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-size="58" fill="#1d1d1d">C</text>`;
  };

  draw.medal = function (u) {
    return `<rect x="70" y="30" width="260" height="330" rx="12" fill="#1a1a22"/><rect x="82" y="42" width="236" height="306" rx="8" fill="#3a0f18"/>
      <path d="M160,42 L240,42 L222,190 L178,190Z" fill="#111"/><path d="M175,42 L225,42 L212,190 L188,190Z" fill="#c8102e"/><path d="M188,42 L212,42 L205,190 L195,190Z" fill="#ffd200"/>
      <circle cx="200" cy="250" r="78" fill="${F(u, 'gold')}"/><circle cx="200" cy="250" r="62" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="3"/>
      <circle cx="200" cy="238" r="26" fill="none" stroke="rgba(80,50,10,.6)" stroke-width="4"/><path d="M200,212 l8,12 -16,0z M176,236 l14,4 -6,12z M224,236 l-14,4 6,12z" fill="rgba(80,50,10,.55)"/>
      <text x="200" y="300" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="rgba(80,50,10,.8)" letter-spacing="2">MEISTER</text>
      <circle cx="200" cy="250" r="78" fill="url(#${u}shine)"/>`;
  };

  draw.seat = function (u) {
    return `<path d="M110,120 L290,120 L280,250 L120,250Z" fill="#1f5aa8"/><path d="M110,120 L290,120 L286,140 L114,140Z" fill="#2a6cc2"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${126 + i * 2},${160 + i * 22} L${274 - i * 2},${160 + i * 22}" stroke="#163f7a" stroke-width="3"/>`).join('')}
      <path d="M100,250 L300,250 L320,282 L80,282Z" fill="#1f5aa8"/>
      <path d="M100,120 L100,350 M300,120 L300,350 M80,290 L130,350 M320,290 L270,350" stroke="#3a3f48" stroke-width="12" stroke-linecap="round"/>
      <rect x="170" y="190" width="60" height="34" rx="3" fill="${F(u, 'silver')}"/><text x="200" y="213" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="18" fill="#222">C 17</text>
      ${[[140, 170], [250, 230], [200, 140]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#163f7a" opacity=".6"/>`).join('')}`;
  };

  draw.cup = function (u) {
    return `<path d="M120,330 L280,330 L292,360 L108,360Z" fill="${F(u, 'dwood')}"/><path d="M150,300 L250,300 L262,330 L138,330Z" fill="${F(u, 'silver')}"/>
      <rect x="186" y="230" width="28" height="72" fill="${F(u, 'silver')}"/>
      <path d="M110,60 L290,60 C290,150 260,230 200,236 C140,230 110,150 110,60Z" fill="${F(u, 'silver')}"/>
      <path d="M112,86 C40,90 50,190 140,190 M288,86 C360,90 350,190 260,190" stroke="${F(u, 'silver')}" stroke-width="14" fill="none"/>
      <ellipse cx="200" cy="60" rx="90" ry="14" fill="#cfd5dd" stroke="#8d96a1" stroke-width="3"/>
      <circle cx="200" cy="140" r="34" fill="none" stroke="#7d858f" stroke-width="3"/><path d="M200,106 l10,16 -20,0z M168,134 l18,4 -8,16z M232,134 l-18,4 8,16z M180,168 l20,-8 20,8z" fill="#7d858f"/>
      <text x="200" y="322" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="#333">1905</text>
      <ellipse cx="160" cy="130" rx="16" ry="56" fill="${F(u, 'shine')}"/>`;
  };

  const PHOTO = { r9: ['#ffd700', '9', '#159b48', '2002', '#1f4f8a'], pele: ['#ffd700', '10', '#159b48', '1970', '#1f4f8a'], xavi: ['#c60b1e', '8', '#ffc400', '2008', '#0d1f4a'] };
  draw.photo = function (u, v = 'r9') {
    const P = PHOTO[v] || PHOTO.r9, shirt = P[0], num = P[1];
    return `<rect x="30" y="30" width="340" height="330" fill="${F(u, 'dwood')}"/><rect x="42" y="42" width="316" height="306" fill="${F(u, 'gold')}"/><rect x="50" y="50" width="300" height="290" fill="#efe8da"/>
      <rect x="78" y="74" width="244" height="210" fill="#2a5a2f"/>
      <rect x="78" y="74" width="244" height="80" fill="#3a3f48"/>${[...Array(40)].map((_, i) => `<circle cx="${84 + (i % 20) * 12}" cy="${86 + Math.floor(i / 20) * 14}" r="3" fill="${['#ffd700', '#fff', '#c8102e', '#159b48'][i % 4]}" opacity=".6"/>`).join('')}
      <path d="M78,230 L322,215" stroke="#fff" stroke-width="2" opacity=".4"/>
      <g transform="translate(200,200)"><circle cx="0" cy="-58" r="14" fill="#6b4226"/>
        <path d="M-22,-42 L22,-42 L26,20 L-26,20Z" fill="${shirt}"/><path d="M-22,-40 L-56,-92 M22,-40 L56,-92" stroke="${shirt}" stroke-width="14" stroke-linecap="round"/>
        <circle cx="-58" cy="-96" r="7" fill="#6b4226"/><circle cx="58" cy="-96" r="7" fill="#6b4226"/>
        <path d="M-24,20 L24,20 L22,44 L-22,44Z" fill="${P[4]}"/><path d="M-14,44 L-20,84 M14,44 L20,84" stroke="#6b4226" stroke-width="12" stroke-linecap="round"/>
        <text x="0" y="0" text-anchor="middle" font-family="'Arial Black',Impact" font-size="22" fill="${P[2]}">${num}</text></g>
      <rect x="78" y="74" width="244" height="210" fill="${v === 'pele' ? '#7a5a2a' : '#000'}" opacity="${v === 'pele' ? '.35' : '0'}" style="mix-blend-mode:color"/>
      <text x="200" y="318" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="20" fill="#3a2410">${P[3]}</text>
      <rect x="50" y="50" width="300" height="290" fill="url(#${u}shine)" opacity=".15"/>`;
  };

  GAA.ART_TYPES = Object.keys(draw).filter(k => k !== 'unknown');
  GAA.ART_VARIANTS = Object.assign(GAA.ART_VARIANTS || {}, { ball: ['leather', 'wm54', 'telstar', 'star'], boots: ['vintage', 'modern'], photo: ['r9', 'pele', 'xavi'] });
})();
