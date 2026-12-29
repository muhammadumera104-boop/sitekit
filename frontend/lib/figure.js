// The Velora fitting-room model: one fashion-illustration figure whose clothes are layers.
// Pure string builders, so the same drawing is used by the interactive stage (client) and by /look (SVG image route).
//
// An outfit is { top, bottom, outer, dress, shoes, tie } where each piece is { k: kind, c: 'rrggbb' }.
// It travels in a URL as  top=tee.f5f5f0&bottom=jeans.2d3f5a&outer=blazer.1b1b1b&shoes=sneaker.ffffff&tie=6bb7e6

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const hex = (s) => {
  let v = String(s || '').replace('#', '').toLowerCase();
  if (v.length === 3) v = v.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/.test(v) ? v : null;
};
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (h, to, t) => { const a = rgb(h); const b = rgb(to); return toHex(a.map((v, i) => v + (b[i] - v) * t)); };
const lite = (h, t) => `#${mix(h, 'ffffff', t)}`;
const dark = (h, t) => `#${mix(h, '000000', t)}`;

// ---- kinds -------------------------------------------------------------------------------------------------
export const KINDS = {
  top: ['tee', 'shirt', 'turtleneck', 'knit'],
  bottom: ['jeans', 'skinny', 'wide', 'trousers', 'cargo', 'shorts', 'mini', 'midi', 'pencil', 'pleated'],
  outer: ['blazer', 'longblazer', 'bomber', 'denim', 'coat'],
  dress: ['mini', 'midi', 'maxi'],
  shoes: ['sneaker', 'heel', 'boot', 'tallboot', 'loafer'],
};
const SHOE_COLOR = { sneaker: 'f4f4f4', heel: '171717', boot: '2a1d17', tallboot: '171717', loafer: '2a1d17' };
const DEFAULT_COLOR = { top: 'f4f1ec', bottom: '2f4466', outer: '1b1b1b', dress: 'c2416b', shoes: 'f4f4f4', tie: '1b1b1b' };

// Colour words (longest first so "sky blue" wins over "blue").
const COLORS = {
  'sky blue': '8ec5ee', 'sky-blue': '8ec5ee', 'light blue': 'a9cdea', 'dark blue': '1f3253', navy: '1e2a4a', cobalt: '2750c4', denim: '3d5a86', blue: '3a67b0', teal: '1f7a80',
  black: '171717', charcoal: '3b3b3f', grey: '8a8a8e', gray: '8a8a8e', silver: 'b9bcc2', white: 'f6f4ef', ivory: 'efe8d8', cream: 'ece0c8', beige: 'd9c3a0', sand: 'd8c4a0', camel: 'b98a55', tan: 'b58d62', khaki: 'a79a6b',
  brown: '6b4630', chocolate: '4a2f22', olive: '6b6a3c', green: '3e7a4d', sage: '9fb39a', emerald: '0f7a5a', mint: 'b8dcc6',
  red: 'c22b34', burgundy: '6d1f2f', wine: '6d1f2f', maroon: '6d1f2f', rust: 'b0532c', orange: 'e0762e', mustard: 'd5a21f', yellow: 'edc84a', gold: 'c9a24a',
  pink: 'e68aa8', blush: 'efc5c5', rose: 'd4607d', fuchsia: 'c2237a', lilac: 'b9a3d9', lavender: 'b9a3d9', purple: '6b3fa0', plum: '5b2a55',
};
const COLOR_KEYS = Object.keys(COLORS).sort((a, b) => b.length - a.length);

// ---- reading an outfit ---------------------------------------------------------------------------------------
const piece = (v, slot) => {
  if (!v) return null;
  const [k, c] = String(v).split('.');
  const kinds = KINDS[slot];
  if (kinds) return kinds.includes(k) ? { k, c: hex(c) || DEFAULT_COLOR[slot] } : null;
  return { c: hex(k) || DEFAULT_COLOR[slot] };
};

/** Outfit from URL parameters (URLSearchParams or plain object). */
export function outfitFromQuery(q) {
  const get = (k) => (typeof q.get === 'function' ? q.get(k) : q[k]);
  const o = { top: piece(get('top'), 'top'), bottom: piece(get('bottom'), 'bottom'), outer: piece(get('outer'), 'outer'), dress: piece(get('dress'), 'dress'), shoes: piece(get('shoes'), 'shoes'), tie: get('tie') ? piece(get('tie')) : null };
  if (o.dress) o.dress.sl = ['none', 'short', 'long'].includes(get('sl')) ? get('sl') : 'none';
  return finish(o);
}
export function outfitToQuery(o) {
  const p = [];
  for (const s of ['top', 'bottom', 'outer', 'dress', 'shoes']) if (o[s]) p.push(`${s}=${o[s].k}.${o[s].c}`);
  if (o.tie) p.push(`tie=${o.tie.c}`);
  if (o.dress?.sl && o.dress.sl !== 'none') p.push(`sl=${o.dress.sl}`);
  return p.join('&');
}
function finish(o) {
  if (o.dress) { o.top = null; o.bottom = null; } else {
    if (!o.top) o.top = { k: 'tee', c: DEFAULT_COLOR.top };
    if (!o.bottom) o.bottom = { k: 'jeans', c: DEFAULT_COLOR.bottom };
  }
  if (!o.shoes) o.shoes = { k: 'sneaker', c: DEFAULT_COLOR.shoes };
  return o;
}

// "Beige bomber, washed tee, olive cargo trousers and clean sneakers." -> an outfit. Every clause names a garment and,
// usually, a colour; anything we cannot read falls back to a sensible default, so any product can be tried on.
const WORDS = [
  ['dress', /\b(gown|maxi dress|midi dress|mini dress|dress)\b/],
  ['outer', /\b(blazer|bomber|jacket|coat|trench|parka|cardigan)\b/],
  ['top', /\b(turtleneck|roll[- ]?neck|sweater|jumper|knit|hoodie|sweatshirt|shirt|blouse|tee|t-shirt|top|tank|polo)\b/],
  ['bottom', /\b(jeans|denim|trousers|pants|chinos|cargo|joggers|shorts|skirt|culottes)\b/],
  ['shoes', /\b(sneakers|trainers|high-tops?|boots?|heels?|pumps|stilettos|loafers|flats|sandals)\b/],
  ['tie', /\b(tie)\b/],
];
function colorIn(text, fallback) {
  const t = ` ${text} `;
  for (const k of COLOR_KEYS) if (new RegExp(`[^a-z]${k}[^a-z]`).test(t)) return COLORS[k];
  return fallback;
}
function kindOf(slot, t) {
  if (slot === 'top') return /turtle|roll/.test(t) ? 'turtleneck' : /sweater|jumper|knit|hoodie|sweatshirt/.test(t) ? 'knit' : /shirt|blouse|polo/.test(t) && !/t-shirt/.test(t) ? 'shirt' : 'tee';
  if (slot === 'bottom') return /pleat/.test(t) ? 'pleated' : /pencil/.test(t) ? 'pencil' : /mini skirt|denim skirt|mini/.test(t) ? 'mini' : /skirt/.test(t) ? 'midi' : /short/.test(t) ? 'shorts' : /cargo/.test(t) ? 'cargo' : /wide|flare|palazzo|culotte/.test(t) ? 'wide' : /skinny|slim/.test(t) ? 'skinny' : /trouser|pants|chino|jogger/.test(t) ? 'trousers' : 'jeans';
  if (slot === 'outer') return /denim|jean/.test(t) ? 'denim' : /bomber|leather|varsity/.test(t) ? 'bomber' : /longline|long blazer|longline blazer/.test(t) ? 'longblazer' : /coat|trench|parka|cardigan/.test(t) ? 'coat' : 'blazer';
  if (slot === 'dress') return /mini/.test(t) ? 'mini' : /maxi|gown|floor/.test(t) ? 'maxi' : 'midi';
  if (slot === 'shoes') return /tall|knee/.test(t) ? 'tallboot' : /boot/.test(t) ? 'boot' : /heel|pump|stiletto/.test(t) ? 'heel' : /loafer|flat|sandal/.test(t) ? 'loafer' : 'sneaker';
  return null;
}
export function outfitFromText(text) {
  const clauses = String(text || '').toLowerCase().split(/,|;|\band\b|\bwith\b|\bover\b|\bunder\b|\bpaired\b|\bplus\b|\bin\b|\bon\b/).map((s) => s.trim()).filter(Boolean);
  const o = {};
  for (const cl of clauses) {
    for (const [slot, re] of WORDS) {
      if (!re.test(cl) || (slot === 'top' && /\b(denim|jeans|jacket|blazer)\b/.test(cl) && !/\b(shirt|tee|top)\b/.test(cl))) continue;
      if (slot === 'tie') { o.tie = { c: colorIn(cl, '6bb7e6') }; break; }
      if (o[slot]) continue;
      const kind = kindOf(slot, cl);
      const base = slot === 'bottom' && /jean|denim/.test(cl) ? COLORS.denim : slot === 'shoes' ? SHOE_COLOR[kind] : DEFAULT_COLOR[slot];
      o[slot] = { k: kind, c: colorIn(cl, base) };
      if (slot === 'dress') o[slot].sl = /long sleeve/.test(cl) ? 'long' : /short sleeve|sleeved/.test(cl) ? 'short' : 'none';
      break;
    }
  }
  return Object.keys(o).length ? finish(o) : null;
}
/** The outfit to try on for a product: an explicit /look?... image wins, otherwise it is read from the description. */
export function outfitOf(item) {
  if (!item) return null;
  const m = String(item.image || '').match(/\/look\?([^#]+)/);
  if (m) return outfitFromQuery(new URLSearchParams(m[1]));
  return outfitFromText(item.description) || outfitFromText(item.name);
}
export const outfitKey = (o) => (o ? outfitToQuery(o) : '');

// ---- drawing ------------------------------------------------------------------------------------------------
const SKIN = 'e6b999';
const HAIR = '3a2418';
// Arm centre line (left arm; the right arm is mirrored): shoulder, elbow, wrist.
const S = [147, 180];
const E = [121, 272];
const W = [108, 368];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const line = (a, b, w, col, extra = '') => `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="${col}" stroke-width="${w}" stroke-linecap="${extra || 'round'}" fill="none"/>`;
const both = (m) => `<g>${m}</g><g transform="translate(400 0) scale(-1 1)">${m}</g>`;

export function figure(outfit, uid = 'f') {
  const o = outfit || finish({});
  const defs = [];
  let n = 0;
  const grad = (base, v = 1) => {
    const id = `${uid}g${n++}`;
    defs.push(`<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${dark(base, 0.15 * v)}"/><stop offset=".42" stop-color="${lite(base, 0.09 * v)}"/><stop offset="1" stop-color="${dark(base, 0.2 * v)}"/></linearGradient>`);
    return `url(#${id})`;
  };
  const edge = (c) => dark(c, 0.28);

  // Skin and hair (never change).
  const skinG = grad(SKIN, 0.8);
  const lite0 = mix(SKIN, 'ffffff', 0.5);
  defs.push(`<radialGradient id="${uid}fc" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#f6d3b8"/><stop offset=".7" stop-color="#efc4a4"/><stop offset="1" stop-color="#dfa98a"/></radialGradient><linearGradient id="${uid}hr" x1="0" x2="1"><stop offset="0" stop-color="#241208"/><stop offset=".45" stop-color="#4a2c1a"/><stop offset="1" stop-color="#1f0f06"/></linearGradient>`);
  const hl = (w) => `stroke="#${lite0}" stroke-width="${w}" stroke-linecap="round" fill="none" opacity=".28"`;
  const back = [
    `<path d="M189 108 L189 152 Q200 161 211 152 L211 108 Z" fill="#${mix(SKIN, '000000', 0.06)}"/><path d="M189 112 Q200 130 211 112 L211 128 Q200 136 189 128 Z" fill="#000" opacity=".1"/>`,
    `<path d="M140 164 Q170 148 200 153 Q230 148 260 164 Q252 200 248 232 Q242 270 238 300 Q256 350 256 404 L144 404 Q144 350 162 300 Q158 270 152 232 Q148 200 140 164 Z" fill="${skinG}"/>`,
    `<path d="M176 160 Q189 166 199 162 M224 160 Q211 166 201 162" stroke="#b98468" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".55"/><path d="M180 196 Q188 204 197 200 M220 196 Q212 204 203 200" stroke="#b98468" stroke-width="1.2" fill="none" opacity=".25"/>`,
    both(`${line(S, E, 27, `#${SKIN}`)}${line(E, W, 21, `#${SKIN}`)}<path d="M143 186 L123 270" stroke="#${lite0}" stroke-width="7" stroke-linecap="round" opacity=".3"/><path d="M121 276 L110 360" stroke="#${lite0}" stroke-width="5" stroke-linecap="round" opacity=".3"/><ellipse cx="121" cy="272" rx="11" ry="9" fill="#${SKIN}"/><g transform="rotate(4 106 384)"><path d="M96 372 Q96 366 106 366 Q116 366 116 374 L115 394 Q114 400 106 400 Q98 400 97 394 Z" fill="#${SKIN}"/><path d="M99 396 L98.5 416 M103.5 399 L103.5 421 M108.5 399 L109 420 M113 396 L114 413" stroke="#${SKIN}" stroke-width="4.4" stroke-linecap="round" fill="none"/><path d="M115 374 Q121 386 118 398" stroke="#${SKIN}" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M98.5 416 L98.5 417 M103.5 421 L103.5 422 M109 420 L109 421 M114 413 L114 414" stroke="#f3d6c6" stroke-width="2.6" stroke-linecap="round"/></g>`),
    both(`<path d="M150 396 Q152 500 157 590 Q150 630 155 665 Q160 710 165 746 L192 746 Q194 700 192 668 Q199 628 194 590 Q200 510 200 440 Z" fill="${skinG}"/><path d="M168 430 Q166 520 170 585" ${hl(8)}/><path d="M172 610 Q168 660 176 730" ${hl(6)}/><ellipse cx="174" cy="592" rx="11" ry="9" fill="#${lite0}" opacity=".12"/>`),
  ].join('');
  const face = [
    `<path d="M168 92 Q142 88 150 66 Q158 52 170 60 Z" fill="#${HAIR}" opacity="0"/>`,
    `<circle cx="200" cy="25" r="20" fill="url(#${uid}hr)"/><path d="M186 20 Q200 12 214 20 M184 28 Q200 18 216 28 M188 34 Q200 27 212 34" stroke="#${lite0}" stroke-width="1.2" fill="none" opacity=".22"/><path d="M181 38 Q200 44 219 38" stroke="#2a170d" stroke-width="3" fill="none" opacity=".5"/>`,
    `<ellipse cx="167" cy="86" rx="4.5" ry="9" fill="#e6b999"/><ellipse cx="233" cy="86" rx="4.5" ry="9" fill="#e6b999"/>`,
    `<path d="M168 80 Q166 54 200 49 Q234 54 232 80 Q232 104 217 119 Q208 128 200 128 Q192 128 183 119 Q168 104 168 80 Z" fill="url(#${uid}fc)"/>`,
    `<ellipse cx="181" cy="101" rx="9" ry="6" fill="#e48a86" opacity=".22"/><ellipse cx="219" cy="101" rx="9" ry="6" fill="#e48a86" opacity=".22"/>`,
    `<path d="M166 88 Q158 42 200 31 Q244 42 234 88 Q235 64 222 54 Q206 46 190 50 Q170 58 166 88 Z" fill="url(#${uid}hr)"/><path d="M200 33 Q176 40 168 70 M200 33 Q190 48 183 62 M200 33 Q214 42 226 62" stroke="#${lite0}" stroke-width="1.3" fill="none" opacity=".32"/>`,
    `<path d="M177 73 Q186 68 194 71 M206 71 Q214 68 223 73" stroke="#4a2c1a" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>`,
    [186, 214].map((x) => `<path d="M${x - 7.5} 84.5 Q${x} 79.5 ${x + 7.5} 84.5 Q${x} 88.8 ${x - 7.5} 84.5 Z" fill="#fff"/><circle cx="${x}" cy="84.4" r="3.3" fill="#5a3a24"/><circle cx="${x}" cy="84.4" r="1.5" fill="#120a06"/><circle cx="${x + 1}" cy="83.3" r=".7" fill="#fff"/><path d="M${x - 8} 84.8 Q${x} 78.6 ${x + 8} 84.8" stroke="#3a2216" stroke-width="1.3" fill="none" stroke-linecap="round"/>`).join(''),,
    `<path d="M200 88 Q197 98 193.5 101 Q200 104.5 206.5 101 Q203 98 200 88" stroke="#c98f74" stroke-width="1.1" opacity=".7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="195.5" cy="101.5" r="1" fill="#b57c63"/><circle cx="204.5" cy="101.5" r="1" fill="#b57c63"/>`,
    `<path d="M190.5 111 Q195 106.5 200 108.5 Q205 106.5 209.5 111 Q200 113 190.5 111 Z" fill="#b5505c"/><path d="M190.5 111 Q200 121.5 209.5 111 Q200 114.5 190.5 111 Z" fill="#cc6571"/><path d="M196 115.5 Q200 117 204 115.5" stroke="#fff" stroke-width="1" fill="none" opacity=".45" stroke-linecap="round"/>`,
  ].join('');

  // Sleeves: `len` is the share of the arm covered (1 = to the wrist), w1/w2 the upper/lower widths.
  const sleeve = (c, len, w1, w2, cuff) => {
    const end = len >= 1 ? lerp(E, W, 0.94) : lerp(S, E, len);
    const parts = (w, a, b, col, cap = 'butt') => line(a, b, w, col, cap);
    const draw = (col, dw) => (len >= 1
      ? parts(w1 + dw, S, E, col, 'round') + parts(w2 + dw, E, end, col)
      : parts(w1 + dw, S, end, col));
    const cap = `<circle cx="${S[0]}" cy="${S[1] + 2}" r="${Math.max(6, w1 / 2 - 5)}" fill="${dark(c, 0.2)}"/>`;
    return both(`${cap}${draw(dark(c, 0.2), 0)}${draw(`#${c}`, -5)}${draw(lite(c, 0.12), -17)}${cuff ? line(lerp(end, E, 0.07), end, w2 + (cuff.w || 3), cuff.col || dark(c, 0.3), 'butt') : ''}`);
  };

  // Torso pieces.
  const T = {
    tee: (c) => {
      const f = grad(c);
      return sleeve(c, 0.42, 38, 0) + `<path d="M142 166 L180 152 Q200 180 220 152 L258 166 Q254 200 250 236 Q246 286 244 332 Q200 340 156 332 Q154 286 150 236 Q146 200 142 166 Z" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M180 152 Q200 180 220 152" stroke="${dark(c, 0.3)}" stroke-width="3" fill="none"/>`;
    },
    shirt: (c) => {
      const f = grad(c);
      const buttons = [200, 236, 272, 308, 342].map((y) => `<circle cx="200" cy="${y}" r="2" fill="${dark(c, 0.35)}"/>`).join('');
      const collar = both(`<path d="M182 150 L200 168 L189 186 L170 160 Z" fill="${lite(c, 0.18)}" stroke="${edge(c)}" stroke-width="1"/>`);
      return sleeve(c, 1, 33, 28, { w: 4 }) + `<path d="M142 166 L182 152 Q200 164 218 152 L258 166 Q254 200 250 238 Q246 292 244 352 Q200 360 156 352 Q154 292 150 238 Q146 200 142 166 Z" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M200 166 L200 354" stroke="${dark(c, 0.25)}" stroke-width="1.4"/>${buttons}${collar}`;
    },
    turtleneck: (c) => {
      const f = grad(c);
      return sleeve(c, 1, 29, 24, { w: 2 }) + `<path d="M144 166 L182 154 Q200 168 218 154 L256 166 Q252 202 247 240 Q243 290 240 326 Q200 334 160 326 Q157 290 153 240 Q148 202 144 166 Z" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M187 108 L187 156 Q200 166 213 156 L213 108 Z" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M187 122 Q200 128 213 122 M187 136 Q200 142 213 136" stroke="${dark(c, 0.22)}" stroke-width="1.2" fill="none"/>`;
    },
    knit: (c) => {
      const f = grad(c);
      const ribs = Array.from({ length: 18 }, (_, i) => `<path d="M${152 + i * 5.6} 336 L${152 + i * 5.6} 348" stroke="${dark(c, 0.28)}" stroke-width="1"/>`).join('');
      return sleeve(c, 1, 38, 32, { w: 6, col: dark(c, 0.22) }) + `<path d="M140 166 L180 152 Q200 174 220 152 L260 166 Q258 204 254 240 Q252 298 252 340 Q200 350 148 340 Q148 298 146 240 Q142 204 140 166 Z" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M148 336 Q200 346 252 336 L252 349 Q200 359 148 349 Z" fill="${dark(c, 0.16)}"/>${ribs}<path d="M178 152 Q200 180 222 152" stroke="${dark(c, 0.22)}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    },
  };

  const legPoly = (ko, ho, hi, ki) => `M154 300 Q146 350 146 402 Q${ko - 6} 500 ${ko} 590 Q${ho + 3} 670 ${ho} 746 L${hi} 746 Q${ki + 1} 670 ${ki} 590 Q199 510 200 448 L200 300 Z`;
  const pants = (c, ko, ho, hi, ki, extra = '') => {
    const f = grad(c);
    return both(`<path d="${legPoly(ko, ho, hi, ki)}" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M${ko + 4} 596 Q${(ko + ki) / 2} 604 ${ki - 2} 596" stroke="${dark(c, 0.2)}" stroke-width="1" fill="none"/>${extra}`)
      + `<path d="M154 300 L246 300 L247 315 L153 315 Z" fill="${dark(c, 0.2)}" stroke="${edge(c)}" stroke-width="1"/><path d="M200 315 L200 376" stroke="${dark(c, 0.3)}" stroke-width="1.2"/><circle cx="200" cy="307" r="3" fill="${lite(c, 0.4)}"/>`;
  };
  const skirt = (c, hw, hy, pleats) => {
    const f = grad(c);
    const d = `M160 300 Q144 350 146 404 Q${200 - hw + 8} ${(404 + hy) / 2} ${200 - hw} ${hy} Q200 ${hy + 12} ${200 + hw} ${hy} Q${200 + hw - 8} ${(404 + hy) / 2} 254 404 Q256 350 240 300 Z`;
    const folds = pleats
      ? Array.from({ length: 9 }, (_, i) => { const k = i - 4; return `<path d="M${200 + k * 9.5} 314 Q${200 + k * 11} ${(314 + hy) / 2} ${200 + k * (hw / 4.1)} ${hy + 4}" stroke="${dark(c, 0.3)}" stroke-width="1.1" fill="none" opacity=".75"/>`; }).join('')
      : `<path d="M${200 - hw * 0.35} ${hy - 4} Q196 ${(404 + hy) / 2} 188 330" stroke="${lite(c, 0.25)}" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>`;
    return `<path d="${d}" fill="${f}" stroke="${edge(c)}" stroke-width="1"/>${folds}<path d="M160 298 L240 298 L241 312 L159 312 Z" fill="${dark(c, 0.2)}" stroke="${edge(c)}" stroke-width="1"/>`;
  };
  const B = {
    jeans: (c) => pants(c, 149, 150, 194, 195, `<path d="M156 316 Q172 330 174 346" stroke="${lite(c, 0.3)}" stroke-width="1" fill="none" stroke-dasharray="3 2"/>`),
    skinny: (c) => pants(c, 156, 160, 193, 194),
    wide: (c) => pants(c, 138, 124, 194, 191, ''),
    trousers: (c) => pants(c, 148, 154, 195, 195, `<path d="M${174} 324 L${171} 740" stroke="${dark(c, 0.25)}" stroke-width="1" fill="none"/>`),
    cargo: (c) => pants(c, 138, 128, 194, 191, `<rect x="136" y="470" width="30" height="42" rx="3" fill="${lite(c, 0.06)}" stroke="${edge(c)}" stroke-width="1"/><path d="M136 480 L166 480" stroke="${edge(c)}" stroke-width="1"/>`),
    shorts: (c) => {
      const f = grad(c);
      return both(`<path d="M154 300 Q146 350 146 402 L143 486 Q170 494 196 486 Q199 466 200 448 L200 300 Z" fill="${f}" stroke="${edge(c)}" stroke-width="1"/>`) + `<path d="M154 300 L246 300 L247 315 L153 315 Z" fill="${dark(c, 0.2)}"/><path d="M200 315 L200 372" stroke="${dark(c, 0.3)}" stroke-width="1.2"/>`;
    },
    mini: (c) => skirt(c, 76, 492, false),
    midi: (c) => skirt(c, 88, 626, false),
    pleated: (c) => skirt(c, 92, 630, true),
    pencil: (c) => skirt(c, 52, 610, false),
  };

  const dress = (c, len, sl) => {
    const hy = { mini: 494, midi: 628, maxi: 748 }[len] || 628;
    const hw = { mini: 76, midi: 90, maxi: 96 }[len] || 90;
    const f = grad(c);
    const d = `M158 176 L184 154 L200 206 L216 154 L242 176 Q249 228 241 262 Q238 284 240 300 Q258 350 254 404 Q${200 + hw - 8} ${(404 + hy) / 2} ${200 + hw} ${hy} Q200 ${hy + 12} ${200 - hw} ${hy} Q${200 - hw + 8} ${(404 + hy) / 2} 146 404 Q142 350 160 300 Q162 284 159 262 Q151 228 158 176 Z`;
    const sleeves = sl === 'long' ? sleeve(c, 1, 31, 26, { w: 2 }) : sl === 'short' ? sleeve(c, 0.4, 34, 0) : '';
    return `${sleeves}<path d="${d}" fill="${f}" stroke="${edge(c)}" stroke-width="1"/><path d="M160 300 Q200 308 240 300" stroke="${dark(c, 0.3)}" stroke-width="2" fill="none"/><path d="M${200 - hw * 0.3} ${hy - 6} Q188 ${(404 + hy) / 2} 184 330" stroke="${lite(c, 0.3)}" stroke-width="3.5" fill="none" opacity=".3" stroke-linecap="round"/>`;
  };

  // Jackets: two front panels with an opening, lapels or a rib collar, long sleeves.
  const outer = (kind, c) => {
    const f = grad(c);
    const L = { blazer: [372, 262, 198], longblazer: [452, 290, 198], bomber: [334, 154, 190], denim: [338, 170, 193], coat: [596, 300, 198] }[kind];
    const [H, vy, ix] = L;
    const wide = kind === 'bomber' ? 5 : kind === 'coat' ? 4 : 0;
    const sw = kind === 'bomber' ? [42, 36] : kind === 'coat' ? [40, 34] : [36, 30];
    const hemX = kind === 'coat' ? 128 : kind === 'bomber' ? 144 : 150;
    const innerTop = kind === 'bomber' ? 186 : 182;
    const pan = `M${136 - wide} 168 L${innerTop} 152 L${ix} ${vy} L${kind === 'bomber' || kind === 'denim' ? 192 : 199} ${H} Q${(hemX + 190) / 2} ${H + 9} ${hemX} ${H} Q${hemX + 2 - (kind === 'coat' ? 4 : 0)} ${(404 + H) / 2} 146 404 Q${148 - wide} 330 147 250 Q142 204 ${136 - wide} 168 Z`;
    let detail = '';
    if (kind === 'blazer' || kind === 'longblazer' || kind === 'coat') {
      detail += both(`<path d="M182 152 L${ix} ${vy} L176 ${vy - 24} L164 190 L152 172 Z" fill="${lite(c, 0.12)}" stroke="${edge(c)}" stroke-width="1"/>`);
      const by = [vy + 16, vy + 56, vy + 96].slice(0, kind === 'coat' ? 3 : 2);
      detail += by.map((y) => `<circle cx="194" cy="${y}" r="2.6" fill="${dark(c, 0.4)}"/>`).join('');
      if (kind !== 'coat') detail += both(`<path d="M154 ${H - 36} L178 ${H - 36} L178 ${H - 28} L154 ${H - 28} Z" fill="${dark(c, 0.14)}" stroke="${edge(c)}" stroke-width="1"/>`);
    }
    if (kind === 'bomber') {
      detail += `<path d="M180 150 Q200 178 220 150 L225 157 Q200 192 175 157 Z" fill="${dark(c, 0.14)}" stroke="${edge(c)}" stroke-width="1"/>`
        + both(`<path d="M150 ${H - 12} Q172 ${H - 4} 190 ${H - 12} L190 ${H + 1} Q172 ${H + 9} 148 ${H + 1} Z" fill="${dark(c, 0.16)}"/><path d="M186 154 L192 ${H}" stroke="${lite(c, 0.45)}" stroke-width="1.6"/>`);
    }
    if (kind === 'denim') {
      detail += both(`<path d="M182 152 L193 170 L176 184 L160 160 Z" fill="${lite(c, 0.14)}" stroke="${edge(c)}" stroke-width="1"/><rect x="160" y="212" width="24" height="24" rx="2" fill="none" stroke="${lite(c, 0.35)}" stroke-width="1" stroke-dasharray="3 2"/><path d="M146 250 Q170 262 192 250" stroke="${lite(c, 0.35)}" stroke-width="1" fill="none" stroke-dasharray="3 2"/><path d="M193 170 L193 ${H}" stroke="${lite(c, 0.4)}" stroke-width="1.2"/>`);
    }
    const cuff = kind === 'bomber' ? { w: 5, col: dark(c, 0.2) } : { w: 1, col: dark(c, 0.3) };
    return sleeve(c, 1, sw[0], sw[1], cuff) + both(`<path d="${pan}" fill="${f}" stroke="${edge(c)}" stroke-width="1"/>`) + detail;
  };

  const SH = {
    sneaker: (c) => both(`<path d="M158 738 L194 738 Q197 758 195 768 Q192 776 182 777 L152 777 Q142 772 146 762 Q156 758 158 738 Z" fill="${grad(c, 0.8)}" stroke="${edge(c)}" stroke-width="1"/><path d="M144 770 Q166 782 194 774 L194 780 Q166 790 142 778 Z" fill="${c === 'f4f4f4' ? '#dcdad4' : '#f1efea'}" stroke="#bbb8b0" stroke-width=".8"/><path d="M168 744 L184 746 M167 752 L184 754 M166 760 L183 762" stroke="${lite(c, 0.5)}" stroke-width="1.4" opacity=".8"/>`),
    heel: (c) => both(`<path d="M162 740 L194 740 L194 752 Q186 766 164 780 Q156 782 158 772 Q162 758 162 740 Z" fill="${grad(c, 0.8)}" stroke="${edge(c)}" stroke-width="1"/><path d="M186 760 L190 790 L194 790 L194 752 Z" fill="${dark(c, 0.15)}"/>`),
    loafer: (c) => both(`<path d="M160 740 L194 740 Q196 760 194 768 Q186 776 160 778 Q146 776 148 766 Q158 760 160 740 Z" fill="${grad(c, 0.8)}" stroke="${edge(c)}" stroke-width="1"/><path d="M166 748 Q178 754 190 748" stroke="${lite(c, 0.4)}" stroke-width="1.4" fill="none"/>`),
    boot: (c) => both(`<path d="M154 694 L196 694 L195 744 Q197 762 195 768 Q190 777 178 778 L150 778 Q140 774 146 762 Q156 758 156 740 Z" fill="${grad(c, 0.8)}" stroke="${edge(c)}" stroke-width="1"/><path d="M150 778 L196 778 L196 784 L148 784 Z" fill="${dark(c, 0.3)}"/>`),
    tallboot: (c) => both(`<path d="M152 566 L198 566 Q196 650 195 744 Q197 762 195 768 Q190 777 178 778 L150 778 Q140 774 146 762 Q156 758 156 740 Q146 650 152 566 Z" fill="${grad(c, 0.8)}" stroke="${edge(c)}" stroke-width="1"/><path d="M150 778 L196 778 L196 784 L148 784 Z" fill="${dark(c, 0.3)}"/><path d="M152 572 L198 572" stroke="${lite(c, 0.3)}" stroke-width="2"/>`),
  };

  const wear = [];
  const shoes = o.shoes && SH[o.shoes.k];
  if (shoes) wear.push(shoes(o.shoes.c));
  if (o.dress) wear.push(dress(o.dress.c, o.dress.k, o.dress.sl));
  else {
    if (o.bottom && B[o.bottom.k]) wear.push(B[o.bottom.k](o.bottom.c));
    if (o.top && T[o.top.k]) wear.push(T[o.top.k](o.top.c));
  }
  if (o.tie) {
    const c = o.tie.c;
    wear.push(`<path d="M194 164 L206 164 L204 176 L196 176 Z" fill="${dark(c, 0.1)}"/><path d="M196 176 L204 176 L208 300 L200 312 L192 300 Z" fill="${grad(c)}" stroke="${edge(c)}" stroke-width=".8"/>`);
  }
  if (o.outer && o.outer.k && T) wear.push(outer(o.outer.k, o.outer.c));
  return { defs: defs.join(''), back, wear: wear.join(''), face };
}

/** A complete picture (for /look and thumbnails): soft studio background, floor shadow and the figure. */
export function figureSvg(outfit, { bg = true, uid = 'l' } = {}) {
  const f = figure(outfit, uid);
  const ground = bg
    ? `<rect width="400" height="800" fill="url(#${uid}bg)"/><ellipse cx="200" cy="784" rx="104" ry="9" fill="#000" opacity=".12"/>`
    : '';
  const bgDef = bg ? `<linearGradient id="${uid}bg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f7f1ea"/><stop offset="1" stop-color="#e9ddd0"/></linearGradient>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" role="img"><defs>${bgDef}${f.defs}</defs>${ground}${f.back}${f.wear}${f.face}</svg>`;
}

const LABEL = {
  tee: 'T-shirt', shirt: 'Shirt', turtleneck: 'Turtleneck', knit: 'Knit sweater',
  jeans: 'Jeans', skinny: 'Skinny jeans', wide: 'Wide-leg trousers', trousers: 'Trousers', cargo: 'Cargo trousers', shorts: 'Shorts', mini: 'Mini skirt', midi: 'Midi skirt', pencil: 'Pencil skirt', pleated: 'Pleated skirt',
  blazer: 'Blazer', longblazer: 'Longline blazer', bomber: 'Bomber jacket', denim: 'Denim jacket', coat: 'Long coat',
  sneaker: 'Sneakers', heel: 'Heels', boot: 'Ankle boots', tallboot: 'Tall boots', loafer: 'Loafers',
};
/** The pieces of an outfit as a short list, for the "she is wearing" line: [{ label, c }]. */
export function pieces(o) {
  if (!o) return [];
  const out = [];
  if (o.outer) out.push({ label: LABEL[o.outer.k], c: o.outer.c });
  if (o.dress) out.push({ label: `${o.dress.k === 'maxi' ? 'Maxi' : o.dress.k === 'mini' ? 'Mini' : 'Midi'} dress`, c: o.dress.c });
  if (o.top) out.push({ label: LABEL[o.top.k], c: o.top.c });
  if (o.tie) out.push({ label: 'Slim tie', c: o.tie.c });
  if (o.bottom) out.push({ label: LABEL[o.bottom.k], c: o.bottom.c });
  if (o.shoes) out.push({ label: LABEL[o.shoes.k], c: o.shoes.c });
  return out;
}
