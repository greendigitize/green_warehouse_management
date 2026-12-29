/* Green Warehouse Management web client  -  Green Digitize */
'use strict';
let ME = null;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
const APP = () => $('#app');

/* ---------------- icons ---------------- */
/* Odoo-style app icons: filled, three vibrant colours each */
const APPI = {
  Home: '<path d="M8 22L24 8l16 14" fill="#ff8a00"/><path d="M6 23.5L24 8l18 15.5-3 3L24 13.6 9 26.5z" fill="#ff8a00"/><path d="M11 25L24 14l13 11v15a2 2 0 01-2 2H13a2 2 0 01-2-2z" fill="#2f80ed"/><rect x="20" y="29" width="8" height="13" rx="2" fill="#00c48c"/>',
  Inventory: '<path d="M24 5l17 8.5-17 8.5L7 13.5z" fill="#ffc107"/><path d="M7 13.5L24 22v21L7 34.5z" fill="#ff7a00"/><path d="M41 13.5L24 22v21l17-8.5z" fill="#ff4d2e"/><path d="M15.5 9.3l17 8.5v6l-4 2v-6l-17-8.5z" fill="#7c4dff"/>',
  Purchase: '<path d="M4 8h6l5 22h22l5-16H12" fill="none" stroke="#2f80ed" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 14h25l-3.5 12H17.5z" fill="#00c48c"/><circle cx="18" cy="38" r="4" fill="#ff4d6d"/><circle cx="34" cy="38" r="4" fill="#ff4d6d"/>',
  Manufacturing: '<path d="M4 42V22l10 6v-6l10 6v-6l10 6V8h8v34z" fill="#7c3aed"/><rect x="34" y="4" width="8" height="5" rx="2" fill="#00bcd4"/><path d="M9 34h5v4H9zM19 34h5v4h-5zM29 34h5v4h-5z" fill="#ffc107"/><circle cx="38" cy="2.8" r="0" fill="#00bcd4"/>',
  Sales: '<rect x="3" y="12" width="26" height="22" rx="3" fill="#ff6b00"/><path d="M29 18h8l7 8v8H29z" fill="#00b8d9"/><path d="M32 21h4.5l4 4.5H32z" fill="#ffffff" opacity=".85"/><circle cx="12" cy="37" r="5" fill="#6d28d9"/><circle cx="36" cy="37" r="5" fill="#6d28d9"/><circle cx="12" cy="37" r="2" fill="#fff"/><circle cx="36" cy="37" r="2" fill="#fff"/>',
  Fleet: '<rect x="2" y="9" width="28" height="23" rx="3" fill="#e8364c"/><path d="M30 15h9l7 9v10H30z" fill="#ffb300"/><path d="M33 18h5l4.5 6H33z" fill="#fff" opacity=".85"/><rect x="2" y="30" width="44" height="5" rx="2" fill="#2f80ed"/><circle cx="11" cy="37" r="5" fill="#2f80ed"/><circle cx="36" cy="37" r="5" fill="#2f80ed"/><circle cx="11" cy="37" r="2" fill="#fff"/><circle cx="36" cy="37" r="2" fill="#fff"/>',
  Reports: '<rect x="6" y="24" width="9" height="18" rx="3" fill="#00c48c"/><rect x="19.5" y="12" width="9" height="30" rx="3" fill="#2f80ed"/><rect x="33" y="18" width="9" height="24" rx="3" fill="#ff8a00"/><path d="M5 10l10 5 9-8 13 6" fill="none" stroke="#ff8a00" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".0"/>',
  Settings: '<path d="M21 3h6l1.2 5.4 4.2 1.8 4.7-3 4.2 4.2-3 4.7 1.8 4.2L45 21v6l-5.4 1.2-1.8 4.2 3 4.7-4.2 4.2-4.7-3-4.2 1.8L27 45h-6l-1.2-5.4-4.2-1.8-4.7 3-4.2-4.2 3-4.7-1.8-4.2L3 27v-6l5.4-1.2 1.8-4.2-3-4.7 4.2-4.2 4.7 3 4.2-1.8z" fill="#8b5cf6"/><circle cx="24" cy="24" r="10" fill="#00bcd4"/><circle cx="24" cy="24" r="4.5" fill="#ffc107"/>',
  Apps: '<rect x="5" y="5" width="10" height="10" rx="3" fill="#ff8a00"/><rect x="19" y="5" width="10" height="10" rx="3" fill="#2f80ed"/><rect x="33" y="5" width="10" height="10" rx="3" fill="#00c48c"/><rect x="5" y="19" width="10" height="10" rx="3" fill="#2f80ed"/><rect x="19" y="19" width="10" height="10" rx="3" fill="#00c48c"/><rect x="33" y="19" width="10" height="10" rx="3" fill="#ff8a00"/><rect x="5" y="33" width="10" height="10" rx="3" fill="#00c48c"/><rect x="19" y="33" width="10" height="10" rx="3" fill="#ff8a00"/><rect x="33" y="33" width="10" height="10" rx="3" fill="#2f80ed"/>',
};
const appIc = k => `<svg class="appi" viewBox="0 0 48 48">${APPI[k] || APPI.Apps}</svg>`;

const P = {
  box: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  cart: '<circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3"/><path d="M6 8h15.5l-1.7 7.3a2 2 0 01-2 1.5H9.6a2 2 0 01-2-1.6z"/>',
  factory: '<path d="M2 21V10l6 4V10l6 4V6l3-3h3v18z"/><path d="M6 17h2M11 17h2M16 17h2"/>',
  deliver: '<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  truck: '<path d="M1 5h13v11H1z"/><path d="M14 8h5l4 4v4h-9"/><circle cx="5.5" cy="18" r="2.2"/><circle cx="18.5" cy="18" r="2.2"/>',
  chart: '<path d="M3 3v18h18"/><rect x="6" y="13" width="3.2" height="5" rx=".9"/><rect x="11" y="8.5" width="3.2" height="9.5" rx=".9"/><rect x="16" y="5" width="3.2" height="13" rx=".9"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  oil: '<path d="M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17 14.5c3 0 5 1.6 5 4.5"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 10v4M18 10v4"/>',
  swap: '<rect x="2.5" y="2.5" width="19" height="19" rx="5"/><path d="M7 9.5h10l-3-3M17 14.5H7l3 3"/>',
  list: '<rect x="3" y="3.5" width="18" height="17" rx="3"/><path d="M8 9h9M8 13h9M8 17h5"/>',
  tag: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5" fill="#fff"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10z"/>',
  wh: '<path d="M2 21V8l10-5 10 5v13z"/><path d="M6 21v-8h12v8M6 17h12"/>',
  recipe: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  shield: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/>',
  cloud: '<path d="M7 18a5 5 0 01-.6-10A6 6 0 0118 9a4.5 4.5 0 01-.5 9z"/><path d="M12 11v6M9.5 13.5L12 11l2.5 2.5"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  net: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13z"/><path d="M10 11v6M14 11v6"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  filter: '<path d="M3 5h18l-7 8.5V19l-4 2v-7.5z"/>',
  gearsm: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1A1.7 1.7 0 009 19.4a1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1A1.7 1.7 0 004.6 9a1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
};
// Duotone icons: the closed parts of each icon get a soft fill of the same colour, the lines stay strong.
// Colours are made vibrant (full saturation, mid lightness) so icons never look dull.
function vib(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return h;
  const n = parseInt(m[1], 16); let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let hh = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; }
  if (s < .25) return h; // greys stay grey
  const yg = hh > .13 && hh < .5; // yellow / green / cyan look too light at the same lightness, keep them a bit deeper
  s = Math.max(s, .9); l = Math.min(yg ? .43 : .54, Math.max(yg ? .38 : .47, l));
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return '#' + [f(hh + 1 / 3), f(hh), f(hh - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}
// Fluent duotone icons (chosen style A): [soft back layer, solid front layer], 24×24, filled shapes only
const FP = {
  box: ['<path d="M3 7.2L12 3l9 4.2v9.6L12 21l-9-4.2z"/>', '<path d="M3 7.2L12 3l9 4.2-9 4.3z"/><path d="M11.2 12.6h1.6V21h-1.6z"/>'],
  cart: ['<path d="M5.5 6h16l-2 8.2a2 2 0 01-2 1.5H9.3a2 2 0 01-2-1.6z"/>', '<rect x="1.5" y="3" width="5.2" height="2.3" rx="1.15"/><circle cx="9.6" cy="19.4" r="2.1"/><circle cx="17.4" cy="19.4" r="2.1"/>'],
  factory: ['<path d="M2 21V10.5l6 3.6v-3.6l6 3.6V6l2.6-3h3.4L22 6v15z"/>', '<rect x="5" y="16.4" width="3" height="2.6" rx=".7"/><rect x="10.5" y="16.4" width="3" height="2.6" rx=".7"/><rect x="16" y="16.4" width="3" height="2.6" rx=".7"/><rect x="16.6" y="3" width="3.4" height="4.6" rx=".8"/>'],
  deliver: ['<path d="M2 6.5A1.5 1.5 0 013.5 5H14v11.5H2z"/>', '<path d="M14 9h4.2L22 12.8v3.7h-8z"/><circle cx="7" cy="18.3" r="2.3"/><circle cx="17.5" cy="18.3" r="2.3"/>'],
  truck: ['<path d="M1 6A1.5 1.5 0 012.5 4.5H14v11.6H1z"/>', '<path d="M14 8h5l4 4.2v3.9h-9z"/><circle cx="5.5" cy="18.2" r="2.3"/><circle cx="18.5" cy="18.2" r="2.3"/>'],
  chart: ['<rect x="3" y="12" width="4.6" height="9" rx="1.2"/><rect x="16.4" y="3" width="4.6" height="18" rx="1.2"/>', '<rect x="9.7" y="7.5" width="4.6" height="13.5" rx="1.2"/>'],
  gear: ['<path d="M10.3 2h3.4l.6 2.7 2 .9 2.4-1.5 2.4 2.4-1.5 2.4.9 2 2.7.6v3.4l-2.7.6-.9 2 1.5 2.4-2.4 2.4-2.4-1.5-2 .9-.6 2.7h-3.4l-.6-2.7-2-.9-2.4 1.5-2.4-2.4 1.5-2.4-.9-2L2 13.7v-3.4l2.7-.6.9-2-1.5-2.4 2.4-2.4 2.4 1.5 2-.9z"/>', '<circle cx="12" cy="12" r="3.6"/>'],
  oil: ['<path d="M12 2.5s7 7.6 7 12.3a7 7 0 01-14 0C5 10.1 12 2.5 12 2.5z"/>', '<path d="M12 10.5s3.3 3.6 3.3 5.6a3.3 3.3 0 01-6.6 0c0-2 3.3-5.6 3.3-5.6z"/>'],
  user: ['<path d="M3.5 21c0-4.6 3.8-7.3 8.5-7.3s8.5 2.7 8.5 7.3z"/>', '<circle cx="12" cy="7.6" r="4.2"/>'],
  users: ['<path d="M14.6 20.8c0-3 1.6-5.3 4.2-5.9 2.4.4 3.7 2.5 3.7 5.9z"/><circle cx="17.2" cy="8.6" r="3"/>', '<path d="M1.5 21c0-4.2 3.3-6.8 7.5-6.8s7.5 2.6 7.5 6.8z"/><circle cx="9" cy="7.8" r="3.8"/>'],
  money: ['<rect x="2" y="5.5" width="20" height="13" rx="2.6"/>', '<circle cx="12" cy="12" r="3.3"/><circle cx="5.6" cy="12" r="1.1"/><circle cx="18.4" cy="12" r="1.1"/>'],
  swap: ['<path d="M21 17.5H9v3l-6-4.8L9 11v3h12z"/>', '<path d="M3 6.5h12v-3l6 4.8-6 4.7v-3H3z"/>'],
  list: ['<rect x="3" y="3" width="18" height="18" rx="3.5"/>', '<rect x="7" y="7.2" width="10" height="2.1" rx="1.05"/><rect x="7" y="11" width="10" height="2.1" rx="1.05"/><rect x="7" y="14.8" width="6.2" height="2.1" rx="1.05"/>'],
  tag: ['<path d="M3 4.6A1.6 1.6 0 014.6 3H11l9.6 9.6a1.6 1.6 0 010 2.2l-5.8 5.8a1.6 1.6 0 01-2.2 0L3 11z"/>', '<circle cx="8" cy="8" r="2.1"/>'],
  home: ['<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1z"/>', '<rect x="9.5" y="13.5" width="5" height="7.5" rx="1"/>'],
  wh: ['<path d="M2 9.6L12 4l10 5.6V20a1 1 0 01-1 1H3a1 1 0 01-1-1z"/>', '<rect x="7" y="12.5" width="10" height="8.5" rx="1"/>'],
  recipe: ['<path d="M5 3.5A1.5 1.5 0 016.5 2H14l5 5v13.5a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 015 20.5z"/>', '<path d="M14 2l5 5h-3.5A1.5 1.5 0 0114 5.5z"/><rect x="8" y="11.5" width="8" height="1.9" rx=".95"/><rect x="8" y="15.3" width="8" height="1.9" rx=".95"/>'],
  doc: ['<path d="M5 3.5A1.5 1.5 0 016.5 2H14l5 5v13.5a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 015 20.5z"/>', '<path d="M14 2l5 5h-3.5A1.5 1.5 0 0114 5.5z"/>'],
  shield: ['<path d="M12 2l8.5 3.6v6.2c0 5-3.6 8.7-8.5 10.2-4.9-1.5-8.5-5.2-8.5-10.2V5.6z"/>', '<path d="M10.6 15.6l-3.4-3.4 1.6-1.6 1.8 1.8 4.6-4.6 1.6 1.6z"/>'],
  cloud: ['<path d="M7 19a5 5 0 01-.7-9.95A6.5 6.5 0 0118.6 9.6 4.7 4.7 0 0117.5 19z"/>', '<path d="M12 9.6l3.7 3.8h-2.5V17h-2.4v-3.6H8.3z"/>'],
  print: ['<rect x="2.5" y="8" width="19" height="9.5" rx="2.5"/>', '<rect x="6.5" y="3" width="11" height="4" rx="1"/><rect x="6.5" y="13.5" width="11" height="7.5" rx="1"/>'],
  net: ['<circle cx="12" cy="12" r="9.5"/>', '<path d="M12 2.5c2.5 2.7 3.8 6 3.8 9.5S14.5 18.8 12 21.5c-2.5-2.7-3.8-6-3.8-9.5S9.5 5.2 12 2.5z"/>'],
  key: ['<circle cx="8" cy="15.5" r="5.5"/>', '<path d="M11 12.1l8.4-8.4 2.1 2.1-1.5 1.5 1.6 1.6-1.6 1.6-1.6-1.6-1.3 1.3 1.1 1.1-1.6 1.6-1.1-1.1-3.4 3.4z"/><circle cx="7.4" cy="16.1" r="1.6"/>'],
  trash: ['<path d="M5.8 8.5h12.4l-1 11.6a1.6 1.6 0 01-1.6 1.4H8.4a1.6 1.6 0 01-1.6-1.4z"/>', '<rect x="3.5" y="4.6" width="17" height="2.8" rx="1.2"/><rect x="9" y="2.5" width="6" height="2.6" rx="1"/>'],
  building: ['<path d="M3.5 21V4.5A1.5 1.5 0 015 3h9.5A1.5 1.5 0 0116 4.5V21z"/><path d="M16 9h3A1.5 1.5 0 0120.5 10.5V21H16z"/>', '<rect x="6.5" y="6.5" width="2.4" height="2.4" rx=".5"/><rect x="10.6" y="6.5" width="2.4" height="2.4" rx=".5"/><rect x="6.5" y="10.8" width="2.4" height="2.4" rx=".5"/><rect x="10.6" y="10.8" width="2.4" height="2.4" rx=".5"/><rect x="7.6" y="16" width="4.3" height="5" rx=".8"/>'],
  toggle: ['<rect x="2" y="6.5" width="20" height="11" rx="5.5"/>', '<circle cx="16.5" cy="12" r="3.8"/>'],
  sheet: ['<rect x="3" y="3" width="18" height="18" rx="3"/>', '<rect x="3" y="3" width="18" height="4.6" rx="2"/><rect x="6" y="10" width="5" height="2.6" rx=".6"/><rect x="13" y="10" width="5" height="2.6" rx=".6"/><rect x="6" y="14.8" width="5" height="2.6" rx=".6"/><rect x="13" y="14.8" width="5" height="2.6" rx=".6"/>'],
  spark: ['<path d="M11 3l2.4 6.6L20 12l-6.6 2.4L11 21l-2.4-6.6L2 12l6.6-2.4z"/>', '<path d="M19 2l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8L15.2 6l2.8-1z"/>'],
  refresh: ['<circle cx="12" cy="12" r="9.5"/>', '<path d="M12 6a6 6 0 015.4 3.4H15.2l3.6 3.6 3.6-3.6h-2.6A8.3 8.3 0 1012 20.3a8.2 8.2 0 006.4-3.1l-1.8-1.4A6 6 0 1112 6z"/>'],
  clip: ['<rect x="4" y="4" width="16" height="18" rx="2.5"/>', '<rect x="8.5" y="2" width="7" height="4" rx="1.2"/><rect x="7.5" y="10" width="9" height="1.9" rx=".95"/><rect x="7.5" y="13.8" width="9" height="1.9" rx=".95"/><rect x="7.5" y="17.4" width="5.5" height="1.9" rx=".95"/>'],
  download: ['<circle cx="12" cy="12" r="9.5"/>', '<path d="M10.8 5.5h2.4v6.4H16l-4 4.4-4-4.4h2.8z"/><rect x="7.5" y="17.3" width="9" height="1.9" rx=".95"/>'],
};
const SETI = { company: ['building', '#2563eb'], modules: ['toggle', '#7c3aed'], users: ['users', '#db2777'], templates: ['sheet', '#16a34a'], backup: ['cloud', '#0ea5e9'], demo: ['spark', '#f59e0b'], security: ['shield', '#059669'], reset: ['refresh', '#ea580c'], recycle: ['trash', '#e11d48'], audit: ['clip', '#4f46e5'], network: ['net', '#0891b2'], updates: ['download', '#9333ea'], password: ['key', '#ca8a04'] };
const ic = (n, c) => { const k = c ? vib(c) : '#fff', w = /^#f{3}(f{3})?$/i.test(k), f = FP[n];
  if (f) return `<svg viewBox="0 0 24 24"><g fill="${k}" fill-opacity="${w ? .45 : .3}">${f[0]}</g><g fill="${k}">${f[1]}</g></svg>`;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${k}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.doc}</svg>`; };

const MODS = [
  { k: 'Inventory', l: 'Inventory', c: '#1e8a57', i: 'box', dts: ['Item', 'Warehouse', 'Stock Transfer', 'Stock Adjustment', 'Scrap Entry', 'Unit Profile', 'Item Group'] },
  { k: 'Purchase', l: 'Receiving', c: '#2874a6', i: 'cart', dts: ['Purchase Receipt', 'Vendor'] },
  { k: 'Manufacturing', l: 'Manufacturing', c: '#7d3c98', i: 'factory', dts: ['BOM', 'Production Order', 'Stock Transfer'] },
  { k: 'Sales', l: 'Delivery', c: '#d35400', i: 'deliver', dts: ['Delivery Order', 'Customer'] },
  { k: 'Fleet', l: 'Fleet', c: '#b03a2e', i: 'truck', dts: ['Fleet Expense', 'Payment', 'Fleet Income', 'Fleet', 'Vehicle Asset', 'Loan Installment', 'Driver', 'Payroll', 'Driver Reimbursement', 'Hired Vehicle', 'Transport Payment', 'Partner Transaction', 'Partner', 'Expense Type', 'Customer'] },
  { k: 'Reports', l: 'Reports', c: '#117a8b', i: 'chart' },
  { k: 'Settings', l: 'Settings', c: '#566573', i: 'gear' },
];
const DTI = { Payroll: ['money', '#0ea5e9'], Payment: ['money', '#0e9f6e'], 'Vehicle Asset': ['truck', '#7c3aed'], 'Loan Installment': ['money', '#6366f1'], Item: ['tag', '#16a34a'], Warehouse: ['wh', '#0d9488'], 'Stock Transfer': ['swap', '#2563eb'], 'Stock Adjustment': ['list', '#9333ea'], UoM: ['box', '#7dcea0'], 'Unit Profile': ['list', '#ea580c'], 'Scrap Entry': ['trash', '#d7353d'], 'Transport Payment': ['truck', '#16a9a5'], 'Item Group': ['list', '#db2777'],
  'Purchase Receipt': ['cart', '#2874a6'], Vendor: ['users', '#5dade2'], 'Production Order': ['factory', '#7d3c98'], BOM: ['recipe', '#a569bd'], 'Delivery Order': ['deliver', '#d35400'], Customer: ['users', '#eb984e'],
  'Fleet Expense': ['oil', '#b03a2e'], Fleet: ['truck', '#cb4335'], Driver: ['user', '#e74c3c'], 'Driver Reimbursement': ['money', '#a04000'], 'Fleet Income': ['money', '#1e8449'], 'Partner Transaction': ['money', '#6e2c00'],
  Partner: ['users', '#935116'], 'Expense Type': ['list', '#cd6155'], User: ['user', '#566573'], Role: ['shield', '#2c3e50'], 'Driver Salary': ['money', '#159447'], 'Hired Vehicle': ['truck', '#ef8412'] };
const CATI = { Summary: 'chart', Item: 'tag', Warehouse: 'wh', Production: 'factory', Driver: 'user', Fleet: 'truck' };
const CATC = { Summary: '#2563eb', Item: '#16a34a', Warehouse: '#0d9488', Production: '#7c3aed', Driver: '#ea580c', Fleet: '#e11d48' };

/* ---------------- api ---------------- */
async function api(method, url, body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  if (r.status === 401 && !url.includes('/api/login') && !url.includes('/api/recover')) { ME = null; renderLogin(); throw new Error('Please login'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 409 && j.kind === 'DUP_REF' && body && await askBox(j.error, { title: 'Reference No already used', ok: 'Save anyway', no: 'Change it' })) return api(method, url, Object.assign({}, body, { __allow_dup_ref: 1 }));
  if (!r.ok) { const e = new Error(j.error || ('Error ' + r.status)); e.kind = j.kind; throw e; }
  // anything saved → dropdown lists are fetched fresh (a new vendor shows at once, no page refresh)
  if (method !== 'GET' && typeof LCACHE !== 'undefined') LCACHE.clear();
  return j;
}
// in-app question box (no browser OK / Cancel popups). Resolves true/false, or the typed text when input is asked.
/* styled dropdowns: every <select> gets the app's own neumorphic list (the native one stays hidden for the data) */
(() => { const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(HTMLSelectElement.prototype, 'value', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, v); if (this.__sync) this.__sync(); } }); })();
function closeSdd() { const o = document.getElementById('sddl'); if (o) { o.__owner && o.__owner.classList.remove('open'); o.remove(); } }
function enhanceSelects(root) {
  $$('select', root || document).forEach(s => {
    if (s.__sync || s.multiple) return;
    const w = document.createElement('span'); w.className = 'sdd'; if (s.style.width) w.style.width = s.style.width; s.style.width = '';
    s.parentNode.insertBefore(w, s); w.appendChild(s); s.tabIndex = -1;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'inp sddb' + (s.classList.contains('sm') ? ' sm' : ''); w.appendChild(b);
    s.__sync = () => { const o = s.options[s.selectedIndex]; b.innerHTML = `<span class="${o && o.text ? '' : 'ph'}">${esc(o && o.text ? o.text : (s.closest('.filters,.fpop,.bar') ? 'All' : 'Select…'))}</span><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></i>`; b.disabled = s.disabled; w.classList.toggle('ro', !!s.disabled); w.classList.toggle('req', s.classList.contains('bad')); };
    s.__sync(); s.addEventListener('change', s.__sync);
    const pick = v => { if (s.value === v) return; s.value = v; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); };
    b.onclick = e => {
      e.stopPropagation(); const was = document.getElementById('sddl'); const mine = was && was.__owner === w; closeSdd(); if (mine || s.disabled) return;
      const l = document.createElement('div'); l.id = 'sddl'; l.className = 'ddl'; l.__owner = w; w.classList.add('open');
      l.innerHTML = [...s.options].map((o, i) => `<div data-i="${i}" class="${i === s.selectedIndex ? 'on' : ''}${o.disabled ? ' dis' : ''}">${esc(o.text) || '&nbsp;'}</div>`).join('');
      document.body.appendChild(l); const r = b.getBoundingClientRect(); l.style.minWidth = r.width + 'px'; l.style.left = Math.min(r.left, innerWidth - l.offsetWidth - 8) + 'px';
      const below = innerHeight - r.bottom; if (below < Math.min(260, l.offsetHeight) && r.top > below) l.style.bottom = (innerHeight - r.top + 4) + 'px'; else l.style.top = (r.bottom + 4) + 'px';
      const on = l.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
      l.onmousedown = ev => ev.preventDefault();
      l.onclick = ev => { ev.stopPropagation(); const it = ev.target.closest('[data-i]'); if (!it || it.classList.contains('dis')) return; closeSdd(); pick(s.options[+it.dataset.i].value); b.focus(); };
    };
    b.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const i = Math.max(0, Math.min(s.options.length - 1, s.selectedIndex + (e.key === 'ArrowDown' ? 1 : -1))); closeSdd(); pick(s.options[i].value); } if (e.key === 'Escape') closeSdd(); };
  });
}
document.addEventListener('click', closeSdd); window.addEventListener('resize', closeSdd); document.addEventListener('scroll', e => { if (!(e.target.closest && e.target.closest('#sddl'))) closeSdd(); }, true);
new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) enhanceSelects(document); }).observe(document.documentElement, { childList: true, subtree: true });
/* neumorphic calendar for every date box (typing the date still works) */
function closeCal() { const c = document.getElementById('gcal'); if (c) c.remove(); }
function openCal(inp) {
  closeCal(); if (inp.readOnly || inp.disabled) return;
  const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const p2 = n => String(n).padStart(2, '0'), iso = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`;
  const cur = /^\d{4}-\d\d-\d\d$/.test(inp.value) ? inp.value : '';
  let y = +(cur || today()).slice(0, 4), mo = +(cur || today()).slice(5, 7) - 1, mode = 'd';
  const c = document.createElement('div'); c.id = 'gcal'; c.className = 'gcal'; document.body.appendChild(c);
  const set = v => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); closeCal(); };
  const draw = () => {
    let body;
    if (mode === 'm') body = `<div class="gm">${MN.map((n, i) => `<span data-m="${i}" class="${i === mo ? 's' : ''}">${n.slice(0, 3)}</span>`).join('')}</div>`;
    else {
      const first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate(), prev = new Date(y, mo, 0).getDate();
      let cells = ''; for (let i = 0; i < 42; i++) {
        const d = i - first + 1; let v, cls = '';
        if (d < 1) { v = iso(mo ? y : y - 1, (mo + 11) % 12, prev + d); cls = 'o'; } else if (d > days) { v = iso(mo === 11 ? y + 1 : y, (mo + 1) % 12, d - days); cls = 'o'; } else v = iso(y, mo, d);
        if (i >= 35 && d > days && first + days <= 35) break;
        cells += `<span data-v="${v}" class="${cls} ${v === cur ? 's' : ''} ${v === today() ? 't' : ''}">${+v.slice(8)}</span>`;
      }
      body = `<div class="gg">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(x => `<i>${x}</i>`).join('')}${cells}</div>`;
    }
    c.innerHTML = `<div class="gh"><button data-n="-1">‹</button><b data-mode="1">${mode === 'm' ? y : MN[mo] + ' ' + y}</b><button data-n="1">›</button></div>${body}<div class="gf"><button data-clear="1">Clear</button><button data-today="1">Today</button></div>`;
  };
  draw();
  const r = inp.getBoundingClientRect();
  c.style.left = Math.max(8, Math.min(r.left, innerWidth - 298)) + 'px';
  if (r.bottom + c.offsetHeight + 8 > innerHeight && r.top > c.offsetHeight + 8) c.style.top = (r.top - c.offsetHeight - 6) + 'px'; else c.style.top = (r.bottom + 6) + 'px';
  c.onmousedown = e => e.preventDefault();
  c.onclick = e => {
    e.stopPropagation(); const t = e.target;
    if (t.dataset.n) { if (mode === 'm') y += +t.dataset.n; else { mo += +t.dataset.n; if (mo < 0) { mo = 11; y--; } if (mo > 11) { mo = 0; y++; } } return draw(); }
    if (t.dataset.mode) { mode = mode === 'm' ? 'd' : 'm'; return draw(); }
    if (t.dataset.m) { mo = +t.dataset.m; mode = 'd'; return draw(); }
    if (t.dataset.v) return set(t.dataset.v);
    if (t.dataset.today) return set(today());
    if (t.dataset.clear) return set('');
  };
}
document.addEventListener('click', e => {
  const inp = e.target.closest && e.target.closest('input[type=date]');
  if (inp) { e.stopPropagation(); const open = document.getElementById('gcal'); if (open && open.__for === inp) return; openCal(inp); const c = document.getElementById('gcal'); if (c) c.__for = inp; return; }
  if (!(e.target.closest && e.target.closest('#gcal'))) closeCal();
}, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Tab') closeCal(); });
window.addEventListener('resize', closeCal);
document.addEventListener('scroll', e => { if (!(e.target.closest && e.target.closest('#gcal'))) closeCal(); }, true);
document.addEventListener('keydown', e => { const inp = e.target; if (inp && inp.type === 'date' && (e.key === ' ' || (e.key === 'ArrowDown' && e.altKey))) e.preventDefault(); }, true);
function askBox(msg, o) {
  o = o || {};
  return new Promise(res => {
    const m = document.createElement('div'); m.className = 'modal askm';
    const lines = String(msg).split('\n');
    m.innerHTML = `<div class="card askc"><h3>${esc(o.title || lines[0])}</h3>${(o.title ? lines : lines.slice(1)).filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('')}
      ${o.input ? (o.pw ? `<input class="inp" type="password" id="askin" autocomplete="current-password" placeholder="${esc(o.placeholder || '')}">` : `<textarea class="inp" id="askin" rows="${o.rows || 2}" placeholder="${esc(o.placeholder || '')}"></textarea>`) : ''}
      <div class="askf"><button class="btn" id="askno">${esc(o.no || 'Cancel')}</button><button class="btn ${o.danger ? 'd' : 'p'}" id="askok">${esc(o.ok || 'OK')}</button></div></div>`;
    document.body.appendChild(m);
    const inp = m.querySelector('#askin'); (inp || m.querySelector('#askok')).focus();
    const done = v => { m.remove(); document.removeEventListener('keydown', kd, true); res(v); };
    const ok = () => { if (o.input) { const v = inp.value.trim(); if (o.required !== false && !v) { inp.classList.add('bad'); inp.focus(); return; } done(v); } else done(true); };
    const kd = e => { if (e.key === 'Escape') { e.stopPropagation(); done(o.input ? null : false); } if (e.key === 'Enter' && !(inp && e.shiftKey)) { e.preventDefault(); ok(); } };
    document.addEventListener('keydown', kd, true);
    m.querySelector('#askok').onclick = ok; m.querySelector('#askno').onclick = () => done(o.input ? null : false);
    m.onclick = e => { if (e.target === m) done(o.input ? null : false); };
  });
}
function toast(msg, cls) { $('#toast').innerHTML = ''; const d = document.createElement('div'); d.className = cls || ''; d.textContent = msg; $('#toast').appendChild(d); setTimeout(() => d.remove(), cls === 'err' ? 6000 : 2800); }
const err = e => toast(e.message || String(e), 'err');
/* ---------------- addresses: localhost:8090/green/<module>/<document>/<name> (internally routes stay "#/…") ---------------- */
const MODSLUG = { Inventory: 'inventory', Purchase: 'receiving', Manufacturing: 'manufacturing', Sales: 'delivery', Fleet: 'fleet', Reports: 'reports', Settings: 'settings' };
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function dtMod(dt) {
  const m = (typeof MODS !== 'undefined' ? MODS : []).find(x => (x.dts || []).includes(dt));
  if (m) return MODSLUG[m.k] || slug(m.k);
  const md = ME && ME.meta[dt] && ME.meta[dt].module; return md === 'Purchase' ? 'receiving' : md === 'Sales' ? 'delivery' : md ? slug(md) : 'settings';
}
function toPath(h) {
  const [pth, qy] = String(h || '#/').replace(/^#\/?/, '').split('?'); const p = pth.split('/').map(decodeURIComponent);
  const q = qy ? '?' + qy : '';
  if (!p[0]) return '/green/overview' + q;
  if (p[0] === 'm') return '/green/' + (MODSLUG[p[1]] || slug(p[1])) + q;
  if (p[0] === 'list') return `/green/${dtMod(p[1])}/${slug(p[1])}${q}`;
  if (p[0] === 'form') return `/green/${dtMod(p[1])}/${slug(p[1])}/${encodeURIComponent(p[2] || 'new')}${q}`;
  if (p[0] === 'report') return `/green/reports/${encodeURIComponent(p[1] || '')}${q}`;
  if (p[0] === 'settings') return `/green/settings${p[1] ? '/' + p[1] : ''}${q}`;
  return '/green/overview';
}
function fromPath(pathname, search) {
  const p = pathname.replace(/^\/green\/?/, '').split('/').filter(Boolean).map(decodeURIComponent), q = search || '';
  if (!p.length || p[0] === 'overview') return '#/' + q;
  const modK = Object.keys(MODSLUG).find(k => MODSLUG[k] === p[0]);
  if (p[0] === 'reports' && p[1]) return `#/report/${p[1]}${q}`;
  if (p[0] === 'settings' && p[1] && !p[2] && !Object.keys(ME ? ME.meta : {}).some(d => slug(d) === p[1])) return `#/settings/${p[1]}${q}`;
  if (p.length === 1) return modK ? `#/m/${modK}${q}` : (p[0] === 'settings' ? '#/settings' + q : '#/' + q);
  const dt = Object.keys(ME ? ME.meta : {}).find(d => slug(d) === p[1]);
  if (!dt) return modK ? `#/m/${modK}${q}` : '#/' + q;
  return p[2] ? `#/form/${encodeURIComponent(dt)}/${encodeURIComponent(p[2])}${q}` : `#/list/${encodeURIComponent(dt)}${q}`;
}
// current route in the internal "#/…" form (old #/ links and bookmarks still work and are converted)
function curRoute() {
  if (location.hash.startsWith('#/')) { const h = location.hash; if (ME) history.replaceState(null, '', toPath(h)); return h; }
  if (!location.pathname.startsWith('/green')) return '#/';
  return fromPath(location.pathname, location.search);
}
function setRoute(h) { history.replaceState(null, '', toPath(h)); }
function go(h) {
  const p = toPath(h);
  if (p !== location.pathname + location.search) history.pushState(null, '', p);
  onNav();
}
function onNav() { closeApps && closeApps(); const h = curRoute(); if (HIST[HIST.length - 1] !== h) HIST.push(h); if (HIST.length > 50) HIST.shift(); closeDD(); route(); }
window.addEventListener('popstate', onNav);
// internal links: plain click = in-app navigation; links show the real address on hover
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.target) return;
  const href = a.getAttribute('href');
  if (href.startsWith('#/')) { e.preventDefault(); go(href); }
  else if (href.startsWith('/green')) { e.preventDefault(); const u = new URL(href, location.origin); go(fromPath(u.pathname, u.search)); }
});
new MutationObserver(ms => { if (!ME) return; for (const m of ms) for (const n of m.addedNodes) if (n.querySelectorAll) [n, ...n.querySelectorAll('a[href^="#/"]')].forEach(x => { if (x.getAttribute && (x.getAttribute('href') || '').startsWith('#/')) x.setAttribute('href', toPath(x.getAttribute('href'))); }); })
  .observe(document.documentElement, { childList: true, subtree: true });

/* ---------------- format ---------------- */
const cur = () => (ME && ME.company.currency) || '';
function fmt(v, t) {
  if (v === null || v === undefined || v === '') return '';
  if (t === 'currency') return (+v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (t === 'float') return (+v).toLocaleString('en-US', { maximumFractionDigits: 3 });
  if (t === 'int') return (+v).toLocaleString('en-US');
  if (t === 'check') return +v ? '✔' : '';
  if (t === 'date' && /^\d{4}-\d\d-\d\d$/.test(v)) return fdate(v, (ME && ME.date_format) || 'DD-MM-YYYY');
  return String(v);
}
// date in the chosen format (Settings › Company › Date Format; Auto = the PC's short date)
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function fdate(v, pat) { const [y, m, d] = String(v).slice(0, 10).split('-'); return pat.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D/g, t => ({ YYYY: y, YY: y.slice(2), MMMM: MONF[+m - 1], MMM: MON3[+m - 1], MM: m, M: String(+m), DD: d, D: String(+d) })[t]); }
const meta = dt => ME.meta[dt];
const dn = dt => (ME.meta[dt] && ME.meta[dt].dname) || dt; // display name (e.g. Purchase Receipt -> Goods Receipt)
const perm = (dt, p) => ME.user.perms[dt] && ME.user.perms[dt][p] && !(ME.demo_mode && p !== 'read'); // demo is read-only
const fieldOf = (dt, f) => (meta(dt).fields.find(x => x.f === f) || { t: 'data', l: f === 'name' ? 'ID' : f === 'status' ? 'Status' : f });
const short = l => String(l || '').replace(/\s*\(.*\)/, '');
const sub = l => (String(l || '').match(/\((.*)\)/) || [, ''])[1];
const titleH = l => `${esc(short(l))}${sub(l) ? `<small class="h-sub">${esc(sub(l))}</small>` : ''}`;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 10);

// module levels: Receiving / Delivery / Fleet move together; Manufacturing needs all of them; Inventory is the base
function modCascade(g) { g('inventory').checked = true; } // Receiving, Delivery, Fleet, Manufacturing: each independent
/* ---------------- shell: topbar + left sidebar (ERPNext style) + workpage ---------------- */
const SETTINGS_LINKS = () => (ME.user.is_admin ? [['company', 'Company'], ['modules', 'Modules On / Off'], ['users', 'Users & Roles'], ['templates', 'Print Templates (Excel)'], ['backup', 'Backup'], ['demo', 'Demo Data'], ['security', 'Security & Password Reset'], ['reset', 'Reset Data'], ['recycle', 'Recycle Bin'], ['audit', 'Audit Log']] : []).concat(ME.user.network ? [['network', 'Network: LAN + World Wide']] : []).concat(ME.user.is_admin ? [['updates', 'Updates']] : []).concat([['password', 'My Password']]);
let OPEN = null, CUR = null; // expanded head, active route key
function sideLinks(m) {
  if (m.k === 'Settings') return SETTINGS_LINKS().map(([k, l]) => ({ h: '#/settings/' + k, l, key: 'settings/' + k }));
  if (m.k === 'Reports') return ME.reports.map(r => ({ h: '#/report/' + r.name, l: r.label.replace(/\s*\(.*\)/, ''), key: 'report/' + r.name }));
  const out = m.dts.filter(d => meta(d) && perm(d, 'read') && !(m.k === 'Fleet' && d === 'Customer' && ME.modules.delivery)).map(d => ({ h: '#/list/' + enc(d), l: (meta(d).label || d).replace(/\s*\(.*\)/, ''), key: 'list/' + d }));
  return out;
}
function ensureShell() {
  if ($('#side')) return;
  const u = ME.user;
  APP().innerHTML = `<header class="top"><button class="hb" id="hb" aria-label="Menu">☰</button>
   <a class="brand" href="#/"><img src="/icon.svg" alt=""><span>Green Warehouse</span></a>
   <button class="appsbtn" id="appsbtn" title="Main menu (all apps)">${appIc('Apps')}</button>
   <span class="topsp"></span><button class="bell" id="bell" title="Edit requests" hidden>🔔<b id="bellc"></b></button>
   <div class="aw" id="awbox"><input id="aw" placeholder="Search or type a command…" autocomplete="off"><div class="dd" id="awd"></div></div>
   <div class="me" id="me"><div class="av">${esc((u.full_name || u.username)[0].toUpperCase())}</div><span class="nm">${esc(u.full_name)}</span>
   <div class="menu" id="menu"><a href="#" id="appear">🎨 Appearance</a><a href="#/settings/password">Change Password</a>${u.network ? '<a href="#/settings/network">LAN / World Wide</a>' : ''}<a href="#" id="logout">Logout</a></div></div></header>
   <nav id="rib" aria-label="Menu"></nav>
   <div class="body"><aside id="side"></aside><div class="scrim" id="scrim"></div><main id="page"></main></div>`;
  $('#me').onclick = e => { e.stopPropagation(); $('#menu').classList.toggle('open'); };
  document.addEventListener('click', () => { const m = $('#menu'); if (m) m.classList.remove('open'); });
  $('#logout').onclick = async e => { e.preventDefault(); await api('POST', '/api/logout'); ME = null; renderLogin(); };
  $('#hb').onclick = () => document.body.classList.toggle('side-open');
  $('#appsbtn').onclick = e => { e.stopPropagation(); openApps(); };
  $('#bell').onclick = e => { e.stopPropagation(); openRequests(); };
  refreshBell(); clearInterval(window.__bell); window.__bell = setInterval(refreshBell, 60000);
  $('#appear').onclick = e => { e.preventDefault(); e.stopPropagation(); $('#menu').classList.remove('open'); openAppearance(); };
  $('#scrim').onclick = () => document.body.classList.remove('side-open');
  $('#side').onclick = e => {
    const h = e.target.closest('[data-head]');
    if (h) { e.preventDefault(); const k = h.dataset.head; if (OPEN === k) { OPEN = null; drawSide(); return; } OPEN = k; drawSide(); if (modOfKey(CUR) !== k) go('#/m/' + k); return; }
    if (e.target.closest('a')) document.body.classList.remove('side-open');
  };
  bindAwesome();
}
// edit requests waiting for this (authorised) user
async function refreshBell() { try { const r = await api('GET', '/api/edit-requests'); const b = $('#bell'); if (!b) return; b.hidden = !r.length; $('#bellc').textContent = r.length || ''; window.__reqs = r; } catch (e) {} }
function openRequests() {
  const old = $('#reqpop'); if (old) return old.remove();
  const r = window.__reqs || [];
  const p = document.createElement('div'); p.id = 'reqpop'; p.className = 'menu open reqpop';
  p.innerHTML = `<b>Edit requests</b>${r.length ? r.map(x => `<div class="rq"><a href="#/form/${enc(x.doctype)}/${enc(x.name)}"><b>${esc(dn(x.doctype))} ${esc(x.name)}</b></a><small>${esc(x.requested_by)} · ${esc(x.requested_at)}</small><p>${esc(x.reason)}</p>
    <div class="rqb"><button class="btn sm d" data-rj="${x.id}">Reject</button><button class="btn sm p" data-ap="${x.id}">Approve & open</button></div></div>`).join('') : '<p class="muted">Nothing waiting.</p>'}`;
  document.body.appendChild(p); const br = $('#bell').getBoundingClientRect(); p.style.top = (br.bottom + 8) + 'px'; p.style.left = Math.max(8, br.left - 140) + 'px';
  p.onclick = e => e.stopPropagation(); setTimeout(() => document.addEventListener('click', () => p.remove(), { once: true }));
  $$('[data-ap]', p).forEach(b => b.onclick = async () => { try { const d = await api('POST', `/api/edit-requests/${b.dataset.ap}/approve`); p.remove(); refreshBell(); toast(`${d.name} is open for editing`, 'ok'); go(`#/form/${enc(d.doctype || (r.find(x => x.id == b.dataset.ap) || {}).doctype)}/${enc(d.name)}`); } catch (e) { err(e); } });
  $$('[data-rj]', p).forEach(b => b.onclick = async () => { const n = await askBox('', { title: 'Reject the edit request', input: 1, required: false, placeholder: 'Note for the user (optional)', ok: 'Reject', danger: 1 }); if (n === null) return; try { await api('POST', `/api/edit-requests/${b.dataset.rj}/reject`, { note: n }); p.remove(); refreshBell(); toast('Request rejected'); } catch (e) { err(e); } });
}
// Odoo-style main menu: every app as a big tri-colour icon
function openApps() {
  if ($('#apps')) return closeApps();
  const mods = [{ k: 'Home', l: 'Overview', h: '#/' }].concat(MODS.filter(modVisible).map(m => ({ k: m.k, l: m.l, h: '#/m/' + m.k })));
  const el = document.createElement('div'); el.id = 'apps';
  el.innerHTML = `<div class="apps-in"><div class="apps-h"><b>Green Warehouse</b><small>${esc(ME.company.company_name || '')}</small></div>
    <div class="apps-grid">${mods.map((m, i) => `<a class="app" href="${m.h}" style="--i:${i}"><span class="app-ic">${appIc(m.k)}</span><span>${esc(m.l)}</span></a>`).join('')}</div></div>`;
  el.onclick = e => { if (e.target === el || e.target.closest('a.app')) closeApps(); };
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
}
function closeApps() { const el = $('#apps'); if (el) el.remove(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeApps(); });
function modOfKey(key) {
  if (!key) return null;
  if (key === 'home') return null;
  if (key.startsWith('m/')) return key.slice(2);
  if (key.startsWith('settings/')) return 'Settings';
  const mods = MODS.filter(modVisible);
  const prefer = mods.find(m => m.k === OPEN && sideLinks(m).some(l => l.key === key));
  if (prefer) return prefer.k;
  const hit = mods.find(m => m.k !== 'Reports' && sideLinks(m).some(l => l.key === key));
  return hit ? hit.k : key.startsWith('report/') ? 'Reports' : null;
}
function drawSide() {
  const side = $('#side');
  if (!side.dataset.built) {
    side.innerHTML = `<a class="head" data-key="home" href="#/"><span class="well">${appIc('Home')}</span><span>Overview</span></a>` +
      MODS.filter(modVisible).map(m => `<div class="grp" data-grp="${m.k}"><a class="head" href="#/m/${m.k}" data-head="${m.k}"><span class="well">${appIc(m.k)}</span><span>${m.l}</span><i class="chev"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6"/></svg></i></a>
       <div class="kw"><div class="kids">${sideLinks(m).map((l, i) => l.sep ? `<div class="ksep" style="--i:${i}">${l.sep}</div>` : `<a href="${l.h}" data-key="${esc(l.key)}" style="--i:${i}">${esc(l.l)}</a>`).join('')}</div></div></div>`).join('') +
      `<div class="side-foot">v${esc(ME.version)} · Green Digitize</div>`;
    side.dataset.built = 1;
  }
  const act = modOfKey(CUR);
  drawRibbon(act);
  $$('.grp', side).forEach(g => g.classList.toggle('open', g.dataset.grp === OPEN));
  $$('.head', side).forEach(h => h.classList.toggle('on', h.dataset.key === 'home' ? CUR === 'home' : h.dataset.head === act));
  $$('.kids a', side).forEach(a => a.classList.toggle('on', a.dataset.key === CUR));
}
const TILT_SEL = '.kpi,.sc,.pc,.tbpanel,.hgrid .panel,#fin .panel,#recent,.chartp,.top5,.lchart,.app-ic';
// 3D tilt of cards on hover (Appearance): random side, never more than twice the same; wide cards turn less.
// The card leaves the tilt only when the mouse leaves the place where the card was flat, so it never flickers.
(function () {
  const SEL = TILT_SEL;
  let last = 1, same = 0, act = null, box = null; const until = new WeakMap();
  const side = () => { let n = Math.random() < .5 ? -1 : 1; if (n === last) { if (++same > 2) { n = -n; same = 1; } } else same = 1; last = n; return n; };
  const can = () => document.documentElement.classList.contains('tilt3d') && !(window.matchMedia && matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches);
  const off = () => { if (!act) return; act.classList.remove('tilt-on'); until.set(act, performance.now() + 300); act = null; };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest && e.target.closest(SEL);
    if (!el || el === act || !can()) return;
    off(); box = el.getBoundingClientRect();
    if (performance.now() >= (until.get(el) || 0)) {
      el.style.setProperty('--side', side());
      el.style.setProperty('--turn', Math.min(24, Math.asin(Math.min(1, 56 / Math.max(1, el.offsetWidth / 2))) * 180 / Math.PI).toFixed(1) + 'deg');
    }
    el.classList.add('tilt-on'); act = el;
  });
  document.addEventListener('mousemove', e => { if (act && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom || !act.isConnected)) off(); }, { passive: true });
  document.addEventListener('mouseleave', off); addEventListener('scroll', off, true); addEventListener('blur', off);
})();
// ribbon menu (Appearance › Menu › Ribbon): module tabs on top, the selected module's pages as buttons below
let RIBTAB = null;
function drawRibbon(act) {
  const r = $('#rib'); if (!r) return;
  if (!document.documentElement.classList.contains('ribbon')) { r.innerHTML = ''; return; }
  const mods = MODS.filter(modVisible);
  const tab = RIBTAB || act || (CUR === 'home' ? 'home' : (mods[0] || {}).k);
  const linkIc = l => { const d = (l.key || '').startsWith('list/') ? l.key.slice(5) : ''; return d ? ic((DTI[d] || ['doc'])[0], (DTI[d] || [0, '#374151'])[1]) : (l.key || '').startsWith('report/') ? (r => ic(CATI[r] || 'chart', CATC[r] || '#2563eb'))((ME.reports.find(x => 'report/' + x.name === l.key) || {}).category) : (s => ic(s[0], s[1]))(SETI[(l.key || '').replace('settings/', '')] || ['gear', '#6b7280']); };
  const m = mods.find(x => x.k === tab);
  r.innerHTML = `<div class="rtabs"><a class="rtab${tab === 'home' ? ' on' : ''}" href="#/" data-rt="home">Overview</a>${mods.map(x => `<a class="rtab${x.k === tab ? ' on' : ''}${x.k === act ? ' cur' : ''}" href="#/m/${x.k}" data-rt="${x.k}">${esc(x.l)}</a>`).join('')}</div>
    <div class="rbar">${m ? sideLinks(m).filter(l => !l.sep).map(l => `<a class="rbtn${l.key === CUR ? ' on' : ''}" href="${l.h}" title="${esc(l.l)}"><span class="rbi">${linkIc(l)}</span><span class="rbl">${esc(l.l)}</span></a>`).join('') : `<a class="rbtn on" href="#/"><span class="rbi">${appIc('Home')}</span><span class="rbl">Overview</span></a>`}</div>`;
  $$('.rtab', r).forEach(t => t.onclick = () => { RIBTAB = null; });
  requestAnimationFrame(() => { if (r.offsetHeight) document.documentElement.style.setProperty('--ribh', r.offsetHeight + 'px'); });
}
function hashKey() {
  const p = curRoute().replace(/^#\/?/, '').split('?')[0].split('/').map(decodeURIComponent);
  if (!p[0]) return 'home';
  if (p[0] === 'list' || p[0] === 'form') return 'list/' + p[1];
  return p[0] + '/' + (p[1] || '');
}
let LAST_VIEW = null;
function shell(crumbs, body, key) {
  ensureShell();
  CUR = key || hashKey();
  const mk = modOfKey(CUR); if (mk) OPEN = mk;
  drawSide();
  const sameView = curRoute() === LAST_VIEW; const sy = window.scrollY;
  LAST_VIEW = curRoute();
  $('#page').innerHTML = `<div id="pg">${crumbs.length > 1 ? `<nav class="crumb"><button class="backbtn" id="backbtn" title="Back (the way you came)">←</button>${crumbs.map(c => c[1] ? `<a href="${c[1]}">${esc(c[0])}</a>` : `<span>${esc(c[0])}</span>`).join('<i>/</i>')}</nav>` : ''}${body}</div>`;
  if (sameView) window.scrollTo(0, sy); else window.scrollTo(0, 0);
  const bb = $('#backbtn'); if (bb) bb.onclick = () => { if (HIST.length > 1) { HIST.pop(); const t = HIST.pop(); go(t); } else go(crumbs.length > 1 && crumbs[crumbs.length - 2][1] ? crumbs[crumbs.length - 2][1] : '#/'); };
}
function bindAwesome() {
  const inp = $('#aw'), dd = $('#awd');
  const items = () => {
    const out = [];
    for (const [dt, m] of Object.entries(ME.meta)) if (!m.child && dt !== 'UoM' && perm(dt, 'read')) {
      out.push({ l: (m.label || dt).replace(/\s*\(.*\)/, ''), s: 'List', h: '#/list/' + enc(dt) });
      if (perm(dt, 'create')) out.push({ l: 'New ' + dn(dt), s: 'Create', h: '#/form/' + enc(dt) + '/new' });
    }
    for (const r of ME.reports) out.push({ l: r.label.replace(/\s*\(.*\)/, ''), s: 'Report', h: '#/report/' + r.name });
    for (const [k, l] of SETTINGS_LINKS()) out.push({ l, s: 'Settings', h: '#/settings/' + k });
    return out;
  };
  let sel = 0, res = [];
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    res = q ? items().filter(x => x.l.toLowerCase().includes(q)).slice(0, 10) : [];
    if (q && /^[a-z]{2}-\d\d-\d+$/i.test(q)) for (const [dt, m] of Object.entries(ME.meta)) if (m.series && q.toUpperCase().startsWith(m.series) && perm(dt, 'read')) res.unshift({ l: 'Open ' + q.toUpperCase(), s: dt, h: `#/form/${enc(dt)}/${enc(q.toUpperCase())}` });
    sel = 0;
    dd.innerHTML = res.map((x, i) => `<div class="${i === sel ? 'on' : ''}" data-h="${x.h}">${esc(x.l)}<small>${esc(x.s)}</small></div>`).join('');
    dd.style.display = res.length ? 'block' : 'none';
  };
  inp.oninput = draw;
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % (res.length || 1); $$('div', dd).forEach((d, i) => d.classList.toggle('on', i === sel)); }
    if (e.key === 'Enter' && res[sel]) { go(res[sel].h); inp.value = ''; dd.style.display = 'none'; inp.blur(); }
    if (e.key === 'Escape') { inp.value = ''; dd.style.display = 'none'; inp.blur(); }
  };
  dd.onmousedown = e => { const d = e.target.closest('[data-h]'); if (d) { e.preventDefault(); go(d.dataset.h); inp.value = ''; dd.style.display = 'none'; inp.blur(); } };
  inp.onblur = () => setTimeout(() => dd.style.display = 'none', 150);
  // the search box is not in the top bar any more: Ctrl+K opens it as a floating box
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); closeApps(); document.body.classList.add('aw-open'); inp.focus(); } if (e.key === 'Escape') document.body.classList.remove('aw-open'); });
  inp.addEventListener('blur', () => setTimeout(() => document.body.classList.remove('aw-open'), 200));
}
const MARQ = `<div class="marq"><div><span>ألا بذكر الله تطمئن القلوب</span>|<span>سبحان الله وبحمده سبحان الله العظيم</span>|<span>يا أيها الذين آمنوا صلوا عليه وسلموا تسليما</span>|<span>اللهم صل على محمد وعلى آل محمد</span></div></div>`;
const CREDIT = () => `<div class="credit"><span>greendigitize@gmail.com by HAFIZ SAQIB · v${esc(ME.version)}</span><span>Made with 💝 from Pakistan</span></div>`;

/* ---------------- login ---------------- */
function renderLogin() {
  APP().innerHTML = `<div class="login"><form class="lcard" id="lf"><img src="/icon.svg" width="44"><h1>Green Warehouse Management</h1><p>Inventory · Manufacturing · Fleet</p>
  <div class="fld"><label>Username</label><input class="inp" name="username" autocomplete="username" autofocus></div>
  <div class="fld"><label>Password</label><input class="inp" type="password" name="password" autocomplete="current-password"></div>
  <button class="btn p" style="width:100%;justify-content:center;padding:10px">Login</button>
  <p style="text-align:center;margin:12px 0 0"><a href="#" id="fgpw" style="font-size:13px">Forgot password?</a></p></form></div>`;
  $('#fgpw').onclick = e => { e.preventDefault(); openForgot(); };
  $('#lf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api('POST', '/api/login', { username: f.get('username'), password: f.get('password') }); await boot(); } catch (x) { err(x); }
  };
}

/* ---------------- appearance: top bar colour, theme light / dark / auto, selected head colour (per user) ---------------- */
const UI_DEF = { topbar: '', theme: 'light', accent: '#00B050', layout: 'left', tilt: 1 };
const darkMQ = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function hexLum(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 1; const n = parseInt(m[1], 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
function shade(h, p) { const n = parseInt(h.slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v * (1 + p)))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
function applyUI(p) {
  p = Object.assign({}, UI_DEF, p || {});
  const dark = p.theme === 'dark' || (p.theme === 'auto' && darkMQ && darkMQ.matches);
  document.documentElement.classList.toggle('dark', !!dark);
  const st = document.documentElement.style;
  st.setProperty('--ac', p.accent || UI_DEF.accent); st.setProperty('--acd', shade(p.accent || UI_DEF.accent, -.15));
  document.documentElement.classList.toggle('ribbon', p.layout === 'ribbon');
  document.documentElement.classList.toggle('tilt3d', p.tilt !== 0 && p.tilt !== false);
  if ($('#rib')) drawSide();
  if (p.topbar) { st.setProperty('--topbar', p.topbar); st.setProperty('--topfg', hexLum(p.topbar) > .45 ? '#12243a' : '#ffffff'); document.documentElement.classList.add('tb-color'); }
  else { st.removeProperty('--topbar'); st.removeProperty('--topfg'); document.documentElement.classList.remove('tb-color'); }
}
if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener('change', () => ME && applyUI(ME.ui));
try { applyUI(JSON.parse(localStorage.getItem('gw-ui') || 'null')); } catch (e) {}
function openAppearance() {
  const p = Object.assign({}, UI_DEF, ME.ui || {});
  const sw = (k, list) => list.map(c => `<button class="swc${(p[k] || '') === c ? ' on' : ''}" data-k="${k}" data-c="${c}" style="--c:${c || 'var(--sf)'}" title="${c || 'Default'}">${c ? '' : 'A'}</button>`).join('');
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'apm';
  m.innerHTML = `<div class="card apcard"><h3>Appearance</h3><p class="muted">Only for your login. Saved on the server, so it follows you to every device.</p>
    <div class="aprow"><b>Theme</b><div class="seg">${['light', 'dark', 'auto'].map(t => `<button data-theme="${t}" class="${p.theme === t ? 'on' : ''}">${{ light: '☀ Light', dark: '🌙 Dark', auto: '🖥 Auto (system)' }[t]}</button>`).join('')}</div></div>
    <div class="aprow"><b>Menu</b><div class="seg">${[['left', '▤ Left panel'], ['ribbon', '▭ Ribbon (top)']].map(([v, l]) => `<button data-layout="${v}" class="${p.layout === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="aprow"><b>3D tilt of cards</b><div class="seg">${[[1, 'On'], [0, 'Off']].map(([v, l]) => `<button data-tilt="${v}" class="${(p.tilt ? 1 : 0) === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="aprow"><b>Top bar colour</b><div class="sws">${sw('topbar', ['', '#00B050', '#0f7a39', '#2787df', '#1e3a5f', '#6d28d9', '#ef8412', '#d7353d', '#12243a'])}<label class="swp">Custom <input type="color" data-pick="topbar" value="${p.topbar || '#00B050'}"></label></div></div>
    <div class="aprow"><b>Selected menu colour</b><div class="sws">${sw('accent', ['#00B050', '#0f7a39', '#16a9a5', '#2787df', '#6d28d9', '#ef8412', '#d7353d', '#12243a'])}<label class="swp">Custom <input type="color" data-pick="accent" value="${p.accent}"></label></div></div>
    <div class="apfoot"><button class="btn" id="ap-reset">Reset to default</button><span style="flex:1"></span><button class="btn" id="ap-x">Cancel</button><button class="btn p" id="ap-save">Save</button></div></div>`;
  document.body.appendChild(m);
  const keep = Object.assign({}, ME.ui || {});
  const redraw = () => { applyUI(p); $$('#apm [data-theme]').forEach(b => b.classList.toggle('on', b.dataset.theme === p.theme)); $$('#apm [data-layout]').forEach(b => b.classList.toggle('on', b.dataset.layout === p.layout)); $$('#apm [data-tilt]').forEach(b => b.classList.toggle('on', +b.dataset.tilt === (p.tilt ? 1 : 0))); $$('#apm .swc').forEach(b => b.classList.toggle('on', (p[b.dataset.k] || '') === b.dataset.c)); };
  $$('#apm [data-theme]').forEach(b => b.onclick = () => { p.theme = b.dataset.theme; redraw(); });
  $$('#apm [data-layout]').forEach(b => b.onclick = () => { p.layout = b.dataset.layout; redraw(); });
  $$('#apm [data-tilt]').forEach(b => b.onclick = () => { p.tilt = +b.dataset.tilt; redraw(); });
  $$('#apm .swc').forEach(b => b.onclick = () => { p[b.dataset.k] = b.dataset.c; redraw(); });
  $$('#apm [data-pick]').forEach(i => i.oninput = () => { p[i.dataset.pick] = i.value; redraw(); });
  $('#ap-reset').onclick = () => { Object.assign(p, UI_DEF); redraw(); };
  const close = () => m.remove();
  $('#ap-x').onclick = () => { applyUI(keep); close(); };
  m.onclick = e => { if (e.target === m) { applyUI(keep); close(); } };
  $('#ap-save').onclick = async () => { try { ME.ui = await api('PUT', '/api/ui', p); localStorage.setItem('gw-ui', JSON.stringify(ME.ui)); applyUI(ME.ui); toast('Appearance saved', 'ok'); close(); } catch (x) { err(x); } };
}

// Country box (required with e-mail and mobile)
let CTRY = null;
const countries = async () => CTRY || (CTRY = await api('GET', '/api/countries').catch(() => ({ list: [], guess: '' })));
const ctryOpts = (L, v) => `<option value="">Select country…</option>` + L.list.map(([n, c]) => `<option value="${esc(n)}" ${n === v ? 'selected' : ''}>${esc(n)}${c ? ' (' + c + ')' : ''}</option>`).join('');
const ctryFromMobile = (L, m) => { const p = String(m || '').replace(/[\s()-]/g, '').replace(/^00/, '+'); if (!p.startsWith('+')) return ''; const hit = L.list.filter(([, c]) => c && p.startsWith(c)).sort((x, y) => y[1].length - x[1].length)[0]; return hit ? hit[0] : ''; };
const REQ_HINT = '<p class="muted" style="font-size:12.5px;margin:2px 0 10px">Country, e-mail and mobile are required for password reset and support from Green Digitize.</p>';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, EMAIL_HINT = 'Enter a valid e-mail (name@example.com).';
/* ---------------- forgot password: Green Keygen (only on the computer where the software runs) ---------------- */
function openForgot() {
  if ($('#recm')) return;
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'recm';
  m.innerHTML = `<form class="lcard fgcard" id="fgf" autocomplete="off"><h1 style="font-size:19px;margin-top:0">🔑 Reset Password</h1>
    <div id="fs0"><p class="muted" id="fgmsg">Loading…</p></div>
    <div id="fs1" style="display:none"><div class="fgcols"><div>
      <div class="grid2"><div class="fld"><label>Machine ID</label><div class="mid"><code id="fgmid">…</code></div></div><div class="fld"><label>Licence ID</label><div class="mid"><code id="fglic">…</code></div></div></div>
      <div class="fld"><label>Your e-mail</label><input class="inp" id="fgem" type="email" placeholder="name@example.com"></div>
      <div class="fld"><label>Your mobile</label><input class="inp" id="fgmo" inputmode="tel" placeholder="+966 5x xxx xxxx"></div>
      <p><button type="button" class="btn p" id="fgmake" style="width:100%;justify-content:center">1 · Make code</button></p></div><div>
      <div id="fgreq" style="display:none"><div class="fld"><label>Request code – send it to <b id="fgto"></b></label><textarea class="inp" id="fgcode" rows="3" readonly style="font-family:monospace;font-size:12px;word-break:break-all"></textarea></div>
        <p style="display:flex;gap:8px"><button type="button" class="btn" id="fgcopy">⧉ Copy</button><a class="btn" id="fgmail">✉ Open e-mail</a></p>
        <p class="muted" style="font-size:12.5px" id="fgsub"></p></div>
      <div class="fld"><label>2 · Key from Green Digitize (GKEY1…)</label><textarea class="inp" id="fgkey" rows="3" placeholder="Paste the key here" style="font-family:monospace;font-size:12px;word-break:break-all"></textarea></div></div></div>
      <div class="fgfoot"><button class="btn p" style="flex:1;justify-content:center">3 · Check key</button><button type="button" class="btn fgx">Cancel</button></div></div>
    <div id="fs2" style="display:none"><div class="fld"><label>Admin user</label><select class="inp" id="ruser"></select></div>
      <div class="fld"><label>New Password</label><input class="inp" type="password" id="rnew" autocomplete="new-password"></div>
      <div class="fld"><label>Confirm Password</label><input class="inp" type="password" id="rcon" autocomplete="new-password"></div>
      <div style="display:flex;gap:8px"><button class="btn p" style="flex:1;justify-content:center">Save New Password</button><button type="button" class="btn fgx">Cancel</button></div></div>
    <p class="muted fgx0" style="text-align:right;margin:10px 0 0"><button type="button" class="btn sm fgx" id="fgclose" style="display:none">Close</button></p></form>`;
  document.body.appendChild(m);
  let tok = null, info = null;
  const close = () => m.remove();
  $$('.fgx', m).forEach(b => b.onclick = close); m.onclick = e => { if (e.target === m) close(); };
  api('GET', '/api/reset/info').then(r => {
    info = r; $('#fs0').style.display = 'none'; $('#fs1').style.display = '';
    $('#fgmid').textContent = r.machine_id; $('#fglic').textContent = r.licence_id; $('#fgto').textContent = r.to;
    $('#fgsub').innerHTML = `Subject: <b>${esc(r.subject)}</b>. Green Digitize sends back a key; paste it below.`;
    $('#fgem').value = r.email || ''; $('#fgmo').value = r.mobile || '';
    (r.email ? (r.mobile ? $('#fgmake') : $('#fgmo')) : $('#fgem')).focus();
  }).catch(x => { $('#fgmsg').innerHTML = esc(x.message || 'Not available'); $('#fgclose').style.display = ''; });
  $('#fgmake').onclick = async () => {
    try {
      const r = await api('POST', '/api/reset/request', { email: $('#fgem').value, mobile: $('#fgmo').value });
      $('#fgcode').value = r.code; $('#fgreq').style.display = ''; setTimeout(() => $('#fgreq').scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 30);
      $('#fgmail').href = `mailto:${info.to}?subject=${encodeURIComponent(info.subject)}&body=${encodeURIComponent('Request code:\n' + r.code + '\n\nE-mail: ' + $('#fgem').value + '\nMobile: ' + $('#fgmo').value)}`;
      toast('Code made. Copy it and e-mail it to Green Digitize.', 'ok');
    } catch (x) { err(x); }
  };
  $('#fgcopy').onclick = () => { const t = $('#fgcode'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.resolve(document.execCommand('copy'))).then(() => toast('Code copied', 'ok')); };
  $('#fgf').onsubmit = async e => {
    e.preventDefault();
    try {
      if (!tok) {
        const r = await api('POST', '/api/reset/check', { key: $('#fgkey').value });
        tok = r.token; $('#ruser').innerHTML = r.users.map(u => `<option value="${esc(u.name)}">${esc(u.name)}${u.full_name ? ' · ' + esc(u.full_name) : ''}</option>`).join('');
        $('#fs1').style.display = 'none'; $('#fs2').style.display = ''; m.scrollTop = 0; $('#rnew').focus();
      } else {
        await api('POST', '/api/reset/save', { token: tok, username: $('#ruser').value, new_password: $('#rnew').value, confirm: $('#rcon').value });
        toast('Password changed. Login with the new password.', 'ok'); close();
      }
    } catch (x) { err(x); }
  };
}

/* ---------------- home (KPI cards) ---------------- */
const MODKEY = { Purchase: 'purchase', Manufacturing: 'manufacturing', Sales: 'delivery', Fleet: 'fleet' };
function modVisible(m) {
  if (m.k === 'Reports') return ME.reports.length > 0;
  if (m.k === 'Settings') return true;
  if (MODKEY[m.k] && ME.modules && !+ME.modules[MODKEY[m.k]]) return false; // module level off → head hidden
  return m.dts.some(d => meta(d) && perm(d, 'read'));
}
const KIC = { prod: 'factory', del: 'deliver', exp: 'oil', stock: 'box' };
function kpiCard(k) {
  // neumorphic KPI: icon well + label, big centred value, change line
  const r = String(k.rl || ''), isChg = /^[+-]|^0%$/.test(r) && k.chg !== false;
  const up = r.startsWith('+'), down = r.startsWith('-');
  const good = k.bad ? down : up, cls = up || down ? (good ? 'up' : 'bad') : '';
  return `<a class="kpi" href="${k.h}"><div class="kpi-top"><span class="kwell">${ic(k.i, k.c)}</span><span class="kl">${esc(k.l)}</span></div>
   <div class="kv"><b>${esc(k.v)}</b>${k.u ? `<em>${esc(k.u)}</em>` : ''}</div>
   <div class="kch">${isChg ? `<span class="chg ${cls}">${up ? '↑' : down ? '↓' : '→'} ${esc(r)}</span><span>vs last month</span>` : `<span class="chg share" style="color:${k.c}">${esc(r)}</span><span>share</span>`}</div>
   <div class="kf"><span>${esc(k.f)}</span><b>${esc(k.fv)}</b></div></a>`;
}
function lineChart(s, width, height) {
  const W = Math.max(300, Math.round(width)), H = Math.max(230, Math.min(420, Math.round(height || 230))), L = 52, B = 26, T = 12, n = s.months.length;
  const mx = Math.max(1, ...s.series.flatMap(x => x.data)); const nice = Math.pow(10, Math.floor(Math.log10(mx))); const top = Math.ceil(mx / nice) * nice;
  const X = i => L + (W - L - 16) * (n === 1 ? .5 : i / (n - 1)), Y = v => T + (H - B - T) * (1 - v / top);
  let g = '';
  for (let i = 0; i <= 4; i++) { const y = T + (H - B - T) * i / 4; g += `<line x1="${L}" x2="${W - 8}" y1="${y}" y2="${y}" class="gl"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${fmt(top * (1 - i / 4), 'float')}</text>`; }
  s.months.forEach((m, i) => g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${new Date(m + '-01').toLocaleString('en', { month: 'short' })}</text>`);
  const path = d => d.map((v, i) => { if (!i) return `M${X(0)},${Y(v)}`; const x0 = X(i - 1), x1 = X(i), cx = (x0 + x1) / 2; return `C${cx},${Y(d[i - 1])} ${cx},${Y(v)} ${x1},${Y(v)}`; }).join('');
  s.series.forEach(se => {
    const p = path(se.data);
    g += `<path d="${p}L${X(n - 1)},${Y(0)}L${X(0)},${Y(0)}Z" fill="${se.c}" opacity=".08"/><path d="${p}" fill="none" stroke="${se.c}" stroke-width="2.6" stroke-linecap="round"/>`;
    se.data.forEach((v, i) => g += `<circle cx="${X(i)}" cy="${Y(v)}" r="3.6" fill="var(--sf)" stroke="${se.c}" stroke-width="2"><title>${esc(se.l)} ${s.months[i]}: ${fmt(v, 'float')}</title></circle>`);
  });
  return `<div class="panel-h"><div><b>${esc(s.series.map(x => x.l).join(' · '))}</b><small>Last 6 months · ${esc(s.unit)}</small></div><div class="legend">${s.series.map(x => `<span><i style="background:${x.c}"></i>${esc(x.l)}</span>`).join('')}</div></div>
    <div class="lbox"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="bars line">${g}</svg></div>`;
}
function chartSvg(c, width, height) {
  const ser = c.series || [];
  if (!ser.length) return '';
  // drawn at the real pixel width so text never stretches
  const W = Math.max(300, Math.round(width || 640)), H = Math.max(190, Math.round(height || 220)), L = 46, B = 26, n = c.months.length;
  const mx = Math.max(1, ...ser.flatMap(x => x.data)); const nice = Math.pow(10, Math.floor(Math.log10(mx))); const top = Math.ceil(mx / nice) * nice;
  const gw = (W - L - 8) / n, bw = Math.min(22, (gw - 14) / ser.length);
  let g = '';
  for (let i = 0; i <= 4; i++) { const y = 8 + (H - B - 8) * i / 4; g += `<line x1="${L}" x2="${W - 4}" y1="${y}" y2="${y}" stroke="#f1f2f4"/><text x="${L - 8}" y="${y + 4}" text-anchor="end">${fmt(top * (1 - i / 4), 'float')}</text>`; }
  c.months.forEach((m, i) => {
    const x0 = L + gw * i + (gw - bw * ser.length - 4 * (ser.length - 1)) / 2;
    ser.forEach((s2, j) => { const v = s2.data[i]; const h = (H - B - 8) * v / top; g += `<rect x="${x0 + j * (bw + 4)}" y="${H - B - h}" width="${bw}" height="${Math.max(h, 0)}" rx="3" fill="${s2.c}"><title>${s2.l} ${m}: ${fmt(v, 'float')}</title></rect>`; });
    g += `<text x="${L + gw * i + gw / 2}" y="${H - 6}" text-anchor="middle">${new Date(m + '-01').toLocaleString('en', { month: 'short' })}</text>`;
  });
  const exp = c.expense ? c.expense.reduce((a, b) => a + b, 0) : null;
  return `<div class="panel chartp"><div class="panel-h"><div><b>${esc(c.title)}</b><small>Last 6 months · base unit</small></div><div class="legend">${ser.map(x => `<span><i style="background:${x.c}"></i>${x.l}</span>`).join('')}</div></div>
    <div class="chart-wrap${c.expense ? '' : ' solo'}"><div class="bx"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="bars">${g}</svg></div>
    ${c.expense ? `<div class="mini"><small>Fleet expenses · 6 months</small><b>${fmt(exp, 'currency')} <em>${esc(cur())}</em></b>${spark(c.expense)}<div class="mm">${c.months.map((m, i) => `<span>${new Date(m + '-01').toLocaleString('en', { month: 'short' })}<b>${fmt(c.expense[i], 'int')}</b></span>`).join('')}</div></div>` : ''}</div></div>`;
}
function spark(a) {
  const mx = Math.max(1, ...a), W = 220, H = 46;
  const pts = a.map((v, i) => `${(W * i / (a.length - 1)).toFixed(1)},${(H - 4 - (H - 8) * v / mx).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="spark"><polyline points="${pts}" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><polyline points="0,${H} ${pts} ${W},${H}" fill="rgba(245,158,11,.08)" stroke="none"/></svg>`;
}
// stock by warehouse (replaces the trial balance card; the trial balance stays in Reports)
function whPanel(rows, prices, st) {
  const TC = { 'Raw Material': '#3b82f6', Production: '#f59e0b', 'Finished Goods': '#10b981', Recycle: '#8b5cf6', Scrap: '#ef4444', 'Scrap / Recycle': '#ef4444' };
  const val = r => prices ? r.val : r.q;
  const top = rows.slice(0, 7), mx = Math.max(1, ...top.map(r => Math.abs(val(r))));
  return `<a class="panel tbpanel" href="#/report/warehouse_summary"><div class="panel-h"><div><b>Stock by Warehouse</b><small>${prices ? 'Stock value' : 'Quantity in base unit'} · today</small></div><span class="lnk" style="font-size:12.5px">Open ›</span></div>
   <div class="tbrows">${top.length ? top.map(r => `<div class="tbr"><span title="${esc(r.t)}">${esc(r.w)}</span><div class="tbb"><i style="width:${(Math.abs(val(r)) / mx * 100).toFixed(1)}%;background:${TC[r.t] || '#6366f1'}"></i></div><b>${fmt(val(r), prices ? 'currency' : 'float')}</b></div>`).join('') : '<div class="empty">No stock yet — it appears here after the first receipt or opening stock.</div>'}</div>
   <div class="tbk"><div><small>${prices ? 'Stock value' : 'Total quantity'}</small><b>${prices ? fmt(st.value, 'currency') : fmt(st.fg + st.rm + st.scrap, 'float')}</b></div><div><small>Re-order alerts</small><b class="${st.reorder ? 'neg' : ''}">${fmt(st.reorder, 'int')}</b></div><div><small>Warehouses</small><b>${st.warehouses}</b></div></div></a>`;
}
async function renderHome() {
  const u = ME.user;
  const quick = [['Purchase Receipt', 'cart'], ['Production Order', 'factory'], ['Delivery Order', 'deliver'], ['Fleet Expense', 'oil']].filter(([d]) => meta(d) && perm(d, 'create'));
  shell([['Home']], `${MARQ}<div class="ph"><div><h1>Assalam o Alaikum, ${esc(u.full_name)}</h1><p>${esc(ME.company.company_name)} · ${fmt(today(), 'date')}</p></div>
   <div class="acts">${quick.map(([d, i]) => `<a class="btn sm" href="#/form/${enc(d)}/new">${ic(i, 'currentColor')}${esc(dn(d))}</a>`).join('')}</div></div>
   <div id="demo-note"></div><div id="alerts"></div><div class="hgrid"><div id="chart"></div><div id="tbp"></div></div>
   <div class="kpis" id="kpis">${'<div class="kpi sk"></div>'.repeat(4)}</div><div class="fgrid" id="fin"></div>
   <div class="panel" id="recent"><div class="panel-h"><div><b>Recent Activity</b><small>Latest documents</small></div></div><div class="empty">Loading…</div></div>${CREDIT()}`, 'home');
  try {
    const d = await api('GET', '/api/dashboard');
    if (ME.user.is_admin) api('GET', '/api/update-check').then(u => { if (u.update) $('#demo-note').insertAdjacentHTML('afterbegin', `<div class="notice" style="border-left-color:#16a34a"><span>⬆ <b>New version ${esc(u.latest)}</b> is available (you have ${esc(u.current)}). Download, run setup on the same folder – data stays.</span><a class="btn sm p" href="${esc(u.url)}" target="_blank">Download update</a></div>`); }).catch(() => {});
    if (d.demo) $('#demo-note').innerHTML = d.demo.loaded
      ? `<div class="notice"><span>🧪 <b>Demo mode (read-only)</b> — company "${esc(d.demo.info.company || '')}". Explore every screen and report. To start real work remove the demo; setup then opens for your own company.</span><a class="btn sm" href="#/settings/demo">Remove demo</a></div>`
      : (!d.demo.total_transactions ? `<div class="notice"><span>👋 <b>New company.</b> Want to explore with sample data first? Choose the company and load demo data — remove it later from Settings.</span><a class="btn sm p" href="#/settings/demo">Load demo data</a></div>` : '');
    // two passes: lay the panel out, measure the free box, then draw the bars at exactly that pixel size (no stretched text)
    const drawChart = () => { const el = $('#chart'); if (!el || !d.chart) return; const tb = $('#tbp'); el.style.height = ''; el.innerHTML = chartSvg(d.chart, 300, 190); const wr = $('#chart .chart-wrap'); if (!wr) return; const mi = $('#chart .mini'); const side = mi && mi.getBoundingClientRect().top < wr.getBoundingClientRect().top + 40 ? mi.getBoundingClientRect().width : 0; el.innerHTML = chartSvg(d.chart, wr.getBoundingClientRect().width - side - 16, Math.min(300, wr.getBoundingClientRect().height - 16)); };
    clearTimeout(window.__rc); window.onresize = () => { clearTimeout(window.__rc); window.__rc = setTimeout(drawChart, 150); };
    // rent (donut) sits beside the chart; stock by warehouse goes to the row below (falls back when there is no rent)
    const rentHtml = d.rent && (d.rent.received || d.rent.pending || d.rent.draft) ? (`<div class="panel"><div class="panel-h"><div><b>Rent from Deliveries</b><small>received · pending · not verified</small></div></div><div class="donut">${donutSvg([[d.rent.received, '#00B050'], [d.rent.pending, '#f59e0b'], [d.rent.draft, '#94a3b8']])}
      <div class="dl">${[['Received', d.rent.received, '#00B050'], ['Pending (to receive)', d.rent.pending, '#f59e0b'], ['Not verified yet', d.rent.draft, '#94a3b8']].map(([l, v, c]) => `<div><i style="background:${c}"></i><span>${l}</span><b>${fmt(v, 'currency')}</b></div>`).join('')}</div></div></div>`) : '';
    const whHtml = d.by_wh && d.stock ? whPanel(d.by_wh, d.prices, d.stock) : '';
    if (rentHtml) $('#tbp').innerHTML = rentHtml; else if (whHtml) $('#tbp').innerHTML = whHtml; else $('#tbp').remove();
    if (!d.chart || !d.chart.series.length) $('#chart').remove(); else drawChart(); // after the side panel is in place
    if ((d.alerts || []).length) $('#alerts').innerHTML = d.alerts.map(x => `<a class="alert ${x.k}" href="${x.h}"><span>${x.k === 'warn' ? '⚠' : 'ℹ'}</span><span>${esc(x.t)}</span><i>Open ›</i></a>`).join('');
    const fin = [];
    if (whHtml && rentHtml) fin.push(whHtml);
    if (d.top_due) fin.push(`<div class="panel"><div class="panel-h"><div><b>Top 5 Customers · Rent Due</b><small>still to receive</small></div><a class="lnk" href="#/report/party_balances" style="font-size:13px">Open ›</a></div>${d.top_due.length ? `<div class="t5">${d.top_due.map((x, i) => `<a class="t5r" href="#/form/Customer/${enc(x.c)}"><span class="t5n">${i + 1}</span><span class="t5t"><b>${esc(x.c)}</b><small>${x.n} entr${x.n > 1 ? 'ies' : 'y'}</small></span><span class="t5v">${fmt(x.v, 'currency')}</span></a>`).join('')}</div>` : '<div class="empty">Nothing due 👍</div>'}</div>`);
    if (d.last_do) fin.push(`<div class="panel"><div class="panel-h"><div><b>Last Deliveries</b><small>status of the latest trips</small></div><a class="lnk" href="#/list/Delivery%20Order" style="font-size:13px">Open ›</a></div>${d.last_do.length ? `<div class="t5 ld">${d.last_do.map(x => `<a class="t5r" href="#/form/Delivery%20Order/${enc(x.name)}"><span class="t5t"><b>${esc(x.customer || '')}</b><small>${esc(x.name)} · ${fmt(x.posting_date, 'date')}${x.fleet ? ' · ' + esc(x.fleet) : ''}</small></span><span class="badge ${x.docstatus == 0 ? 'Draft' : esc(x.ds || 'Pending')}">${x.docstatus == 0 ? 'Draft' : esc(x.ds || 'Pending')}</span></a>`).join('')}</div>` : '<div class="empty">No deliveries yet</div>'}</div>`);
    if (fin.length) $('#fin').innerHTML = fin.join(''); else $('#fin').remove();
    const chg = (a, b) => b ? Math.round((a - b) / b * 100) : (a ? 100 : 0);
    const sgn = n => (n > 0 ? '+' : '') + n + '%';
    const K = [], st = d.stock;
    const card = {
      prod: () => d.production && { i: 'factory', c: '#10b981', l: 'Production this month', v: fmt(d.production.cur, 'float'), u: 'base', ring: chg(d.production.cur, d.production.prev), rl: sgn(chg(d.production.cur, d.production.prev)), f: 'Scrap to recycle', fv: fmt(d.production.scrap, 'float'), h: '#/report/production' },
      rec: () => d.receipts && { i: 'cart', c: '#3b82f6', l: 'Goods received this month', v: fmt(d.receipts.cur, 'int'), u: 'receipts', ring: chg(d.receipts.cur, d.receipts.prev), rl: sgn(chg(d.receipts.cur, d.receipts.prev)), f: 'Quantity received (base)', fv: fmt(d.receipts.qty, 'float'), h: '#/list/Purchase%20Receipt' },
      del: () => d.deliveries && { i: 'deliver', c: '#06b6d4', l: 'Deliveries this month', v: fmt(d.deliveries.cur, 'int'), u: 'trips', ring: chg(d.deliveries.cur, d.deliveries.prev), rl: sgn(chg(d.deliveries.cur, d.deliveries.prev)), f: 'Not delivered yet', fv: d.deliveries.pending, h: '#/list/Delivery%20Order' },
      exp: () => d.fleet_exp && { bad: 1, i: 'oil', c: '#f59e0b', l: 'Fleet expenses this month', v: fmt(d.fleet_exp.cur, 'currency'), u: cur(), ring: chg(d.fleet_exp.cur, d.fleet_exp.prev), rl: sgn(chg(d.fleet_exp.cur, d.fleet_exp.prev)), f: 'Waiting approval', fv: d.fleet_exp.pending, h: '#/report/fleet_expenses' },
      fg: () => st && (() => { const tot = st.fg + st.rm; const sh = tot ? Math.round(st.fg / tot * 100) : 0; return { chg: false, i: 'box', c: '#6366f1', l: 'Finished goods stock', v: fmt(st.fg, 'float'), u: 'base', ring: sh, rl: sh + '%', f: 'Raw material stock', fv: fmt(st.rm, 'float'), h: '#/report/stock_balance' }; })(),
      stock: () => st && (d.prices
        ? { chg: false, i: 'money', c: '#6366f1', l: 'Stock value', v: fmt(st.value, 'currency'), u: cur(), ring: st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0, rl: (st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0) + '%', f: 'Items in stock', fv: `${st.in_stock} / ${st.total_items}`, h: '#/report/stock_balance' }
        : { chg: false, i: 'box', c: '#6366f1', l: 'Items in stock', v: fmt(st.in_stock, 'int'), u: 'of ' + st.total_items, ring: st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0, rl: (st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0) + '%', f: 'Total quantity (base)', fv: fmt(st.fg + st.rm + st.scrap, 'float'), h: '#/report/stock_balance' }),
      items: () => st && { chg: false, i: 'box', c: '#10b981', l: 'Items in stock', v: fmt(st.in_stock, 'int'), u: 'of ' + st.total_items, ring: st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0, rl: (st.total_items ? Math.round(st.in_stock / st.total_items * 100) : 0) + '%', f: 'Total quantity (base)', fv: fmt(st.fg + st.rm + st.scrap, 'float'), h: '#/report/stock_balance' },
      reorder: () => st && { chg: false, bad: 1, i: 'box', c: '#ef4444', l: 'Re-order alerts', v: fmt(st.reorder, 'int'), u: 'items', ring: st.in_stock ? Math.round(st.reorder / st.in_stock * 100) : 0, rl: (st.in_stock ? Math.round(st.reorder / st.in_stock * 100) : 0) + '%', f: 'Below re-order level', fv: st.reorder, h: '#/report/reorder' },
      tr: () => d.transfers && { i: 'box', c: '#f59e0b', l: 'Stock transfers this month', v: fmt(d.transfers.cur, 'int'), u: 'transfers', ring: chg(d.transfers.cur, d.transfers.prev), rl: sgn(chg(d.transfers.cur, d.transfers.prev)), f: 'Stock adjustments', fv: d.transfers.adjust, h: '#/list/Stock%20Transfer' },
    };
    // cards follow the module level: 1 Inventory · 2 Receiving + Delivery + Fleet · 3 Manufacturing
    // cards follow the modules that are on; stock cards fill the row up to 4
    const md = d.mods || {}, plan = [];
    if (md.manufacturing) plan.push('prod'); if (md.purchase) plan.push('rec'); if (md.delivery) plan.push('del'); if (md.fleet) plan.push('exp');
    for (const k of [md.manufacturing ? 'fg' : (d.prices ? 'stock' : 'items'), 'reorder', 'tr', d.prices ? 'stock' : 'items', 'fg']) if (plan.length < 4 && !plan.includes(k)) plan.push(k);
    for (const k of plan) { const x = card[k](); if (x) K.push(x); }
    $('#kpis').innerHTML = K.map(kpiCard).join('');
    if (!K.length) $('#kpis').remove();
    const r = d.recent || [];
    $('#recent').innerHTML = `<div class="panel-h"><div><b>Recent Activity</b><small>Latest documents you can see</small></div></div>` + (r.length ? `<div class="tscroll flat"><table class="tbl resp"><thead><tr><th>Document</th><th>Type</th><th>Party / Fleet</th><th>Date</th><th>Status</th><th class="n">Value</th></tr></thead><tbody>
      ${r.map(x => `<tr class="click" data-h="#/form/${enc(x.doctype)}/${enc(x.name)}"><td data-l="Document" class="lnk">${esc(x.name)}</td><td data-l="Type">${esc(dn(x.doctype))}</td><td data-l="Party">${esc(x.party || '')}</td><td data-l="Date">${fmt(x.posting_date, 'date')}</td><td data-l="Status"><span class="badge ${esc(x.status)}">${esc(x.status)}</span></td><td data-l="Value" class="n">${x.value ? fmt(x.value, 'currency') : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No activity yet.</div>');
    $$('#recent tr.click').forEach(tr => tr.onclick = () => go(tr.dataset.h));
  } catch (e) { const k = $('#kpis'); if (k) k.remove(); }
}
function shade(hex) { return hex; }
function donutSvg(parts) {
  const tot = parts.reduce((s, p) => s + (+p[0] || 0), 0); const R = 52, C = 2 * Math.PI * R; let off = 0;
  const segs = tot ? parts.filter(p => +p[0] > 0).map(([v, c]) => { const l = v / tot * C; const s = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${c}" stroke-width="20" stroke-dasharray="${l} ${C - l}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += l; return s; }).join('') : '';
  const pct = tot ? Math.round((+parts[0][0] || 0) / tot * 100) : 0;
  return `<svg viewBox="0 0 140 140" class="dn"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--bd,#e5e7eb)" stroke-width="20"/>${segs}<text x="70" y="68" text-anchor="middle" font-size="22" font-weight="700" fill="currentColor">${pct}%</text><text x="70" y="86" text-anchor="middle" font-size="10" fill="#6b7280">received</text></svg>`;
}

/* ---------------- module workspace ---------------- */
async function renderModule(k) {
  if (k === 'Reports') return renderReports();
  if (k === 'Settings') return go('#/settings/' + SETTINGS_LINKS()[0][0]);
  const m = MODS.find(x => x.k === k); if (!m) return go('#/');
  const dts = m.dts.filter(d => meta(d) && perm(d, 'read') && !(m.k === 'Fleet' && d === 'Customer' && ME.modules.delivery));
  const tx = dts.filter(d => meta(d).submittable), ms = dts.filter(d => !meta(d).submittable);
  const card = d => `<a class="sc" href="#/list/${enc(d)}"><span class="sci">${ic((DTI[d] || ['doc'])[0], (DTI[d] || [0, '#374151'])[1])}</span><span class="sct"><b>${esc((meta(d).label || d).replace(/\s*\(.*\)/, ''))}</b><small data-c="${esc(d)}">&nbsp;</small></span>${perm(d, 'create') ? `<span class="scn" data-new="${esc(d)}" title="New">+</span>` : ''}</a>`;
  shell([['Overview', '#/'], [m.l]], `<div class="ph"><div class="ph-app"><span class="app-ic sm">${appIc(m.k)}</span><div><h1>${m.l}</h1><p>Workspace</p></div></div></div>
   <div class="mgrid" id="mgrid"><div class="panel lchart" id="lchart"><div class="empty">Loading…</div></div><div class="panel top5" id="top5"></div></div>
   ${tx.length ? `<h2 class="sec">Transactions</h2><div class="scs">${tx.map(card).join('')}</div>` : ''}
   ${ms.length ? `<h2 class="sec">Masters &amp; Setup</h2><div class="scs">${ms.map(card).join('')}</div>` : ''}
`, 'm/' + k);
  $$('#pg [data-new]').forEach(b => b.onclick = e => { e.preventDefault(); go(`#/form/${enc(b.dataset.new)}/new`); });
  api('GET', '/api/modstats/' + enc(k)).then(s => {
    if (!s.series.length) return $('#mgrid') && $('#mgrid').remove();
    const draw = () => { const el = $('#lchart'); if (!el) return; el.innerHTML = lineChart(s, 300, 230); const w = el.querySelector('.lbox').getBoundingClientRect(); el.innerHTML = lineChart(s, w.width - 24, w.height - 24); };
    window.onresize = () => { clearTimeout(window.__rc); window.__rc = setTimeout(draw, 150); };
    const mx = Math.max(1, ...s.top.map(t => Math.abs(t.v)));
    $('#top5').innerHTML = `<div class="panel-h"><div><b>Top 5</b><small>${esc(s.top_title)}</small></div></div><div class="t5">${s.top.length ? s.top.map((t, i) => `<a class="t5r" href="${t.h}"><span class="t5n">${i + 1}</span><span class="t5t">${t.item ? `<b>${esc(t.n || t.k)}</b><small>${esc(t.k)}</small>` : `<b>${esc(t.k)}</b><small>${esc(t.n || '')}</small>`}<i style="width:${(Math.abs(t.v) / mx * 100).toFixed(1)}%"></i></span><span class="t5v">${fmt(t.v, 'float')}<small>${esc(t.u || '')}</small></span></a>`).join('') : '<div class="empty">Nothing yet</div>'}</div>`;
    draw(); // after Top 5 is in place, so the graph takes the full height of the row
  }).catch(() => { if ($('#mgrid')) $('#mgrid').remove(); });
  try {
    const c = await api('GET', '/api/counts?dts=' + enc(JSON.stringify(dts)));
    for (const [d, n] of Object.entries(c)) { const el = $(`#pg [data-c="${CSS.escape(d)}"]`); if (el) el.textContent = `${n.total} records${n.draft ? ` · ${n.draft} ${meta(d).approve ? 'pending' : 'draft'}` : ''}`; }
  } catch (e) {}
}

/* ---------------- list ---------------- */
async function renderList(dt, qs) {
  const m = meta(dt); if (!m) return go('#/');
  const st = { search: qs.get('search') || '', offset: +qs.get('offset') || 0 };
  const extra = {}; for (const [k, v] of qs) if (!['search', 'offset'].includes(k)) extra[k] = v;
  const mod = MODS.find(x => x.k === m.module || (x.dts || []).includes(dt)) || MODS[0];
  const sts = m.submittable ? (m.approve ? ['Pending Approval', 'Approved', 'Cancelled'] : ['Draft', 'Submitted', 'Edit Requested', 'Cancelled']) : [];
  // per user + document: visible columns, order, widths, filters, sort
  const LK = `gw-list:${ME.user.username}:${dt}`;
  let LS = {}; try { LS = JSON.parse(localStorage.getItem(LK) || '{}'); } catch (e) {}
  const saveLS = () => { try { localStorage.setItem(LK, JSON.stringify(LS)); } catch (e) {} };
  const FT = { name: 'data', status: 'select', modified: 'date' };
  const fType = c => FT[c] || (fieldOf(dt, c) || {}).t || 'data';
  const lbl = c => c === 'status' ? 'Status' : c === 'modified' ? 'Last Modified' : c === 'cur_stock' ? 'Current Stock' : c === 'pay_party' ? 'Party (Customer / Vendor)' : c === 'pay_details' ? 'Description' : c === 'adj_qty' ? 'Adjustment (− out / + in)' : /^bal_/.test(c) ? ((dt === 'Driver' ? { bal_total: 'Salary ' + today().slice(0, 4), bal_paid: 'Paid', bal_due: 'Due' } : dt === 'Customer' ? { bal_total: 'Total Rent', bal_paid: 'Received', bal_due: 'Due Balance' } : { bal_total: 'Transport Total', bal_paid: 'Paid', bal_due: 'To Pay' })[c]) : c === 'name' ? (m.key ? fieldOf(dt, m.key).l : 'ID') : fieldOf(dt, c).l;
  const BAL = dt === 'Customer' ? [['bal_total', 'Total Rent'], ['bal_paid', 'Received'], ['bal_due', 'Due Balance']] : dt === 'Vendor' ? [['bal_total', 'Transport Total'], ['bal_paid', 'Paid'], ['bal_due', 'To Pay']] : dt === 'Driver' ? [['bal_total', 'Salary ' + today().slice(0, 4)], ['bal_paid', 'Paid'], ['bal_due', 'Due']] : dt === 'Payment' ? [['pay_party', 'Party'], ['pay_details', 'Description']] : dt === 'Item' ? [['cur_stock', 'Current Stock']] : dt === 'Stock Adjustment' ? [['adj_qty', 'Adjustment']] : [];
  for (const [k, l] of BAL) FT[k] = /^bal_/.test(k) ? 'currency' : /^pay_/.test(k) ? 'data' : 'float';

  const allCols = ['name'].concat(m.fields.filter(f => !['table', 'image', 'text', 'password'].includes(f.t) && f.f !== m.key).map(f => f.f)).concat(m.submittable ? ['status'] : []).concat(BAL.map(x => x[0])).concat(['modified']);
  if (LS.cols && BAL.length && !BAL.some(x => LS.cols.includes(x[0])) && !LS.balSeen) { LS.cols = LS.cols.filter(c => c !== 'status').concat(BAL.map(x => x[0])).concat(LS.cols.includes('status') ? ['status'] : []); LS.balSeen = 1; saveLS(); }
  if (dt === 'Payment' && LS.cols && LS.cols.some(c => ['customer', 'vendor', 'payroll', 'driver', 'partner'].includes(c))) { LS.cols = m.list.slice(); saveLS(); }
  const cols = (LS.cols || (m.list.length ? m.list : ['name'])).map(c => c === m.key ? 'name' : c).filter(c => allCols.includes(c));
  // filters: [{f, op: '=', '~', '>', '<', v}] — shown as chips
  const FL = (LS.fl || []).filter(x => x && x.v !== '' && (allCols.includes(x.f) || x.f === 'posting_date'));
  for (const [k, v] of Object.entries(extra)) if (!FL.some(x => x.f === k && x.op === '=')) FL.push({ f: k, op: '=', v, url: 1 });
  const OPS = { '=': 'is', '~': 'contains', '>': 'from', '<': 'to' };
  const flLabel = x => x.f === 'posting_date' ? 'Date' : lbl(x.f);
  shell([['Overview', '#/'], [mod.l, '#/m/' + mod.k], [short(m.label || dt)]], `<div class="bar"><h1>${titleH(m.label || dt)}</h1>
   <div class="sbox"><input class="inp search" id="q" placeholder="Search…" value="${esc(st.search)}"><button class="btn fbtn ${FL.length ? 'on' : ''}" id="fbtn" title="Filters">${ic('filter', 'currentColor')} Filters${FL.length ? ` <b>${FL.length}</b>` : ''}</button></div>
   ${perm(dt, 'create') ? `<button class="btn p" id="new">+ New</button>` : ''}</div>
   ${FL.length ? `<div class="chips">${FL.map((x, i) => `<span class="chip"><span>${esc(short(flLabel(x)))} ${OPS[x.op]} <b>${esc(x.v)}</b></span><button data-rm="${i}" title="Remove">×</button></span>`).join('')}<a class="chipclr" id="flclr">Clear all</a></div>` : ''}
   <div id="lst"><div class="empty">Loading…</div></div>`);
  const nav = () => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(st)) if (v) p.set(k, v); go(`#/list/${enc(dt)}${p.toString() ? '?' + p : ''}`); };
  const setFL = arr => { LS.fl = arr.filter(x => !x.url); saveLS(); st.offset = 0; const p = new URLSearchParams(); for (const x of arr) if (x.url) p.set(x.f, x.v); if (st.search) p.set('search', st.search); go(`#/list/${enc(dt)}${p.toString() ? '?' + p : ''}`); };
  let t; $('#q').oninput = e => { clearTimeout(t); t = setTimeout(() => { st.search = e.target.value; st.offset = 0; const p = new URLSearchParams(extra); if (st.search) p.set('search', st.search); setRoute(`#/list/${enc(dt)}${p.toString() ? '?' + p : ''}`); renderList(dt, p).then(() => { const n = $('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 350); };
  $$('[data-rm]').forEach(b => b.onclick = () => { const a = FL.slice(); a.splice(+b.dataset.rm, 1); setFL(a); });
  if ($('#flclr')) $('#flclr').onclick = () => setFL([]);
  if ($('#new')) $('#new').onclick = () => go(`#/form/${enc(dt)}/new${Object.keys(extra).length ? '?' + new URLSearchParams(extra) : ''}`);
  // Filters popover: date range, status and any number of field conditions
  $('#fbtn').onclick = e => {
    e.stopPropagation(); const old = $('#fpop'); if (old) return old.remove();
    const fields = allCols.filter(c => c !== 'status');
    const hasDate = m.fields.some(f => f.f === 'posting_date');
    const cur = FL.filter(x => !(x.f === 'posting_date') && x.f !== 'status');
    const row = (x, i) => `<div class="fprow" data-i="${i}"><select class="inp fpf">${fields.map(c => `<option value="${c}" ${x.f === c ? 'selected' : ''}>${esc(short(lbl(c)))}</option>`).join('')}</select>
      <select class="inp fpo">${['=', '~', '>', '<'].map(o => `<option value="${o}" ${x.op === o ? 'selected' : ''}>${o === '=' ? 'is' : o === '~' ? 'contains' : o === '>' ? '≥ from' : '≤ to'}</option>`).join('')}</select>
      <input class="inp fpv" ${['date'].includes(fType(x.f)) ? 'type="date"' : ['int', 'float', 'currency'].includes(fType(x.f)) ? 'type="number"' : ''} value="${esc(x.v || '')}" placeholder="value"><button class="btn sm fpx" title="Remove">×</button></div>`;
    const pop = document.createElement('div'); pop.id = 'fpop'; pop.className = 'menu open fpop';
    const from = (FL.find(x => x.f === 'posting_date' && x.op === '>') || {}).v || '', to = (FL.find(x => x.f === 'posting_date' && x.op === '<') || {}).v || '', stv = (FL.find(x => x.f === 'status') || {}).v || '';
    pop.innerHTML = `<b>Filters</b>
      ${hasDate ? `<div class="fpd"><label>Date from<input class="inp" type="date" id="fpfrom" value="${esc(from)}"></label><label>to<input class="inp" type="date" id="fpto" value="${esc(to)}"></label></div>
      <div class="fpq">${[['This month', 0], ['Last month', 1], ['This year', 2]].map(([l, k]) => `<a data-q="${k}">${l}</a>`).join('')}</div>` : ''}
      ${sts.length ? `<label class="fpl">Status<select class="inp" id="fpst"><option value="">Any</option>${sts.map(s => `<option ${s === stv ? 'selected' : ''}>${s}</option>`).join('')}</select></label>` : ''}
      <div class="fpc">${cur.map(row).join('')}</div><a class="fpadd" id="fpadd">+ Add a condition (item, group, vendor, warehouse…)</a>
      <div class="cpf"><button class="btn sm" id="fpclr">Clear</button><button class="btn sm p" id="fpok">Apply</button></div>`;
    document.body.appendChild(pop); const r2 = $('#fbtn').getBoundingClientRect(); pop.style.top = (r2.bottom + 6) + 'px'; pop.style.left = Math.max(8, Math.min(r2.left, innerWidth - 440)) + 'px';
    pop.onclick = ev => ev.stopPropagation(); setTimeout(() => document.addEventListener('click', function cl(ev) { if (!pop.contains(ev.target) && !ev.target.closest('.sdd,.ddl')) { pop.remove(); document.removeEventListener('click', cl); } }));
    const bindRows = () => $$('.fprow', pop).forEach(r => { r.querySelector('.fpx').onclick = () => r.remove(); r.querySelector('.fpf').onchange = ev => { const ty = fType(ev.target.value), v = r.querySelector('.fpv'); v.type = ty === 'date' ? 'date' : ['int', 'float', 'currency'].includes(ty) ? 'number' : 'text'; r.querySelector('.fpo').value = ['date', 'int', 'float', 'currency'].includes(ty) ? '>' : ['link', 'select'].includes(ty) ? '=' : '~'; }; });
    const sugg = async r => { const f = r.querySelector('.fpf').value, fl = fieldOf(dt, f) || {}, v = r.querySelector('.fpv');
      if (fl.t === 'link' || fl.t === 'select') { let id = 'fpdl-' + f, dl = document.getElementById(id); if (!dl) { dl = document.createElement('datalist'); dl.id = id; pop.appendChild(dl);
          const opts = fl.t === 'select' ? String(fl.opts || '').split('\n') : (await api('GET', `/api/link/${enc(fl.o)}?q=`).catch(() => [])).map(x => x.name); dl.innerHTML = opts.map(o => `<option value="${esc(o)}">`).join(''); } v.setAttribute('list', id); } else v.removeAttribute('list'); };
    const bindRows0 = bindRows; const bindRows2 = () => { bindRows0(); $$('.fprow', pop).forEach(r => { sugg(r); r.querySelector('.fpf').addEventListener('change', () => sugg(r)); }); };
    bindRows2();
    $('#fpadd').onclick = () => { const d = document.createElement('div'); d.innerHTML = row({ f: fields.find(c => fType(c) === 'link') || fields[0], op: '=', v: '' }, 0); $('.fpc', pop).appendChild(d.firstElementChild); bindRows2(); enhanceSelects(pop); $$('.fpv', pop).slice(-1)[0].focus(); };
    $$('[data-q]', pop).forEach(a => a.onclick = () => { const d = new Date(), y = d.getFullYear(), mo = d.getMonth(), p2 = n => String(n).padStart(2, '0'), ds = (yy, mm, dd) => `${yy}-${p2(mm + 1)}-${p2(dd)}`;
      const k = +a.dataset.q; if (k === 0) { $('#fpfrom').value = ds(y, mo, 1); $('#fpto').value = today(); } if (k === 1) { const l = new Date(y, mo, 0); $('#fpfrom').value = ds(l.getFullYear(), l.getMonth(), 1); $('#fpto').value = ds(l.getFullYear(), l.getMonth(), l.getDate()); } if (k === 2) { $('#fpfrom').value = y + '-01-01'; $('#fpto').value = today(); } });
    $('#fpclr').onclick = () => { pop.remove(); setFL([]); };
    $('#fpok').onclick = () => {
      const a = [];
      if (hasDate) { if ($('#fpfrom').value) a.push({ f: 'posting_date', op: '>', v: $('#fpfrom').value }); if ($('#fpto').value) a.push({ f: 'posting_date', op: '<', v: $('#fpto').value }); }
      if ($('#fpst') && $('#fpst').value) a.push({ f: 'status', op: '=', v: $('#fpst').value });
      $$('.fprow', pop).forEach(r => { const v = r.querySelector('.fpv').value.trim(); if (v) a.push({ f: r.querySelector('.fpf').value, op: r.querySelector('.fpo').value, v }); });
      pop.remove(); setFL(a);
    };
    enhanceSelects(pop);
  };
  const lf = {};
  for (const x of FL) { const f = x.f === 'name' && m.key ? 'name' : x.f; if (f === 'status') lf.status = x.v; else lf[(x.op === '=' && !x.url ? '=' : x.op === '=' ? '' : x.op) + f] = x.v; }
  try {
    const r = await api('GET', `/api/doc/${enc(dt)}?search=${enc(st.search)}&offset=${st.offset}&limit=50&filters=${enc(JSON.stringify(lf))}${LS.sort ? '&sort=' + enc(LS.sort) : ''}`);
    if (!r.rows.length && !FL.length && !st.search) { $('#lst').innerHTML = `<div class="card empty">No records yet. ${perm(dt, 'create') ? `<a href="#/form/${enc(dt)}/new">Create the first one</a>` : ''}</div>`; return; }
    const [sf, sd] = String(LS.sort || '').split(':');
    const isNum = c => ['currency', 'float', 'int'].includes(fType(c));
    const cell = (row, c) => {
      if (c === 'status') return `<span class="badge ${esc(row.status)}">${esc(row.status)}</span>`;
      if ((c === 'delivery_status' || c === 'payment_status') && row[c]) return `<span class="badge ${esc(String(row[c]).split(' ')[0])}">${esc(row[c])}</span>`;
      if (c === 'modified') return esc(String(row.modified || '').slice(0, 16));
      if (c === 'bal_due' && +row[c] > 0) return `<b style="color:#d97706">${esc(fmt(row[c], 'currency'))}</b>`;
      if (c === 'cur_stock') return `<b style="color:${+row.cur_stock > 0 ? '#16a34a' : +row.cur_stock < 0 ? '#dc2626' : 'var(--mu)'}">${esc(fmt(row.cur_stock || 0, 'float'))}</b> <small style="color:var(--mu)">${esc(row.__uom || '')}</small>`;
      if (c === 'adj_qty') return `${+row.adj_out ? `<b style="color:#dc2626">−${esc(fmt(row.adj_out, 'float'))}</b>` : ''}${+row.adj_out && +row.adj_in ? ' <span style="color:var(--mu)">→</span> ' : ''}${+row.adj_in ? `<b style="color:#16a34a">+${esc(fmt(row.adj_in, 'float'))}</b>` : ''}${!+row.adj_in && !+row.adj_out ? '<span style="color:var(--mu)">0</span>' : ''} <small style="color:var(--mu)">${esc(row.__uom || '')}</small>`;
      if (c === 'name' && dt === 'Item') return `<span class="nc"><b>${esc(row.item_name || row.name)}</b><small>${esc(row.name)}</small></span>`;
      return esc(fmt(row[c], fType(c)));
    };
    const shown = dt === 'Item' ? cols.filter(c => !(c === 'item_name' && cols.includes('name'))) : cols;
    $('#lst').innerHTML = `<div class="tscroll"><table class="tbl resp lt" id="lt"><colgroup>${shown.map(c => `<col style="${LS.w && LS.w[c] ? 'width:' + LS.w[c] + 'px' : c === 'pay_details' ? 'width:24%' : ''}">`).join('')}<col style="width:46px"></colgroup>
     <thead><tr>${shown.map(c => `<th draggable="true" data-c="${c}" class="${isNum(c) ? 'n' : ''}"><span class="th-l" data-sort="${c}">${esc(short(c === 'name' && dt === 'Item' ? 'Item' : lbl(c)))}${sf === c ? (sd === 'desc' ? ' ▾' : ' ▴') : ''}</span><span class="rz" data-rz="${c}" title="Drag to resize"></span></th>`).join('')}
       <th class="gear"><button class="colbtn" id="colbtn" title="Choose columns">${ic('sliders', 'currentColor')}</button></th></tr></thead>
     <tbody>${r.rows.length ? r.rows.map(row => `<tr class="click" data-n="${esc(row.name)}">${shown.map(c => `<td data-l="${esc(short(lbl(c)))}" class="${isNum(c) ? 'n' : ''}">${cell(row, c)}</td>`).join('')}<td></td></tr>`).join('') : `<tr><td colspan="${shown.length + 1}" class="empty">Nothing matches these filters.</td></tr>`}</tbody></table></div>
     <div class="pager">${r.total ? st.offset + 1 : 0}–${st.offset + r.rows.length} of ${r.total} ${st.offset ? '<button class="btn sm" id="pv">‹ Prev</button>' : ''}${st.offset + 50 < r.total ? '<button class="btn sm" id="nx">Next ›</button>' : ''}</div>`;
    $$('#lst tr.click').forEach(tr => tr.onclick = () => go(`#/form/${enc(dt)}/${enc(tr.dataset.n)}`));
    if ($('#pv')) $('#pv').onclick = () => { st.offset -= 50; nav(); };
    if ($('#nx')) $('#nx').onclick = () => { st.offset += 50; nav(); };
    $$('#lt [data-sort]').forEach(h => h.onclick = () => { const c = h.dataset.sort; if (c === 'status') return; LS.sort = sf === c && sd !== 'desc' ? c + ':desc' : (sf === c && sd === 'desc' ? '' : c + ':asc'); saveLS(); renderList(dt, qs); });
    $$('#lt [data-rz]').forEach(h => { h.onclick = e => e.stopPropagation(); h.onmousedown = e => {
      e.preventDefault(); e.stopPropagation(); const th = h.parentElement, col = $$('#lt col')[shown.indexOf(h.dataset.rz)], x0 = e.clientX, w0 = th.getBoundingClientRect().width; th.draggable = false; document.body.classList.add('rzing');
      const mv = ev => { col.style.width = Math.max(60, w0 + ev.clientX - x0) + 'px'; };
      const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); th.draggable = true; document.body.classList.remove('rzing'); LS.w = Object.assign({}, LS.w, { [h.dataset.rz]: parseInt(col.style.width) }); saveLS(); };
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up); }; });
    let dragC = null;
    $$('#lt th[data-c]').forEach(th => {
      th.ondragstart = e => { dragC = th.dataset.c; e.dataTransfer.effectAllowed = 'move'; th.classList.add('drag'); };
      th.ondragend = () => th.classList.remove('drag');
      th.ondragover = e => { e.preventDefault(); th.classList.add('over'); };
      th.ondragleave = () => th.classList.remove('over');
      th.ondrop = e => { e.preventDefault(); th.classList.remove('over'); if (!dragC || dragC === th.dataset.c) return; const o = cols.slice(); o.splice(o.indexOf(dragC), 1); o.splice(o.indexOf(th.dataset.c), 0, dragC); LS.cols = o; saveLS(); renderList(dt, qs); };
    });
    $('#colbtn').onclick = e => {
      e.stopPropagation(); const old = $('#colpop'); if (old) return old.remove();
      const pop = document.createElement('div'); pop.id = 'colpop'; pop.className = 'menu open colpop';
      pop.innerHTML = `<b>Columns</b>${allCols.map(c => `<label><input type="checkbox" data-cc="${c}" ${cols.includes(c) ? 'checked' : ''}> ${esc(short(lbl(c)))}</label>`).join('')}<div class="cpf"><button class="btn sm" id="cpreset">Reset</button><button class="btn sm p" id="cpok">Apply</button></div>`;
      document.body.appendChild(pop); const r2 = e.currentTarget.getBoundingClientRect(); pop.style.top = (r2.bottom + 6) + 'px'; pop.style.left = Math.max(8, r2.right - 240) + 'px';
      pop.onclick = ev => ev.stopPropagation(); setTimeout(() => document.addEventListener('click', () => pop.remove(), { once: true }));
      $('#cpok').onclick = () => { const sel = $$('#colpop [data-cc]').filter(x => x.checked).map(x => x.dataset.cc); LS.cols = cols.filter(c => sel.includes(c)).concat(allCols.filter(c => sel.includes(c) && !cols.includes(c))); if (!LS.cols.length) LS.cols = ['name']; saveLS(); pop.remove(); renderList(dt, qs); };
      $('#cpreset').onclick = () => { delete LS.cols; delete LS.w; delete LS.sort; saveLS(); pop.remove(); renderList(dt, qs); };
    };
  } catch (e) { $('#lst').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
}

/* ---------------- form ---------------- */
function TRANSPORT(charge) {
  const own = d => d.transport_type === 'Own Fleet', hire = d => d.transport_type === 'Hired Vehicle';
  return { fleet: own, driver: own, [charge]: own, start_odometer: own, end_odometer: own, hired_vehicle: hire, hire_driver: hire, hire_rent: hire };
}
const DEP = {
  'Partner Transaction': { basis: d => d.transaction_type === 'Withdrawal', percentage: d => d.transaction_type === 'Withdrawal' && d.basis === 'Percentage of Profit Share', from_date: d => d.transaction_type === 'Withdrawal' && d.basis === 'Percentage of Profit Share', to_date: d => d.transaction_type === 'Withdrawal' && d.basis === 'Percentage of Profit Share' },
  'User': { warehouses: d => !+d.is_admin },
  'Purchase Receipt': Object.assign(TRANSPORT('trip_charge'), { vendor_transport_paid: d => (d.transport_type || 'Vendor Delivered') === 'Vendor Delivered', vendor_vehicle_type: d => (d.transport_type || 'Vendor Delivered') === 'Vendor Delivered' && +d.vendor_transport_paid > 0, vendor_transport_mode: d => (d.transport_type || 'Vendor Delivered') === 'Vendor Delivered' && +d.vendor_transport_paid > 0 }),
  'Item': { uoms: d => !d.unit_profile && !d.__new },
  'Scrap Entry': { scrap_warehouse: d => String(d.action || 'Move').startsWith('Move') },
  'Delivery Order': Object.assign(TRANSPORT('freight_charges'), { trip_expense: d => d.transport_type === 'Own Fleet', other_kind: d => d.transport_type === 'Own Fleet', other_desc: d => d.transport_type === 'Own Fleet' && !!d.other_kind, other_amount: d => d.transport_type === 'Own Fleet' && !!d.other_kind }),
  'Fleet Income': { payment_mode: d => !String(d.payment_status || 'Received').startsWith('Pending') && d.paid_via !== 'Payment', delivery_order: d => !!d.delivery_order, paid_via: d => !!d.paid_via },
  'Transport Payment': { paid_via: d => !!d.paid_via },
  'Fleet Expense': { partner: d => d.paid_by === 'Partner', payment_mode: d => (d.paid_by || 'Company') === 'Company', delivery_order: d => !!d.delivery_order, expense_type: d => !d.__new && !!d.expense_type },
  'Payment': { customer: d => (d.payment_type || 'Receive from Customer') === 'Receive from Customer', vendor: d => d.payment_type === 'Pay to Vendor', partner: d => /^Shareholder/.test(d.payment_type || ''), fleet: d => /^Shareholder/.test(d.payment_type || ''), driver: d => d.payment_type === 'Driver Advance', payroll: d => d.payment_type === 'Pay Driver Salary',
    allocations: d => !/^Shareholder|Driver Advance/.test(d.payment_type || 'R'), allocated_total: d => !/^Shareholder|Driver Advance/.test(d.payment_type || 'R'), advance: d => /^(Receive|Pay to)/.test(d.payment_type || 'R') && +d.advance > 0, advance_used: d => /^(Receive|Pay to)/.test(d.payment_type || 'R') && +d.advance_used > 0 },
  'Vehicle Asset': { partner: d => d.paid_from === 'Partner Capital', lender: d => +d.cost > +(d.down_payment === '' || d.down_payment == null ? d.cost : d.down_payment) || +d.installments > 0, profit_amount: d => +d.cost > +(d.down_payment === '' || d.down_payment == null ? d.cost : d.down_payment) || +d.installments > 0, installments: d => +d.cost > +(d.down_payment === '' || d.down_payment == null ? d.cost : d.down_payment) || +d.installments > 0, first_due_date: d => +d.cost > +(d.down_payment === '' || d.down_payment == null ? d.cost : d.down_payment) || +d.installments > 0, monthly_installment: d => +d.monthly_installment > 0, financed_amount: d => +d.financed_amount > 0 },
};
const RERENDER = new Set(['payment_type', 'transaction_type', 'basis', 'paid_by', 'is_admin', 'transport_type', 'unit_profile', 'action', 'vendor_transport_paid', 'other_kind', 'payment_status', 'paid_from', 'down_payment']);
let F = null; // current form state

async function renderForm(dt, name, qs) {
  const m = meta(dt); if (!m) return go('#/');
  let doc;
  if (name === 'new') {
    doc = { docstatus: 0, __new: 1 };
    for (const f of m.fields) { if (f.t === 'table') doc[f.f] = []; else if (f.d !== undefined) doc[f.f] = f.d === '@today' ? today() : f.d; }
    for (const [k, v] of qs) doc[k] = v;
    for (const f of m.fields.filter(f => f.t === 'table')) if (!doc[f.f].length && dt !== 'Role' && dt !== 'User') doc[f.f].push({});
    if (dt === 'Item' && !doc.item_code) { try { doc.item_code = doc.__autocode = (await api('GET', '/api/next-code?type=' + enc(doc.item_type || 'Raw Material'))).code; } catch (e) {} }
    if (dt === 'Fleet Expense' && ME.user.drivers.length === 1 && !doc.driver) { doc.driver = ME.user.drivers[0]; doc.paid_by = 'Driver (reimburse)'; }
  } else {
    try { doc = await api('GET', `/api/doc/${enc(dt)}/${enc(name)}`); } catch (e) { err(e); return go('#/list/' + enc(dt)); }
  }
  F = { dt, m, doc };
  drawForm();
  if (dt === 'Payment' && doc.__new && (doc.customer || doc.vendor || doc.driver || doc.payroll)) payLoad();
  if (dt === 'Payroll' && doc.__new) prLoad();
}
function editable() { const { dt, doc } = F; return doc.docstatus == 0 && (doc.__new ? perm(dt, 'create') : perm(dt, 'write')); }
function drawForm() {
  const { dt, m, doc } = F;
  const mod = MODS.find(x => x.k === m.module || (x.dts || []).includes(dt)) || MODS[0];
  const ed = editable();
  const title = doc.__new ? `New ${dn(dt)}` : (doc.name + (m.title && doc[m.title] ? ' · ' + doc[m.title] : ''));
  const btns = [];
  if (ed && m.submittable && perm(dt, 'submit')) btns.push(`<button class="btn" data-a="save">Save Draft</button><button class="btn p" data-a="savesubmit">${m.approve ? '✔ Save & Approve' : dt === 'Delivery Order' ? '✔ Save & Issue' : '✔ Save & Submit'}</button>`);
  else if (ed) btns.push(`<button class="btn p" data-a="save">💾 Save</button>`);
  if (!doc.__new) btns.push(`<button class="btn" data-a="close">✕ Close</button>`);
  if (!doc.__new && m.submittable && doc.docstatus == 0 && perm(dt, 'submit') && !ed) btns.push(`<button class="btn p" data-a="submit">${m.approve ? '✔ Approve' : dt === 'Delivery Order' ? '✔ Issue' : '✔ Submit'}</button>`);
  if (dt === 'Delivery Order' && doc.docstatus == 1 && (perm(dt, 'submit') || perm(dt, 'write'))) {
    if ((doc.delivery_status || 'Pending') === 'Pending') btns.push(`<button class="btn p" data-a="dispatch">🚚 Dispatched from Store</button>`);
    if (doc.delivery_status === 'Dispatched') btns.push(`<button class="btn p" data-a="delivered">✔ Mark Delivered</button>`);
  }
  if (!doc.__new && doc.docstatus == 1 && doc.status !== 'Edit Requested' && (perm(dt, 'cancel') || perm(dt, 'write') || perm(dt, 'submit'))) btns.push(`<button class="btn p" data-a="edit">✎ ${perm(dt, 'cancel') ? 'Edit' : 'Request Edit'}</button>`);
  if (!doc.__new && doc.docstatus == 1 && perm(dt, 'cancel')) btns.push(`<button class="btn d" data-a="cancel">✖ Cancel</button>`);
  if (!doc.__new && m.print) btns.push(`<button class="btn" data-a="print">🖨 Print / PDF</button>`);
  if (!doc.__new && doc.docstatus != 1 && ME.user.is_admin) btns.push(`<button class="btn d" data-a="delete" title="Delete (goes to the Recycle Bin)">🗑</button>`);
  if (!doc.__new && perm(dt, 'create')) btns.push(`<button class="btn" data-a="dup" title="Duplicate">⧉ Copy</button>`);
  const dep = DEP[dt] || {};
  const flds = m.fields.filter(f => !dep[f.f] || dep[f.f](doc));
  const body = flds.map(f => fieldHtml(f, doc, ed && !(f.f === m.key && !doc.__new && dt === 'User' && doc.name === 'admin'))).join('');
  shell([['Overview', '#/'], [mod.l, '#/m/' + mod.k], [short(m.label || dt), '#/list/' + enc(dt)], [doc.__new ? 'New' : doc.name]],
    `<div class="bar"><h1>${esc(title)} ${m.submittable || !doc.__new ? `<span class="badge ${esc(doc.status || 'Draft')}">${esc(doc.__new ? (m.approve ? 'Pending Approval' : m.submittable ? 'Draft' : 'New') : doc.status)}</span>` : ''}</h1>${btns.join('')}</div>
    ${hint()}<div class="card"><div class="grid">${body}</div>
    ${!doc.__new ? `<div class="meta">Created by ${esc(doc.owner)} · ${esc(doc.created)} · Last modified ${esc(doc.modified)}</div>` : ''}</div><div id="fx"></div>`);
  bindForm(); itemNames();
  if (!doc.__new) formExtras(dt, doc);
}
// extra panels under / above a saved document: customer & vendor balance, vehicle asset plan, change history
async function formExtras(dt, doc) {
  const key = dt + '|' + doc.name, still = () => F && F.dt === dt && F.doc && F.doc.name === doc.name && $('#fx');
  const money = v => fmt(v, 'currency');
  try {
    if (dt === 'Customer' || dt === 'Vendor' || dt === 'Partner' || dt === 'Driver') {
      const s = await api('GET', `/api/party/${enc(dt)}/${enc(doc.name)}`); if (!still() || !s) return;
      const pb = meta('Payment') && perm('Payment', 'create') ? (dt === 'Customer' ? [['Receive from Customer', 'customer', '💳 Receive Payment']] : dt === 'Vendor' ? [['Pay to Vendor', 'vendor', '💳 Pay Vendor']] : dt === 'Driver' ? (s.pending.length ? [['Pay Driver Salary', 'payroll', '💳 Pay Salary', s.pending[0].name + '&driver=' + enc(doc.name)]] : []).concat([['Driver Advance', 'driver', '💵 Give Advance']]) : [['Shareholder Withdrawal', 'partner', '💳 Withdrawal']]) : null;
      if (pb) for (const b of pb) $('#pg .bar').insertAdjacentHTML('beforeend', `<a class="btn ${b[2].includes('Advance') ? '' : 'p'}" style="margin-left:8px" href="#/form/Payment/new?payment_type=${enc(b[0])}&${b[1]}=${b[3] ? enc(b[3].split('&')[0]) + '&' + b[3].split('&').slice(1).join('&') : enc(doc.name)}">${b[2]}</a>`);
    }
    if (dt === 'Payroll' && doc.docstatus == 1 && meta('Payment') && perm('Payment', 'create')) {
      const r = await api('GET', `/api/open-entries?kind=Payroll&party=${enc(doc.name)}`); if (!still()) return;
      const due = r.entries.reduce((t, x) => t + x.outstanding, 0);
      $('#pg .bar').insertAdjacentHTML('beforeend', due > 0 ? `<a class="btn p" style="margin-left:8px" href="#/form/Payment/new?payment_type=${enc('Pay Driver Salary')}&payroll=${enc(doc.name)}">💳 Pay Salary (${esc(fmt(due, 'currency'))})</a>` : `<span class="badge ok" style="margin-left:8px">Salary paid</span>`);
      $('#pg .card').insertAdjacentHTML('beforebegin', `<div class="pcards">${s.cards.map(([l, v, t]) => `<div class="pc ${t}"><small>${esc(l)}</small><b>${t === 'cur' || t === 'due' || t === 'draft' ? money(v) + ` <i>${esc(cur())}</i>` : t === 'date' ? esc(v === '—' ? v : fmt(v, 'date')) : esc(v)}</b></div>`).join('')}</div>
        ${s.pending.length ? `<div class="panel" style="margin-bottom:14px"><div class="panel-h"><div><b>${s.kind === 'Customer' ? 'Rent still to receive' : s.kind === 'Driver' ? 'Salary still to pay' : 'Transport still to pay'}</b><small>open entries</small></div></div><div class="tscroll flat"><table class="tbl"><thead><tr><th>Document</th><th>Date</th><th>Details</th><th class="n">Amount</th></tr></thead><tbody>
        ${s.pending.map(p => `<tr class="click" data-h="#/form/${enc(p.doctype)}/${enc(p.name)}"><td class="lnk">${esc(p.name)}</td><td>${fmt(p.posting_date, 'date')}</td><td>${esc(p.description || p.delivery_order || p.goods_receipt || '')}</td><td class="n">${money(p.amount)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`);
      $$('#pg tr[data-h]').forEach(tr => tr.onclick = () => go(tr.dataset.h));
    }
    if (dt === 'Vehicle Asset' && doc.docstatus == 1) {
      const s = await api('GET', `/api/asset/${enc(doc.name)}`); if (!still()) return;
      const dep = s.depreciation, loan = s.loan;
      const canPay = perm('Loan Installment', 'create') && s.next_due;
      $('#fx').insertAdjacentHTML('beforeend', `<div class="pcards"><div class="pc"><small>Cost</small><b>${money(doc.cost)}</b></div><div class="pc"><small>Depreciation to today</small><b>${money(s.accumulated)}</b></div><div class="pc cur"><small>Book Value</small><b>${money(s.book_value)}</b></div>${loan.length ? `<div class="pc due"><small>Loan Balance</small><b>${money(s.loan_balance)}</b></div><div class="pc"><small>Next Installment</small><b>${s.next_due ? fmt(s.next_due.due, 'date') + ' · ' + money(s.next_due.amount) : 'All paid'}</b></div>` : ''}</div>
        <div class="agrid">${loan.length ? `<div class="panel"><div class="panel-h"><div><b>Installment Plan</b><small>${esc(doc.lender || 'bank')} · ${loan.filter(x => x.paid).length} of ${loan.length} paid</small></div>${canPay ? `<button class="btn p sm" id="payi">💳 Pay Installment ${s.next_due.no}</button>` : ''}</div><div class="tscroll flat" style="max-height:360px"><table class="tbl"><thead><tr><th>#</th><th>Due</th><th class="n">Principal</th><th class="n">Profit</th><th class="n">Amount</th><th>Status</th></tr></thead><tbody>
          ${loan.map(x => `<tr><td>${x.no}</td><td>${fmt(x.due, 'date')}</td><td class="n">${money(x.principal)}</td><td class="n">${money(x.profit)}</td><td class="n">${money(x.amount)}</td><td>${x.paid ? `<span class="badge Paid">Paid</span>` : x.due < today() ? '<span class="badge Cancelled">Late</span>' : '<span class="badge Pending">Due</span>'}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
        <div class="panel"><div class="panel-h"><div><b>Depreciation Plan</b><small>${esc(doc.depreciation_method)} · posted by itself</small></div></div><div class="tscroll flat" style="max-height:360px"><table class="tbl"><thead><tr><th>Month End</th><th class="n">Depreciation</th><th class="n">Accumulated</th><th class="n">Book Value</th></tr></thead><tbody>
          ${dep.map(x => `<tr class="${x.date <= today() ? '' : 'fut'}"><td>${fmt(x.date, 'date')}</td><td class="n">${money(x.depreciation)}</td><td class="n">${money(x.accumulated)}</td><td class="n">${money(x.book_value)}</td></tr>`).join('')}</tbody></table></div></div></div>`);
      if ($('#payi')) $('#payi').onclick = () => go(`#/form/Loan%20Installment/new?vehicle_asset=${enc(doc.name)}`);
    }
    if (ME.user.is_admin || perm(dt, 'cancel')) {
      const h = await api('GET', `/api/history/${enc(dt)}/${enc(doc.name)}`); if (!still() || !h.length) return;
      $('#fx').insertAdjacentHTML('beforeend', `<div class="panel hist"><div class="panel-h"><div><b>History</b><small>who changed what, and why · visible to authorised users</small></div></div>
        <div class="hl">${h.map(x => `<div class="hi"><span class="hd">${esc(x.ts)}</span><b>${esc(x.user)}</b><span class="ha">${esc(x.action).replace(/^(Changed:|Reopened for edit — reason:|Edit requested — reason:|Edit request rejected)/, '<em>$1</em>').replace(/ → /g, ' <i>→</i> ')}</span></div>`).join('')}</div></div>`);
    }
  } catch (e) {}
}
function hint() {
  const { dt, doc } = F;
  const h = {
    'Production Order': 'Select a Recipe (BOM) + Planned Output → raw materials and the scrap rule are filled. <b>Save</b> calculates Scrap Qty (% of raw input or fixed) and Expected Finished (planned output minus the scrap share). On Submit the scrap goes to the Recycle warehouse. From there it is used again in a BOM, sold with a Delivery Order, or sent back to a raw store with a Stock Transfer (Recycle back to Raw Store).',
    BOM: 'Step 1 of manufacturing: make the recipe here, then the Production Order uses it. The recipe name comes from the product if left empty. Batch Output = finished quantity of one batch (e.g. 1000 Meter). Raw rows = what one batch consumes. Scrap: <b>Percentage</b> of the raw input (e.g. 12%) or <b>Fixed Qty</b>; it goes to the Recycle warehouse and the finished output is reduced by the same share. Add the scrap item as a raw row to reuse recycled scrap.',
    'Purchase Receipt': 'Transport: <b>Vendor Delivered</b> (money paid for the vendor\'s truck / trailer / lifter goes in <b>Transportation Expense</b> and is paid from Cash or Bank at once), <b>Own Fleet</b> (vehicle + driver + trip charge for this round, goes to that fleet\'s income), or <b>Hired Vehicle</b> (outside vehicle + rent paid for this round, goes to Hired Transport Rent).',
    'Delivery Order': 'Issue the order (accountant / loader manager), then the store keeper marks it <b>Dispatched</b> and later <b>Delivered</b>. Own Fleet: the <b>Rent Commitment</b> becomes a Fleet Income draft and the <b>Round Trip Expense</b> a Fleet Expense draft; after the trip an authorised user checks the amounts (e.g. 800 → 900) and submits them. Hired Vehicle: rent paid. Customer Pickup: no transport.',
    'Driver Salary': 'One voucher per driver per month. Net Paid = Basic + Allowances − Deductions. The salary is charged to the selected fleet (Fleet Profit & Loss, partner shares).',
    'Fleet Expense': 'Driver or staff enters the bill with photo → manager clicks <b>Approve</b>. If "Paid By = Driver", the amount becomes payable to the driver (Driver Reimbursement).',
    'Partner Transaction': 'Withdrawal can be a fixed amount, or a percentage of the partner\'s profit share for a period (Fleet income − Fleet expenses) × Equity % × %.',
    Item: 'Choose the <b>Unit Profile</b>: the base unit and every package of this item (e.g. 5Kg, Ton, Pallet 1.5T or Roll 100m) come from it and are offered on receipts, deliveries and reports.',
    'Scrap Entry': '<b>Move to Scrap Warehouse</b>: finished / damaged goods go to the Scrap store (only for scrap, not used again; can be sold). Production waste that is used again goes to the <b>Recycle</b> warehouse by itself (BOM). <b>Write Off</b>: goods are removed from stock and their value is booked as Scrap / Write-off Loss.',
    'Fleet Expense': 'One bill, one line per item (Diesel, Oil Change, Filter, Grease, Puncture, Tyre…). A new item name becomes its own account head. VAT: when the company is VAT registered (Settings › Company) the VAT goes to VAT Input and only the amount without VAT is the expense. Driver enters → manager approves.',
    'Vehicle Asset': 'The vehicle as a fixed asset. Depreciation is posted by itself (each month end, or day by day) until the end of its life. If part of the cost is financed by a bank, enter the profit, months and first date: the installment plan is made and each payment is entered with <b>Pay Installment</b>.',
    'Loan Installment': 'Payment of one installment of a financed vehicle. Leave the number empty: the next unpaid installment is taken with its principal and bank profit.',
    'Stock Adjustment': '<b>Opening Stock</b> / <b>Count Correction</b>: + adds, − removes. <b>Manufacture</b>: a quick production without a Production Order: raw material with − qty and the finished goods with + qty; both totals must be equal (base unit). The finished goods take the value of the raw material.',
    'Stock Transfer': 'Moves stock from one warehouse to another; the total stock does not change, only its place. Examples: raw material from <b>Raw Store</b> to the <b>Production floor</b>, finished goods from the factory to <b>Finished Store</b>, recycled scrap back to the raw store. The item must have stock in the <b>From</b> warehouse.',
    Payroll: 'One sheet per month for all drivers. Basic comes from the driver form; add allowances, commission, overtime and deductions. Advance given to a driver (Payments › Driver Advance) is recovered here. On submit the net becomes <b>Salaries Payable</b>; pay it later (any date) with Payments › <b>Pay Driver Salary</b>. At month end a draft is prepared by itself.',
    Payment: '<b>Pay Driver Salary</b>: choose the submitted Payroll (SAL-…); every driver with his unpaid salary comes below and the whole amount is paid (remove a line or change it for a part payment). <b>Driver Advance</b>: money given before the salary, recovered in the next payroll. <b>Receive from Customer</b> / <b>Pay to Vendor</b>: choose the party, its open entries come below and the amount clears the oldest first (change the lines if needed). More than open = advance, used later automatically when the amount is less. <b>Shareholder Withdrawal / Capital In</b>: money out of / into the shareholder account (trip shares are credited there).',
    Fleet: 'Partners with equity %; and the share a shareholder gets on every round trip (fixed amount, or % of the rent). That share is added to the trip expense draft and credited to the shareholder; it is paid later with Payments › Shareholder Withdrawal.',
    'Fleet Income': 'Rent from a delivery is made here as a draft. Check the amount after the trip, set <b>Payment</b> (Received, or Pending while the customer still has to pay) and submit. Pending amounts show in Reports › Customer & Vendor Balances.',
    Customer: 'VAT, CR and the National Address (building, street, district, postal code, short address) print on delivery documents.',
    Vendor: 'VAT, CR and the National Address print on goods receipts.',
    'Transport Payment': 'Made and submitted automatically when a Goods Receipt (Vendor Delivered) has a <b>Transportation Expense</b>: the amount is taken from Cash or Bank. Driver / vehicle details can be added later by an authorised user (Edit).',
    'Unit Profile': 'Make the units once, use them for many items. <b>Base Unit</b> is how stock is counted; each row is a package and how many base units it holds.<br><b>Weight</b> (base kg): 5Kg = 5 · Ton = 1000 · Pallet 1.5T = 1500.<br><b>Fabric</b> (base Meter): Roll 50m = 50 · Roll 100m = 100 · Bale 500m = 500.',
    Role: 'Tick what this role can do per document. "Only Own Records" = user sees only records he created (or of his Driver).',
  }[dt];
  return h && doc.docstatus == 0 ? `<div class="note">${h}</div>` : '';
}
function fieldHtml(f, doc, ed, child) {
  const v = doc[f.f];
  const hint = sub(f.l) || '';
  const lbl = child ? '' : `<label title="${esc(f.l)}">${esc(short(f.l))}${f.req ? ' <i>*</i>' : ''}</label>`;
  const ro = !ed || f.ro;
  const ph = ro ? '' : ` placeholder="${esc(hint || (f.t === 'link' ? 'Select…' : ''))}"`;
  const a = `data-f="${f.f}"`;
  let w;
  switch (f.t) {
    case 'table': return `<div class="fld full">${lbl}${tableHtml(f, doc[f.f] || [], ed)}</div>`;
    case 'text': w = `<textarea class="inp" rows="2" ${a}${ph} ${ro ? 'readonly' : ''}>${esc(v)}</textarea>`; break;
    case 'check': return `<div class="fld chk"><input type="checkbox" ${a} ${+v ? 'checked' : ''} ${ro ? 'disabled' : ''}><span>${esc(f.l)}</span></div>`;
    case 'select': w = `<select class="inp" ${a} ${ro ? 'disabled' : ''} title="${esc(hint)}">${(f.req ? '' : `<option value="">${esc(hint)}</option>`) + f.opts.split('\n').filter(Boolean).map(o => `<option ${o == v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`; break;
    case 'link': w = `<div class="link${ro ? '' : ' has-caret'}"><input class="inp" ${a} data-link="${esc(f.o)}" value="${esc(f.o === 'Item' && v && ITN[v] ? ITN[v] : v)}"${f.o === 'Item' && v ? ` data-code="${esc(v)}" title="${esc(v)}"` : ''} ${ro ? 'readonly' : ''} autocomplete="off"${ph}><div class="dd"></div>${ro ? '' : '<span class="caret" data-caret="1"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg></span>'}</div>`; if (ro && v && meta(f.o) && f.o !== 'UoM' && !child) w = `<div class="link"><input class="inp" readonly value="${esc(f.o === 'Item' && ITN[v] ? ITN[v] : v)}" ${f.o === 'Item' ? `data-link="Item" data-code="${esc(v)}" title="${esc(v)}"` : ''} ${a} style="cursor:pointer;color:var(--g2)" data-open="${esc(f.o)}"></div>`; break;
    case 'image': {
      const isPdf = /\.pdf$/i.test(v || '');
      w = `<div class="img">${v ? (isPdf ? `<a href="${esc(v)}" target="_blank">📄 View PDF</a>` : `<img src="${esc(v)}" data-zoom="${esc(v)}">`) : '<span style="color:var(--mu)">No file</span>'}
        ${!ro ? `<label class="btn sm">📷 Upload / Camera<input type="file" accept="image/*,application/pdf" ${a} data-up="1" hidden></label>${v ? `<button class="btn sm d" data-clear="${f.f}">Remove</button>` : ''}` : ''}</div>`; break;
    }
    case 'password': w = `<input class="inp" type="password" ${a} autocomplete="new-password" placeholder="${doc.__new ? '' : 'leave empty to keep current'}" ${ro ? 'readonly' : ''}>`; break;
    case 'date': w = `<input class="inp" type="date" ${a} value="${esc(v)}" title="${esc(hint)}" ${ro ? 'readonly' : ''}>`; break;
    case 'int': case 'float': case 'currency': w = `<input class="inp" type="number" step="any" inputmode="decimal" ${a} value="${v == null ? '' : esc(v)}"${ph} ${ro ? 'readonly' : ''}>`; break;
    default: w = `<input class="inp" ${a} value="${esc(v)}"${ph} ${ro ? 'readonly' : ''}>`;
  }
  return child ? w : `<div class="fld ${f.t === 'text' ? 'full' : ''}">${lbl}${w}</div>`;
}
function stockCol(cm) { return cm.fields.find(x => x.f === 's_warehouse') ? 's_warehouse' : (cm.fields.find(x => x.f === 'warehouse') && F.dt !== 'Purchase Receipt' && F.dt !== 'Stock Adjustment' ? 'warehouse' : null); }
function tableHtml(f, rows, ed) {
  let cm = meta(f.o); const sc = stockCol(cm);
  if (f.o === 'Payment Allocation' && !rows.some(r => r && r.party)) cm = Object.assign({}, cm, { fields: cm.fields.filter(c => c.f !== 'party') });
  const ths = cm.fields.map(c => `<th class="${['currency', 'float', 'int'].includes(c.t) ? 'n' : ''}" title="${esc(c.l)}">${esc(short(c.l))}${c.req ? ' <i style="color:var(--red)">*</i>' : ''}</th>`).join('');
  const trs = rows.map((r, i) => `<tr data-t="${f.f}" data-i="${i}"><td class="rn"${ed && rows.length > 1 ? ' draggable="true" title="Drag to change the order"' : ''}>${ed && rows.length > 1 ? '<i class="grip">⋮⋮</i>' : ''}${i + 1}</td>${cm.fields.map(c => `<td style="min-width:${c.t === 'link' ? 150 : c.t === 'check' ? 50 : 100}px">${fieldHtml(c, r, ed, true)}${sc && c.f === 'qty' ? `<span class="avl" data-avl="${i}"></span>` : ''}</td>`).join('')}${ed ? `<td class="x"><button class="btn sm d" data-del="${i}" title="Remove row">✕</button></td>` : ''}</tr>`).join('');
  return `<div class="child tscroll"><table class="tbl"><thead><tr><th class="rn">#</th>${ths}${ed ? '<th></th>' : ''}</tr></thead><tbody>${trs || `<tr><td colspan="99" class="empty" style="padding:14px">No rows</td></tr>`}</tbody></table></div>
   ${ed ? `<button class="btn sm" style="margin-top:8px" data-add="${f.f}">+ Add Row</button>` : ''}`;
}
// drag a row by its number to change the order (unit lists, items …)
let DRAGROW = null;
document.addEventListener('dragstart', e => { const td = e.target.closest && e.target.closest('td.rn[draggable]'); if (!td) return; const tr = td.closest('tr'); DRAGROW = { t: tr.dataset.t, i: +tr.dataset.i }; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', ''); e.dataTransfer.setDragImage(tr, 20, 20); } catch (x) {} tr.classList.add('drag'); });
document.addEventListener('dragover', e => { if (!DRAGROW) return; const tr = e.target.closest && e.target.closest('tr[data-t]'); if (!tr || tr.dataset.t !== DRAGROW.t) return; e.preventDefault(); $$('tr.over').forEach(x => x !== tr && x.classList.remove('over')); tr.classList.add('over'); });
document.addEventListener('drop', e => { if (!DRAGROW) return; const tr = e.target.closest && e.target.closest('tr[data-t]'); const d = DRAGROW; DRAGROW = null; if (!tr || tr.dataset.t !== d.t || !F || !F.doc[d.t]) return; e.preventDefault();
  const to = +tr.dataset.i; if (to === d.i) return drawForm(); const arr = F.doc[d.t]; const [x] = arr.splice(d.i, 1); arr.splice(to, 0, x); drawForm(); });
document.addEventListener('dragend', () => { DRAGROW = null; $$('tr.drag,tr.over').forEach(x => x.classList.remove('drag', 'over')); });
async function prLoad() {
  const d = F.doc; if (!d.salary_month) d.salary_month = today().slice(0, 7);
  const rows = await api('GET', '/api/payroll-drivers');
  d.lines = rows.map(x => { const r = { driver: x.driver, fleet: x.fleet, basic: x.basic, allowances: '', commission: '', overtime: '', deductions: '', advance_recovery: Math.min(x.advance, x.basic) || '' }; return r; });
  if (!d.lines.length) d.lines = [{}];
  prTotals(); drawForm();
  if (rows.length) toast(`${rows.length} active driver${rows.length > 1 ? 's' : ''} loaded with basic salary${rows.some(x => x.advance) ? ' and advance recovery' : ''}`);
}
function prTotals() {
  const d = F.doc; let g = 0, dd = 0, ad = 0, n = 0;
  (d.lines || []).forEach((r, i) => {
    const gross = (+r.basic || 0) + (+r.allowances || 0) + (+r.commission || 0) + (+r.overtime || 0);
    r.net_pay = Math.round((gross - (+r.deductions || 0) - (+r.advance_recovery || 0)) * 100) / 100;
    g += gross; dd += +r.deductions || 0; ad += +r.advance_recovery || 0; n += r.net_pay;
    const el = $(`tr[data-t="lines"][data-i="${i}"] [data-f="net_pay"]`); if (el) el.value = r.net_pay;
  });
  Object.assign(d, { total_gross: Math.round(g * 100) / 100, total_deductions: Math.round(dd * 100) / 100, total_advance: Math.round(ad * 100) / 100, total_net: Math.round(n * 100) / 100 });
  for (const k of ['total_gross', 'total_deductions', 'total_advance', 'total_net']) { const el = $(`#pg [data-f="${k}"]:not(tr [data-f])`); if (el) el.value = d[k]; }
}
async function payLoad() {
  const d = F.doc; if (F.dt !== 'Payment' || d.docstatus != 0) return;
  const kind = d.payment_type === 'Pay to Vendor' ? 'Vendor' : d.payment_type === 'Pay Driver Salary' ? 'Payroll' : (d.payment_type || 'Receive from Customer') === 'Receive from Customer' ? 'Customer' : null;
  const party = kind === 'Vendor' ? d.vendor : kind === 'Payroll' ? d.payroll : d.customer;
  if (kind === 'Payroll') {
    if (d.__only === undefined) d.__only = d.driver || ''; // opened from a driver: pay only him
    if (!d.payroll) { d.allocations = []; return drawForm(); }
    const r = await api('GET', `/api/open-entries?kind=Payroll&party=${enc(d.payroll)}&skip=${enc(d.name || '')}`);
    const ent = r.entries.filter(e => !d.__only || e.party === d.__only);
    d.allocations = ent.map(e => ({ voucher_type: 'Payroll', voucher_no: e.voucher_no, voucher_date: e.voucher_date, party: e.party, outstanding: e.outstanding, allocated: e.outstanding }));
    d.amount = Math.round(ent.reduce((t, e) => t + e.outstanding, 0) * 100) / 100;
    payTotals(); drawForm();
    toast(ent.length ? `${ent.length} driver${ent.length > 1 ? 's' : ''} · ${fmt(d.amount, 'currency')} to pay` : `${d.payroll} is already paid`);
    return;
  }
  if (d.payment_type === 'Driver Advance' && d.driver) { const r = await api('GET', `/api/driver-advance?driver=${enc(d.driver)}`); toast(`${d.driver}: advance still to recover ${fmt(r.advance, 'currency')}`); }
  if (!kind || !party) { d.allocations = []; return drawForm(); }
  const r = await api('GET', `/api/open-entries?kind=${kind}&party=${enc(party)}&skip=${enc(d.name || '')}`);
  const had = Object.fromEntries((d.allocations || []).filter(x => x && x.voucher_no && x.allocated !== '' && x.allocated != null).map(x => [x.voucher_no, x.allocated]));
  d.allocations = r.entries.map(e => ({ voucher_type: e.voucher_type, voucher_no: e.voucher_no, voucher_date: e.voucher_date, outstanding: e.outstanding, allocated: had[e.voucher_no] != null ? had[e.voucher_no] : '' }));
  d.__adv = r.advance;
  if (!(+d.amount > 0) && !Object.keys(had).length) d.amount = Math.round(r.entries.reduce((s, e) => s + e.outstanding, 0) * 100) / 100;
  if (!Object.keys(had).length) payAlloc();
  payTotals(); drawForm();
  if (!r.entries.length) toast(`${party} has nothing open${r.advance ? ' · advance ' + fmt(r.advance, 'currency') : ''}`); else if (r.advance) toast(kind === 'Driver' ? `${party} also has an advance of ${fmt(r.advance, 'currency')} (recovered in the payroll)` : `Advance available: ${fmt(r.advance, 'currency')}`);
}
function payAlloc() { let left = +F.doc.amount || 0; for (const x of F.doc.allocations || []) { const v = Math.max(0, Math.min(left, x.outstanding)); x.allocated = v ? Math.round(v * 100) / 100 : ''; left -= v; } }
function payTotals() {
  const d = F.doc, al = (d.allocations || []).reduce((s, x) => s + (+x.allocated || 0), 0), amt = +d.amount || 0;
  d.allocated_total = Math.round(al * 100) / 100; d.advance = Math.round(Math.max(0, amt - al) * 100) / 100; d.advance_used = Math.round(Math.max(0, al - amt) * 100) / 100;
  for (const k of ['allocated_total', 'advance', 'advance_used']) { const el = $(`#pg [data-f="${k}"]:not(tr [data-f])`); if (el) el.value = d[k]; }
}
function feTotals() {
  const d = F.doc; let n = 0, v = 0;
  (d.lines || []).forEach((r, i) => {
    r.vat_rate = 0;
    if (r.qty === '' || r.qty == null) r.qty = 1;
    r.amount = Math.round((+r.qty || 0) * (+r.rate || 0) * 100) / 100; r.vat_amount = Math.round(r.amount * (+r.vat_rate || 0)) / 100; r.line_total = Math.round((r.amount + r.vat_amount) * 100) / 100;
    n += r.amount; v += r.vat_amount;
    const tr = $(`tr[data-t="lines"][data-i="${i}"]`); if (tr) for (const k of ['qty', 'amount', 'vat_rate', 'vat_amount', 'line_total']) { const el = tr.querySelector(`[data-f="${k}"]`); if (el && document.activeElement !== el) el.value = r[k]; }
  });
  d.net_amount = Math.round(n * 100) / 100; d.vat_total = Math.round(v * 100) / 100; d.amount = Math.round((n + v) * 100) / 100;
  for (const k of ['net_amount', 'vat_total', 'amount']) { const el = $(`#pg [data-f="${k}"]:not(tr [data-f])`); if (el) el.value = d[k]; }
}
function target(el) {
  const tr = el.closest('tr[data-t]');
  if (tr) return { obj: F.doc[tr.dataset.t][+tr.dataset.i], table: tr.dataset.t, idx: +tr.dataset.i, cm: meta(F.m.fields.find(x => x.f === tr.dataset.t).o) };
  return { obj: F.doc, cm: F.m };
}
function bindForm() {
  const page = $('#pg');
  page.addEventListener('input', e => {
    const el = e.target; if (!el.dataset.f || el.dataset.up) return;
    const { obj, cm } = target(el); const f = cm.fields.find(x => x.f === el.dataset.f);
    obj[el.dataset.f] = f && f.t === 'check' ? (el.checked ? 1 : 0) : el.value;
    if (el.dataset.code) delete el.dataset.code;
    if (el.dataset.link) linkSearch(el);
  });
  page.addEventListener('change', async e => {
    const el = e.target; if (!el.dataset.f) return;
    const t = target(el);
    if (el.dataset.up) return upload(el, t.obj);
    if (el.type === 'checkbox') t.obj[el.dataset.f] = el.checked ? 1 : 0;
    if (!el.dataset.link) await trigger(el.dataset.f, t);
  });
  page.addEventListener('click', async e => {
    const el = e.target.closest('[data-a],[data-add],[data-del],[data-zoom],[data-clear],[data-open]'); if (!el) return;
    if (el.dataset.open) return go(`#/form/${enc(el.dataset.open)}/${enc(el.dataset.code || el.value)}`);
    if (el.dataset.zoom) return zoom(el.dataset.zoom);
    if (el.dataset.clear) { F.doc[el.dataset.clear] = ''; return drawForm(); }
    if (el.dataset.add) { F.doc[el.dataset.add].push(defaultsRow(el.dataset.add)); return drawForm(); }
    if (el.dataset.del) { const tr = el.closest('tr'); F.doc[tr.dataset.t].splice(+tr.dataset.i, 1); return drawForm(); }
    action(el.dataset.a);
  });
  page.addEventListener('keydown', e => {
    if (e.target.dataset.link) {
      const dd = e.target.nextElementSibling; const items = $$('div', dd); let i = items.findIndex(x => x.classList.contains('on'));
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items.forEach(x => x.classList.remove('on')); i = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1); if (items[i]) items[i].classList.add('on'); }
      if (e.key === 'Enter' && i >= 0) { e.preventDefault(); items[i].dispatchEvent(new MouseEvent('mousedown')); }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (editable()) action('save'); }
  });
  refreshAvail();
}
function defaultsRow(tf) {
  const r = {}; const d = F.doc;
  const cm = meta(F.m.fields.find(x => x.f === tf).o);
  if (d.default_warehouse && cm.fields.some(x => x.f === 'warehouse')) r.warehouse = d.default_warehouse;
  return r;
}
let lsT; const LCACHE = new Map(); const ITN = {}; // item code → item name (item boxes show the name)
async function itemNames() {
  const els = $$('#pg input[data-link="Item"][data-code]'); const miss = [...new Set(els.map(e => e.dataset.code).filter(c => !ITN[c]))];
  if (miss.length) { try { Object.assign(ITN, await api('GET', '/api/item-names?codes=' + enc(miss.join('\n')))); } catch (e) {} }
  for (const e of els) if (ITN[e.dataset.code] && document.activeElement !== e) e.value = ITN[e.dataset.code];
}
function linkSearch(el, full) {
  clearTimeout(lsT);
  const qv = full ? '' : el.value;
  lsT = setTimeout(async () => {
    const dd = el.nextElementSibling;
    try {
      const tr = el.closest('tr'), rowItem = el.dataset.link === 'UoM' && tr && tr.querySelector('[data-f=item]') ? (tr.querySelector('[data-f=item]').dataset.code || tr.querySelector('[data-f=item]').value) : '';
      const prof = el.dataset.link === 'UoM' && !rowItem ? (($('#pg [data-f=unit_profile]') || {}).value || '') : '';
      const needItem = el.dataset.link === 'UoM' && tr && tr.querySelector('[data-f=item]') && !rowItem;
      const ck = el.dataset.link + '|' + qv + '|' + rowItem + '|' + prof; let rows = needItem ? { t: Date.now(), r: [] } : LCACHE.get(ck);
      if (!rows || Date.now() - rows.t > 30000) { rows = { t: Date.now(), r: await api('GET', `/api/link/${enc(el.dataset.link)}?q=${enc(qv)}${rowItem ? '&item=' + enc(rowItem) : ''}${prof ? '&profile=' + enc(prof) : ''}`) }; LCACHE.set(ck, rows); }
      rows = rows.r;
      if (el.dataset.link === 'Item') for (const r of rows) if (r.title) ITN[r.name] = r.title;
      dd.innerHTML = rows.map(r => `<div data-v="${esc(r.name)}" class="${r.name === el.value ? 'on' : ''}"><span class="${r.title && r.title !== r.name && !/^=|base unit/.test(r.title) ? 'two' : ''}">${r.title && r.title !== r.name && !/^=|base unit/.test(r.title) ? `<b>${esc(r.title)}</b><small>${esc(r.name)}</small>` : `${esc(r.name)}${r.title && r.title !== r.name ? ` <small>${esc(r.title)}</small>` : ''}`}</span>${r.stock !== undefined ? `<small class="${r.stock > 0 ? 'stk' : ''}">${fmt(r.stock, 'float')} ${esc(r.uom || '')}</small>` : ''}</div>`).join('') +
        (needItem ? '<div style="color:var(--mu)">Choose the item first: its units come from its Unit Profile</div>' : '') ||
        (meta(el.dataset.link) && el.dataset.link !== 'UoM' && perm(el.dataset.link, 'create') ? `<div data-new="1" style="color:var(--g2)">+ Create new ${esc(el.dataset.link)}</div>` : '') || '<div style="color:var(--mu)">No match</div>';
      const rc = el.getBoundingClientRect();
      Object.assign(dd.style, { display: 'block', position: 'fixed', left: rc.left + 'px', top: (rc.bottom + 2) + 'px', width: Math.max(rc.width, 280) + 'px', right: 'auto' });
      if (rc.bottom + 270 > innerHeight && rc.top > 270) { dd.style.top = 'auto'; dd.style.bottom = (innerHeight - rc.top + 2) + 'px'; } else dd.style.bottom = 'auto';
      $$('div', dd).forEach(d => d.onmousedown = async ev => {
        ev.preventDefault();
        if (d.dataset.new) { window.open(`#/form/${enc(el.dataset.link)}/new`, '_blank'); return; }
        const t = target(el); t.obj[el.dataset.f] = d.dataset.v; el.value = d.dataset.v; dd.style.display = 'none';
        if (el.dataset.link === 'Item') { el.dataset.code = d.dataset.v; el.title = d.dataset.v; if (ITN[d.dataset.v]) el.value = ITN[d.dataset.v]; }
        if (F && F.dt === 'BOM' && el.dataset.f === 'item' && !F.doc.bom_name) { F.doc.bom_name = ITN[d.dataset.v] || d.dataset.v; const b = $('#pg [data-f="bom_name"]'); if (b) b.value = F.doc.bom_name; }
        await trigger(el.dataset.f, t);
      });
    } catch (e) {}
  }, 120);
}
async function trigger(f, t) {
  const d = F.doc, dt = F.dt;
  if (dt === '__report') { if (F.onLink) F.onLink(); return; }
  try {
    if (t.table) {
      const r = t.obj;
      if (f === 'item' && r.item) {
        const it = await api('GET', `/api/value/Item/${enc(r.item)}`);
        if (t.cm.fields.some(x => x.f === 'uom')) r.uom = it.stock_uom;
        if (t.cm.fields.some(x => x.f === 'rate') && !r.rate && it.standard_rate) r.rate = it.standard_rate;
        if (dt === 'Production Order' && t.table === 'finished_items' && !r.uom && it.uoms && it.uoms[0]) r.uom = it.uoms[0].uom;
        return drawForm();
      }
      if (['qty', 'rate'].includes(f) && t.cm.fields.some(x => x.f === 'amount')) { r.amount = Math.round((+r.qty || 0) * (+r.rate || 0) * 100) / 100; const el = $(`tr[data-t="${t.table}"][data-i="${t.idx}"] [data-f="amount"]`); if (el) el.value = r.amount; }
      if (dt === 'Fleet Expense' && t.table === 'lines') feTotals();
      if (dt === 'Payment' && t.table === 'allocations') { payTotals(); if (d.payment_type === 'Pay Driver Salary') { d.amount = d.allocated_total; const el = $('#pg [data-f="amount"]:not(tr [data-f])'); if (el) el.value = d.amount; } }
      if (dt === 'Payroll' && t.table === 'lines') {
        if (f === 'driver' && r.driver) { const x = await api('GET', `/api/driver-advance?driver=${enc(r.driver)}&skip=${enc(d.name || '')}`); r.basic = x.salary; r.fleet = r.fleet || x.fleet; r.advance_recovery = Math.min(x.advance, x.salary) || ''; if (x.advance) toast(`${r.driver}: open advance ${fmt(x.advance, 'currency')}`); prTotals(); return drawForm(); }
        prTotals();
      }
      if (['qty', 'uom', 'item', 'warehouse', 's_warehouse'].includes(f)) refreshAvail();
      if (['uom', 'warehouse', 's_warehouse', 't_warehouse'].includes(f)) return;
      return;
    }
    if (f === 'fleet' && d.fleet && ('driver' in d || F.m.fields.some(x => x.f === 'driver')) && !d.driver) {
      const fl = await api('GET', `/api/value/Fleet/${enc(d.fleet)}`); if (fl.default_driver) { d.driver = fl.default_driver; return drawForm(); }
    }
    if (f === 'driver' && d.driver && F.m.fields.some(x => x.f === 'fleet') && !d.fleet) {
      const dr = await api('GET', `/api/value/Driver/${enc(d.driver)}`); if (dr.default_fleet) { d.fleet = dr.default_fleet; return drawForm(); }
    }
    if (dt === 'Payment' && (f === 'customer' || f === 'vendor' || f === 'driver' || f === 'payroll' || f === 'payment_type')) { if (f !== 'driver') d.__only = ''; return payLoad(); }
    if (dt === 'Payment' && f === 'amount') { payAlloc(); payTotals(); return drawForm(); }
    if (dt === 'Item' && f === 'item_type' && d.__new && (!d.item_code || d.__autocode === d.item_code)) {
      const r = await api('GET', '/api/next-code?type=' + enc(d.item_type)); d.item_code = d.__autocode = r.code; return drawForm();
    }
    if (dt === 'Item' && f === 'unit_profile' && d.unit_profile) {
      const pr = await api('GET', `/api/value/Unit%20Profile/${enc(d.unit_profile)}`); if (pr.base_uom) d.stock_uom = pr.base_uom; return drawForm();
    }
    if (dt === 'Driver Salary' && f === 'driver' && d.driver) {
      const dr = await api('GET', `/api/value/Driver/${enc(d.driver)}`); if (dr.monthly_salary && !+d.basic) d.basic = dr.monthly_salary; if (dr.default_fleet && !d.fleet) d.fleet = dr.default_fleet; return drawForm();
    }
    if (f === 'default_warehouse' && d.default_warehouse) { for (const r of d.items || []) if (!r.warehouse) r.warehouse = d.default_warehouse; return drawForm(); }
    if (dt === 'Production Order' && (f === 'bom' || f === 'batch_qty') && d.bom) {
      const b = await api('GET', `/api/value/BOM/${enc(d.bom)}`);
      if (!+d.batch_qty) d.batch_qty = b.qty;
      const k = (+d.batch_qty || b.qty) / (b.qty || 1);
      const old = {}; for (const r of d.raw_items || []) old[r.item] = r.s_warehouse;
      d.raw_items = b.items.map(r => ({ item: r.item, qty: Math.round(r.qty * k * 1000) / 1000, uom: r.uom, s_warehouse: old[r.item] || '' }));
      if (!(d.finished_items || []).some(r => r.item)) d.finished_items = [{ item: b.item, qty: '', uom: '' }];
      for (const k of ['scrap_type', 'scrap_item', 'scrap_warehouse']) d[k] = b[k];
      d.scrap_value = b.scrap_type === 'Fixed Qty' ? Math.round((+b.scrap_value || 0) * k * 1000) / 1000 : b.scrap_value;
      return drawForm();
    }
    if (RERENDER.has(f)) drawForm();
  } catch (e) { err(e); }
}
let avT;
function refreshAvail() {
  clearTimeout(avT);
  avT = setTimeout(() => {
    for (const tf of F.m.fields.filter(x => x.t === 'table')) {
      const cm = meta(tf.o); const sc = stockCol(cm); if (!sc || F.doc.docstatus != 0) continue;
      (F.doc[tf.f] || []).forEach(async (r, i) => {
        const el = $(`tr[data-t="${tf.f}"][data-i="${i}"] [data-avl]`); if (!el) return;
        if (!r.item || !r[sc]) { el.textContent = ''; return; }
        try { const s = await api('GET', `/api/stock?item=${enc(r.item)}&warehouse=${enc(r[sc])}&uom=${enc(r.uom || '')}`); const u = r.uom || s.base_uom; el.textContent = `Available: ${fmt(s.qty, 'float')} ${u}` + (u !== s.base_uom || s.packages ? ` · total ${fmt(s.total_base, 'float')} ${s.base_uom}` : ''); el.classList.toggle('low', (u === s.base_uom && s.packages ? s.total_base : s.qty) < +r.qty); } catch (e) {}
      });
    }
  }, 250);
}
async function upload(el, obj) {
  const file = el.files[0]; if (!file) return;
  try {
    let data;
    if (file.type.startsWith('image/') && file.size > 400e3) data = await shrink(file);
    else data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
    const r = await api('POST', '/api/upload', { name: file.type.startsWith('image/') && data.startsWith('data:image/jpeg') ? 'photo.jpg' : file.name, data });
    obj[el.dataset.f] = r.url; toast('Uploaded', 'ok'); drawForm();
  } catch (e) { err(e); }
}
function shrink(file) {
  return new Promise((ok, no) => {
    const img = new Image(); img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.82));
    }; img.onerror = no; img.src = URL.createObjectURL(file);
  });
}
function zoom(src) { const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="card"><img src="${esc(src)}"></div>`; d.onclick = () => d.remove(); document.body.appendChild(d); }
const HIST = [];

// where to go after save: the page the user came from (skipping this same form), else the list of this document
const backTo = dt => {
  const here = curRoute().split('?')[0];
  const isSelf = h => h.split('?')[0] === here || h.startsWith(`#/form/${enc(dt)}/`) || h.startsWith(`#/form/${dt}/`);
  for (let i = HIST.length - 1; i >= 0; i--) if (!isSelf(HIST[i])) return HIST[i];
  return (dt === 'User' || dt === 'Role') ? '#/settings/users' : '#/list/' + enc(dt);
};
function goBack(dt) { const t = backTo(dt); const i = HIST.lastIndexOf(t); if (i >= 0) HIST.splice(i); if (curRoute() === t) route(); else go(t); }
let BUSY = false;
async function action(a) {
  if (BUSY) return;
  BUSY = true; $$('#pg .bar .btn').forEach(b => b.disabled = true);
  try { await doAction(a); } finally { BUSY = false; $$('#pg .bar .btn').forEach(b => b.disabled = false); }
}
async function doAction(a) {
  const { dt, doc } = F;
  try {
    if (a === 'save') {
      const body = JSON.parse(JSON.stringify(doc)); delete body.__new;
      const r = doc.__new ? await api('POST', `/api/doc/${enc(dt)}`, body) : await api('PUT', `/api/doc/${enc(dt)}/${enc(doc.name)}`, body);
      toast(`${r.name} saved`, 'ok');
      return goBack(dt);
    }
    if (a === 'savesubmit') {
      const body = JSON.parse(JSON.stringify(doc)); delete body.__new;
      const r = doc.__new ? await api('POST', `/api/doc/${enc(dt)}`, body) : await api('PUT', `/api/doc/${enc(dt)}/${enc(doc.name)}`, body);
      F.doc = r; if (doc.__new) setRoute(`#/form/${enc(dt)}/${enc(r.name)}`);
      if (!await askBox(`${F.m.approve ? 'Approve' : 'Submit'} ${r.name}? After this only an authorised user can edit or cancel it.`)) { toast(`${r.name} saved as draft`, 'ok'); return drawForm(); }
      try { await api('POST', `/api/doc/${enc(dt)}/${enc(r.name)}/submit`); } catch (e) { err(e); return drawForm(); }
      toast(`${r.name} ${F.m.approve ? 'approved' : 'submitted'}`, 'ok'); return goBack(dt);
    }
    if (a === 'submit') {
      if (editable()) { const body = JSON.parse(JSON.stringify(doc)); await api('PUT', `/api/doc/${enc(dt)}/${enc(doc.name)}`, body); }
      if (!await askBox(`${F.m.approve ? 'Approve' : 'Submit'} ${doc.name}? After this only an authorised user can edit or cancel it.`)) return;
      await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/submit`); toast(`${doc.name} ${F.m.approve ? 'approved' : 'submitted'}`, 'ok'); return goBack(dt);
    }
    if (a === 'cancel') { if (!await askBox(`Cancel ${doc.name}? Stock / amounts will be reversed.`)) return; F.doc = await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/cancel`); toast('Cancelled'); return drawForm(); }
    if (a === 'amend') { const r = await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/amend`); toast('New draft created: ' + r.name, 'ok'); return go(`#/form/${enc(dt)}/${enc(r.name)}`); }
    if (a === 'delete') { if (!await askBox(`Delete ${doc.name}?\n\nIt goes to Settings › Recycle Bin and can be restored from there.`)) return; await api('DELETE', `/api/doc/${enc(dt)}/${enc(doc.name)}`); toast(`${doc.name} moved to the Recycle Bin`); return goBack(dt); }
    if (a === 'close') return goBack(dt);
    if (a === 'edit') {
      const auth = ME.user.is_admin || perm(dt, 'cancel');
      const why = await askBox('', { title: auth ? `Edit ${doc.name}` : `Ask to edit ${doc.name}`, input: 1, rows: 3, ok: auth ? 'Open for editing' : 'Send request',
        placeholder: auth ? 'Reason for the edit (e.g. qty 100 written as 1000)' : 'Why must it be edited? An authorised user will check and open it.' });
      if (!why) return;
      const r = await api('POST', `/api/doc/${enc(dt)}/${enc(doc.name)}/edit`, { reason: why });
      if (r.requested) { toast('Edit request sent to the authorised user', 'ok'); F.doc.status = 'Edit Requested'; return drawForm(); }
      toast(`${doc.name} is open for editing`, 'ok');
      setRoute(`#/form/${enc(dt)}/${enc(r.name)}`); return renderForm(dt, r.name, new URLSearchParams());
    }
    if (a === 'dispatch' || a === 'delivered') {
      let rec = null;
      if (a === 'delivered') { rec = await askBox('', { title: `Delivered ${doc.name}`, input: 1, placeholder: 'Received by (name / phone)', ok: 'Mark Delivered' }); if (!rec) return; }
      else if (!await askBox(`Goods of ${doc.name} left the store?`, { title: 'Dispatched from Store', ok: 'Yes, dispatched' })) return;
      F.doc = await api('POST', `/api/delivery/${enc(doc.name)}/status`, { status: a === 'delivered' ? 'Delivered' : 'Dispatched', receiver: rec });
      toast(a === 'delivered' ? 'Marked Delivered' : 'Marked Dispatched', 'ok'); return drawForm();
    }
    if (a === 'print') return window.open(`/print/${enc(dt)}/${enc(doc.name)}`, '_blank');
    if (a === 'dup') {
      const c = JSON.parse(JSON.stringify(doc));
      for (const k of ['name', 'id', 'docstatus', 'owner', 'created', 'modified', 'status', 'new_password']) delete c[k];
      if (F.m.key) c[F.m.key] = c[F.m.key] + ' (copy)';
      if ('posting_date' in c) c.posting_date = today();
      for (const f of F.m.fields.filter(f => f.t === 'table')) c[f.f] = (c[f.f] || []).map(r => { const o = {}; for (const cf of meta(f.o).fields) o[cf.f] = r[cf.f]; return o; });
      c.docstatus = 0; c.__new = 1; F.doc = c; setRoute(`#/form/${enc(dt)}/new`); drawForm();
    }
  } catch (e) { err(e); }
}

/* ---------------- reports ---------------- */
// group rows (chart of accounts): a heading row with sub-totals, then its accounts (can be collapsed)
function treeRows(o) {
  const out = [], seen = {};
  for (const r of o.rows) {
    if (!seen[r.__grp]) { seen[r.__grp] = { __head: r.__grp, __n: 0 }; out.push(seen[r.__grp]); }
    const h = seen[r.__grp]; h.__n++;
    for (const c of o.columns.slice(2)) h[c.f] = Math.round(((h[c.f] || 0) + (+r[c.f] || 0)) * 100) / 100;
    out.push(r);
  }
  return out;
}
function renderReports() {
  const cats = ['Summary', 'Item', 'Warehouse', 'Production', 'Driver', 'Fleet'];
  shell([['Overview', '#/'], ['Reports']], `<div class="ph"><div><h1>Reports</h1><p>Item · Warehouse · Production · Driver · Fleet</p></div></div>
   ${cats.map(c => { const rs = ME.reports.filter(r => r.category === c); return rs.length ? `<h2 class="sec">${c}</h2><div class="scs">${rs.map(r => `<a class="sc" href="#/report/${r.name}"><span class="sci">${ic(CATI[c] || 'chart', CATC[c] || '#2563eb')}</span><span class="sct"><b>${esc(r.label.replace(/\s*\(.*\)/, ''))}</b><small>${esc((r.label.match(/\((.*)\)/) || [, c])[1])}</small></span></a>`).join('')}</div>` : ''; }).join('')}`, 'm/Reports');
}
async function renderReport(name, qs) {
  const R = ME.reports.find(r => r.name === name); if (!R) return go('#/m/Reports');
  const f = {}; for (const x of R.filters) f[x.f] = qs.get(x.f) || x.d || '';
  // dates: current month by default (first day … today)
  const td = today(); if ('from_date' in f && !f.from_date) f.from_date = td.slice(0, 8) + '01'; if ('to_date' in f && !f.to_date) f.to_date = td;
  shell([['Overview', '#/'], ['Reports', '#/m/Reports'], [short(R.label)]], `<div class="bar"><h1>${titleH(R.label)}</h1><button class="btn" id="xl">⬇ Excel</button><button class="btn" onclick="print()">🖨 Print / PDF</button></div>
   <div class="card noprint" style="margin-bottom:12px"><div class="filters rf">${'from_date' in f ? `<div class="fld"><label>Period</label><select class="inp" id="per">${['Custom', 'This Week', 'This Month', 'Last Month', 'This Year', 'Last Year', 'All Time'].map(o => `<option>${o}</option>`).join('')}</select></div>` : ''}${R.filters.map(x => `<div class="fld"><label>${esc(short(x.l))}</label>${fieldHtml(Object.assign({}, x, { req: 0 }), f, true, true)}</div>`).join('')}</div>
   <button class="btn p" id="run">▶ Run Report</button></div><div id="out"><div class="empty">Loading…</div></div>`);
  F = { dt: '__report', m: { fields: R.filters }, doc: f };
  const page = $('#pg');
  page.addEventListener('input', e => { const el = e.target; if (!el.dataset.f) return; f[el.dataset.f] = el.value; if (el.dataset.link) linkSearch(el); });
  page.addEventListener('change', e => { const el = e.target; if (el.dataset.f && !el.dataset.link) { f[el.dataset.f] = el.value; run(); } });
  $('#run').onclick = run;
  if ($('#per')) $('#per').onchange = e => {
    const v = e.target.value, d = new Date(), y = d.getFullYear(), m = d.getMonth(), iso = x => new Date(x.getTime() - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const R2 = { 'This Week': [new Date(y, m, d.getDate() - d.getDay()), d], 'This Month': [new Date(y, m, 1), d], 'Last Month': [new Date(y, m - 1, 1), new Date(y, m, 0)], 'This Year': [new Date(y, 0, 1), d], 'Last Year': [new Date(y - 1, 0, 1), new Date(y - 1, 11, 31)] }[v];
    if (v === 'Custom') return;
    f.from_date = R2 ? iso(R2[0]) : '0001-01-01'; if ('to_date' in f) f.to_date = R2 ? iso(R2[1]) : today();
    for (const k of ['from_date', 'to_date']) { const el = $(`#pg [data-f="${k}"]`); if (el) el.value = f[k]; }
    run();
  };
  page.addEventListener('change', e => { if (e.target.dataset && /^(from|to)_date$/.test(e.target.dataset.f || '') && $('#per')) { $('#per').value = 'Custom'; } }, true);
  $('#xl').onclick = () => { location.href = `/api/report/${name}?format=xlsx&filters=${enc(JSON.stringify(f))}`; };
  F.onLink = run;
  async function run() {
    const p = new URLSearchParams(); for (const [k, v] of Object.entries(f)) if (v) p.set(k, v); setRoute(`#/report/${name}?${p}`);
    try {
      const o = await api('GET', `/api/report/${name}?filters=${enc(JSON.stringify(f))}`);
      const filt = Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${esc((R.filters.find(x => x.f === k) || {}).l || k)}: <b>${esc(v)}</b>`).join(' · ');
      if (!o.rows.length) { $('#out').innerHTML = `<div class="card empty">No data for these filters.</div>`; return; }
      const num = c => ['currency', 'float', 'int'].includes(c.t);
      let chart = '';
      if (o.chart) { const mx = Math.max(...o.rows.map(r => +r[o.chart.value] || 0)) || 1; chart = `<div class="card chart">${o.rows.slice(0, 15).map(r => `<div class="r"><span>${esc(r[o.chart.label])}</span><div class="b" style="width:${(+r[o.chart.value] || 0) / mx * 100}%"></div><b style="text-align:right">${fmt(r[o.chart.value], 'currency')}</b></div>`).join('')}</div>`; }
      $('#out').innerHTML = `<div style="margin:0 0 8px;color:var(--mu);font-size:12.5px"><b style="color:var(--tx)">${esc(ME.company.company_name)}</b> · ${esc(o.label)} ${filt ? '· ' + filt : ''}</div>${chart}
       <div class="tscroll"><table class="tbl resp"><thead><tr>${o.columns.map(c => `<th class="${num(c) ? 'n' : ''}">${esc(c.l)}</th>`).join('')}</tr></thead><tbody>
       ${(o.tree ? treeRows(o) : o.rows).map(r => r.__head ? `<tr class="grp" data-g="${esc(r.__head)}"><td colspan="2"><b><i class="tg">▾</i> ${esc(r.__head)}</b> <small style="color:var(--mu)">(${r.__n})</small></td>${o.columns.slice(2).map(c => `<td class="n"><b>${r[c.f] ? esc(fmt(r[c.f], c.t)) : ''}</b></td>`).join('')}</tr>` : `<tr class="${r.__cls ? 'rw-' + r.__cls : ''}"${r.__grp ? ` data-pg="${esc(r.__grp)}"` : ''}>${o.columns.map(c => { let v = c.f === 'voucher_type' ? esc(dn(r[c.f])) : esc(fmt(r[c.f], c.t));
         if (c.link && r[c.f]) { const ldt = c.link === 'voucher_type' ? r.voucher_type : c.link === 'kind' ? r.kind : c.link; if (ldt && meta(ldt)) v = `<a href="#/form/${enc(ldt)}/${enc(r[c.f])}">${v}</a>`; }
         if (c.t === 'image') v = r[c.f] ? `<a href="#" data-zoom="${esc(r[c.f])}">📎 view</a>` : '';
         if (c.f === 'status') v = `<span class="badge ${esc(r[c.f])}">${v}</span>`;
         return `<td data-l="${esc(c.l)}" class="${num(c) ? 'n' : ''}">${v}</td>`; }).join('')}</tr>`).join('')}</tbody>
       ${o.totals ? `<tfoot><tr>${o.columns.map((c, i) => `<td class="${num(c) ? 'n' : ''}" data-l="${esc(c.l)}">${i === 0 ? 'Total' : c.f in o.totals ? fmt(o.totals[c.f], c.t) : ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>
       <div class="meta">${o.rows.length} rows · printed ${new Date().toLocaleString()}</div>`;
      if (o.tree) {
        $('#out').insertAdjacentHTML('afterbegin', `<div class="noprint" style="display:flex;gap:8px;margin-bottom:8px"><button class="btn sm" id="tx1">▾ Expand all</button><button class="btn sm" id="tx0">▸ Collapse all</button></div>`);
        const tog = (g, open) => { const h = $(`#out tr.grp[data-g="${CSS.escape(g)}"]`); if (!h) return; h.classList.toggle('shut', !open); h.querySelector('.tg').textContent = open ? '▾' : '▸'; $$(`#out tr[data-pg="${CSS.escape(g)}"]`).forEach(x => x.style.display = open ? '' : 'none'); };
        $$('#out tr.grp').forEach(h => h.onclick = () => tog(h.dataset.g, h.classList.contains('shut')));
        $('#tx1').onclick = () => $$('#out tr.grp').forEach(h => tog(h.dataset.g, true));
        $('#tx0').onclick = () => $$('#out tr.grp').forEach(h => tog(h.dataset.g, false));
      }
      $$('#out [data-zoom]').forEach(a => a.onclick = e => { e.preventDefault(); zoom(a.dataset.zoom); });
    } catch (e) { $('#out').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
  }
  run();
}

/* ---------------- settings ---------------- */
async function renderSettings(sec) {
  const adm = ME.user.is_admin;
  const tabs = SETTINGS_LINKS();
  if (!tabs.some(t => t[0] === sec)) sec = tabs[0][0];
  shell([['Overview', '#/'], ['Settings'], [tabs.find(t => t[0] === sec)[1]]], `<div class="ph"><div><h1>${esc(tabs.find(t => t[0] === sec)[1])}</h1><p>Settings</p></div></div><div id="sp"></div>`, 'settings/' + sec);
  const sp = $('#sp');
  try {
    if (sec === 'company') {
      const [c, dfs, L] = await Promise.all([api('GET', '/api/settings/company'), api('GET', '/api/settings/date-formats').catch(() => ({ choices: ['auto'], pc: '', sample: [''] })), countries()]);
      if (!c.country) c.country = ctryFromMobile(L, c.phone) || L.guess || '';
      const fs = [['company_name', 'Company Name *'], ['address', 'Address'], ['phone', 'Mobile *'], ['email', 'E-mail *'], ['tax_id', 'VAT / Tax No'], ['cr_no', 'CR No'], ['currency', 'Currency (e.g. SAR, PKR)'], ['vat_rate', 'VAT % (e.g. 15)']];
      sp.innerHTML = `<div class="card">${REQ_HINT}<div class="grid">${fs.map(([k, l]) => `<div class="fld"><label>${l}</label><input class="inp" data-k="${k}" value="${esc(c[k])}"${k === 'email' ? ' type="email" placeholder="name@example.com"' : k === 'phone' ? ' placeholder="+966 5x xxx xxxx"' : ''}></div>`).join('')}
        <div class="fld"><label>Country *</label><select class="inp" data-k="country">${ctryOpts(L, c.country)}</select></div>
        <div class="fld"><label>VAT Registered (VAT on expense bills is recoverable)</label><select class="inp" data-k="vat_registered"><option value="0" ${+c.vat_registered ? '' : 'selected'}>No — VAT is part of the expense</option><option value="1" ${+c.vat_registered ? 'selected' : ''}>Yes — VAT goes to VAT Input</option></select></div>
        <div class="fld"><label>Date Format</label><select class="inp" data-k="date_format" id="dfmt">${dfs.choices.map((f, i) => `<option value="${f}" ${(c.date_format || 'auto') === f ? 'selected' : ''}>${f === 'auto' ? 'Auto — same as this PC (' + esc(dfs.pc) + ')' : esc(f)} · ${esc(dfs.sample[i])}</option>`).join('')}</select></div>
        <div class="fld"><label>Logo (used in print templates as {{company.logo}})</label><div class="img">${c.logo ? `<img src="${esc(c.logo)}">` : ''}<label class="btn sm">Upload Logo<input type="file" accept="image/*" id="logo" hidden></label></div></div></div>
        <p><button class="btn p" id="sv">💾 Save</button></p></div>`;
      $('#logo').onchange = async e => { const f = e.target.files[0]; const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); const r = await api('POST', '/api/upload', { name: f.name, data }); c.logo = r.url; await api('PUT', '/api/settings/company', c); renderSettings('company'); };
      $('#sv').onclick = async () => { for (const el of $$('[data-k]', sp)) c[el.dataset.k] = el.value; try { ME.company = await api('PUT', '/api/settings/company', c); ME.date_format = ME.company.date_pattern || ME.date_format; delete ME.company.date_pattern; toast('Company settings saved', 'ok'); renderSettings('company'); } catch (e) { err(e); } };
    }
    if (sec === 'users') {
      // drivers only when Fleet is on — users and roles never depend on it
      const fleetOn = !!(meta('Driver') && +ME.modules.fleet);
      const [us, rs, ds] = await Promise.all([api('GET', '/api/doc/User?limit=200'), api('GET', '/api/doc/Role?limit=200'), fleetOn ? api('GET', '/api/doc/Driver?limit=200').catch(() => ({ rows: [] })) : Promise.resolve(null)]);
      const box = (title, subt, dt, rows, cols) => `<div class="panel" style="margin-bottom:16px"><div class="panel-h"><div><b>${title}</b><small>${subt}</small></div><a class="btn p sm" href="#/form/${dt}/new">+ New ${dt}</a></div>
        ${rows.length ? `<div class="tscroll flat"><table class="tbl resp"><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="click" data-h="#/form/${dt}/${enc(r.name)}">${cols.map(c => `<td data-l="${c[1]}">${c[2] ? c[2](r) : esc(r[c[0]] == null ? '' : r[c[0]])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">None yet</div>'}</div>`;
      sp.innerHTML = `<div class="note"><b>How security works:</b> 1) Create a <b>Role</b> and tick what it may do per document (Read / Create / Edit / Submit-Approve / Cancel / Delete, "Only Own Records"). 2) Create a <b>User</b>, set a password and give Roles; optionally restrict to warehouses (e.g. a store keeper only for Raw Store 1). Ready roles: <b>Store Keeper</b>, Store Manager, Viewer…${fleetOn ? ' 3) For a driver login: give the user role <b>Driver</b> and set him as "Login User" on the Driver.' : ''}</div>
        ${box('Users', 'Who can login', 'User', us.rows, [['username', 'Username', r => `<span class="lnk">${esc(r.name)}</span>`], ['full_name', 'Full Name'], ['enabled', 'Status', r => `<span class="badge ${+r.enabled ? 'Active' : 'Disabled'}">${+r.enabled ? 'Enabled' : 'Disabled'}</span>`]])}
        ${box('Roles & Permissions', 'What each role can do', 'Role', rs.rows, [['role_name', 'Role', r => `<span class="lnk">${esc(r.name)}</span>`], ['all_reports', 'All Reports', r => +r.all_reports ? 'Yes' : '—']])}
        ${ds && box('Drivers', 'Link a driver to his login user', 'Driver', ds.rows, [['driver_name', 'Driver', r => `<span class="lnk">${esc(r.name)}</span>`], ['phone', 'Phone'], ['default_fleet', 'Fleet'], ['status', 'Status', r => `<span class="badge ${esc(r.status)}">${esc(r.status || '')}</span>`]]) || ''}`;
      $$('#sp tr.click').forEach(tr => tr.onclick = () => go(tr.dataset.h));
    }
    if (sec === 'modules') {
      const md = await api('GET', '/api/modules');
      const L = [['inventory', 'Inventory (base, always on)', 'Items, warehouses, unit profiles, transfers, opening stock and stock reports.', 'box'],
        ['purchase', 'Receiving', 'Goods receipts from vendors: which material was placed in which warehouse. With Fleet on: how it came (vendor / own fleet / hired vehicle).', 'cart'],
        ['delivery', 'Delivery', 'Delivery orders to customers. With Fleet on: own fleet, hired vehicle or customer pickup.', 'deliver'],
        ['fleet', 'Fleet', 'Own vehicles, hired vehicles, drivers & salaries, expenses, income, partners. Works alone too.', 'truck'],
        ['manufacturing', 'Manufacturing', 'BOM with scrap / recycle and production orders. Needs only Inventory.', 'factory'],
        ['prices', 'Prices & Stock Value (optional)', 'Rate / amount / stock value of goods. Off = store keeper mode, quantities only. Fleet rent per round, salaries and expenses always stay.', 'money']];
      sp.innerHTML = `<div class="note">Turn on only what this company uses — every module works on its own. A module that is off is hidden everywhere (menu, home, search, reports, permissions). Its old data is <b>not deleted</b> – turn it on again and everything is back.</div>
        <div class="panel" style="max-width:820px">${L.map(([k, t, d, i]) => `<label class="mrow"><span class="sci">${({ inventory: 'Inventory', purchase: 'Purchase', delivery: 'Sales', fleet: 'Fleet', manufacturing: 'Manufacturing' })[k] ? appIc(({ inventory: 'Inventory', purchase: 'Purchase', delivery: 'Sales', fleet: 'Fleet', manufacturing: 'Manufacturing' })[k]) : ic(i, '#159447')}</span><span class="sct"><b>${t}</b><small>${d}</small></span><span class="sw"><input type="checkbox" data-m="${k}" ${+md[k] ? 'checked' : ''} ${k === 'inventory' ? 'disabled' : ''}><i></i></span></label>`).join('')}</div>
        <p><button class="btn p" id="msv">💾 Save Modules</button></p>`;
      const sync = e => modCascade(k => $(`[data-m=${k}]`, sp), e.target.dataset.m, e.target.checked);
      $$('[data-m]', sp).forEach(c => c.onchange = sync);
      $('#msv').onclick = async () => { const o = {}; $$('[data-m]', sp).forEach(c => o[c.dataset.m] = c.checked ? 1 : 0); try { await api('PUT', '/api/modules', o); toast('Modules saved', 'ok'); setTimeout(() => { location.href = '/green/overview'; }, 700); } catch (e) { err(e); } };
    }
    if (sec === 'demo') {
      const st = await api('GET', '/api/demo');
      sp.innerHTML = `<div class="card" style="max-width:760px">${st.loaded ? `<p><span class="badge Pending">Demo data loaded</span> &nbsp;${st.demo_records} demo records · company "${esc(st.info.company || '')}" · loaded ${esc(st.info.loaded_on || '')} (UTC)</p>
        <p style="color:var(--mu)">Remove deletes only the demo records (items, warehouses' demo stock, fleets, drivers, partners, transactions) and restores your company settings. Your own records stay.</p>
        <button class="btn d" id="dm-rm">Remove Demo Data</button>` : `<p>Load a complete example: raw materials, recipes with 12% scrap → Recycle, production in 1kg / 5kg / 20kg / Drum packages, deliveries by Fleet1 / Fleet2, fuel / oil / tyre expenses with driver reimbursement and partner withdrawals.</p>
        <div class="fld" style="max-width:420px"><label>Add demo data to company</label><input class="inp" id="dm-co" value="${esc(ME.company.company_name)}"><small style="color:var(--mu)">Company name is restored when you remove the demo.</small></div>
        <p style="margin-top:14px"><button class="btn p" id="dm-ld">Load Demo Data</button></p>${st.total_transactions ? `<div class="note" style="margin-top:12px">You already have ${st.total_transactions} transactions. Demo will be added beside them (and can be removed again).</div>` : ''}`}</div>`;
      if ($('#dm-ld')) $('#dm-ld').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Loading…'; try { await api('POST', '/api/demo/load', { company_name: $('#dm-co').value.trim() }); ME = await api('GET', '/api/me'); toast('Demo data loaded into ' + ME.company.company_name, 'ok'); go('#/'); } catch (x) { err(x); renderSettings('demo'); } };
      if ($('#dm-rm')) $('#dm-rm').onclick = async () => { if (!await askBox('Remove all demo data? Your own records stay.')) return; try { await api('POST', '/api/demo/remove'); ME = await api('GET', '/api/me'); toast('Demo data removed. Company is clean again.', 'ok'); renderSettings('demo'); } catch (x) { err(x); } };
    }
    if (sec === 'templates') {
      const ts = await api('GET', '/api/templates');
      sp.innerHTML = `<div class="note">Every printable document uses an <b>Excel (.xlsx) template</b>. Download it, design it in Excel (logo picture, colours, fonts, borders, merged cells, column widths) and upload it again.
       Use placeholders like <code>{{customer}}</code>, <code>{{company.company_name}}</code>, <code>{{company.logo}}</code>. A row with <code>{{items.item}}</code> repeats for every line item. The 2nd sheet "Help - Fields" lists all placeholders. Print → "Save as PDF" gives the PDF.</div>
       <div class="tscroll"><table class="tbl"><thead><tr><th>Document</th><th>Template</th><th></th></tr></thead><tbody>${ts.map(t => `<tr><td><b>${esc(t.doctype)}</b></td><td>${t.custom ? '<span class="badge Active">Your own template</span>' : '<span class="badge">Built-in modern template</span>'}</td>
        <td style="text-align:right"><a class="btn sm" href="/api/templates/${enc(t.doctype)}/download">⬇ Download .xlsx</a> <label class="btn sm">⬆ Upload<input type="file" accept=".xlsx" data-up="${esc(t.doctype)}" hidden></label> <button class="btn sm d" data-reset="${esc(t.doctype)}">Reset</button></td></tr>`).join('')}</tbody></table></div>`;
      $$('[data-up]', sp).forEach(el => el.onchange = async () => { const f = el.files[0]; const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); try { await api('POST', `/api/templates/${enc(el.dataset.up)}`, { data }); toast('Template uploaded', 'ok'); renderSettings('templates'); } catch (e) { err(e); } });
      $$('[data-reset]', sp).forEach(el => el.onclick = async () => { if (!await askBox('Reset to default template?')) return; await api('POST', `/api/templates/${enc(el.dataset.reset)}/reset`); toast('Reset', 'ok'); renderSettings('templates'); });
    }
    if (sec === 'backup') {
      const s = await api('GET', '/api/settings/backup');
      const inp = (k, l, t, ph) => `<div class="fld"><label>${l}</label><input class="inp" data-k="${k}" type="${t || 'text'}" value="${esc(s[k])}" placeholder="${esc(ph || '')}"></div>`;
      const chk = (k, l) => `<div class="fld chk"><input type="checkbox" data-k="${k}" ${+s[k] ? 'checked' : ''}><span>${l}</span></div>`;
      sp.innerHTML = `<div class="card"><div class="bar"><h1 style="font-size:16px">${ic('cloud', '#117a8b')} Automatic Backup</h1><button class="btn p" id="now">☁ Backup Now</button></div>
        <div class="grid">${inp('interval_hours', 'Auto backup every (hours, 0 = off)', 'number')}${inp('keep', 'Keep last copies (each place)', 'number')}
        ${inp('local_dir', 'Local backup folder', 'text', s.default_local_dir)}${inp('second_dir', 'Second folder (USB / other drive, e.g. E:\\GreenBackup)', 'text', 'optional')}</div>
        <h2 class="sec">Google Drive</h2><div class="note">One-time: Google Cloud Console → create OAuth Client (type <b>Desktop app</b> or Web with redirect <code>http://localhost:${location.port || 80}/api/backup/gdrive/callback</code>), enable "Google Drive API", paste ID + Secret here, Save, then click <b>Connect</b> <u>from the server PC</u> (http://localhost). Backups go to folder "GreenERP Backups".</div>
        <div class="grid">${inp('gdrive_client_id', 'Google Client ID')}${inp('gdrive_client_secret', 'Google Client Secret', 'password')}${chk('gdrive_enabled', 'Upload to Google Drive')}
        <div class="fld"><label>Status</label>${s.gdrive_refresh_token ? '<span class="badge Active">Connected</span> <button class="btn sm d" id="gdis">Disconnect</button>' : '<button class="btn sm" id="gcon">🔗 Connect Google Drive</button>'}</div></div>
        <h2 class="sec">MEGA</h2><div class="grid">${inp('mega_email', 'MEGA Email')}${inp('mega_password', 'MEGA Password', 'password')}${chk('mega_enabled', 'Upload to MEGA')}</div>
        <p><button class="btn p" id="sv">💾 Save Backup Settings</button> <span style="color:var(--mu)">Last backup: ${esc(s.last_backup || 'never')} (UTC)</span></p></div>
        <div class="card" style="margin-top:14px"><h2 class="sec" style="margin-top:0">Local backup files</h2>${s.files.length ? `<table class="tbl">${s.files.map(f => `<tr><td>${esc(f.name)}</td><td class="n">${(f.size / 1048576).toFixed(2)} MB</td><td style="text-align:right"><a class="btn sm" href="/api/backup/download/${enc(f.name)}">⬇</a> <button class="btn sm w" data-rs="${esc(f.name)}">Restore</button></td></tr>`).join('')}</table>` : '<p style="color:var(--mu)">No backups yet.</p>'}
        <p><label class="btn">⬆ Restore from a backup .zip file<input type="file" accept=".zip" id="rsf" hidden></label></p></div>
        <div class="card log" style="margin-top:14px"><h2 class="sec" style="margin-top:0">Backup log</h2>${s.log.map(l => `<div class="${l.ok ? '' : 'bad'}">${esc(l.ts)} — ${esc(l.msg)}</div>`).join('') || '—'}</div>`;
      const collect = () => { const o = {}; for (const el of $$('[data-k]', sp)) o[el.dataset.k] = el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value; return o; };
      $('#sv').onclick = async () => { try { await api('PUT', '/api/settings/backup', collect()); toast('Backup settings saved', 'ok'); renderSettings('backup'); } catch (e) { err(e); } };
      $('#now').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Working…'; try { const r = await api('POST', '/api/backup/run'); toast(r.msg, r.msg.includes('FAILED') ? 'err' : 'ok'); } catch (x) { err(x); } renderSettings('backup'); };
      if ($('#gcon')) $('#gcon').onclick = async () => { try { await api('PUT', '/api/settings/backup', collect()); const r = await api('GET', '/api/backup/gdrive/connect'); if (location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') toast('Open Green Warehouse Management on the server PC as http://localhost to connect Google Drive', 'err'); else location.href = r.url; } catch (e) { err(e); } };
      if ($('#gdis')) $('#gdis').onclick = async () => { await api('PUT', '/api/settings/backup', { gdrive_disconnect: 1 }); renderSettings('backup'); };
      $$('[data-rs]', sp).forEach(b => b.onclick = async () => { if (!await askBox(`Restore ${b.dataset.rs}? Current data will be replaced (a safety copy is kept).`)) return; try { await api('POST', '/api/backup/restore', { file: b.dataset.rs }); toast('Restored', 'ok'); boot(); } catch (e) { err(e); } });
      $('#rsf').onchange = async e => { const f = e.target.files[0]; if (!await askBox(`Restore from ${f.name}? Current data will be replaced.`)) return; const data = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); }); try { await api('POST', '/api/backup/restore', { data }); toast('Restored', 'ok'); boot(); } catch (x) { err(x); } };
    }
    if (sec === 'recycle') {
      const draw = async () => {
        const rows = await api('GET', '/api/recycle');
        sp.innerHTML = `<div class="note">Deleted records wait here. <b>Restore</b> puts a record back exactly as it was. Nothing is ever lost: removing a record for good asks for your password.</div>
          ${rows.length ? `<div class="tscroll"><table class="tbl resp"><thead><tr><th>Document</th><th>Deleted by</th><th>When (UTC)</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Document"><b>${esc(dn(r.doctype))}</b> ${esc(r.name)}</td><td data-l="By">${esc(r.deleted_by)}</td><td data-l="When">${esc(r.deleted_at)}</td>
            <td style="white-space:nowrap"><button class="btn sm p" data-rs="${r.id}">↺ Restore</button> <button class="btn sm d" data-pg="${r.id}" title="Remove for good (your password)">✕</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty">The Recycle Bin is empty.</div>'}`;
        $$('[data-rs]', sp).forEach(b => b.onclick = async () => { try { const r = await api('POST', `/api/recycle/${b.dataset.rs}/restore`); toast(`${r.name} restored`, 'ok'); draw(); } catch (e) { err(e); } });
        $$('[data-pg]', sp).forEach(b => b.onclick = async () => { const k = await askBox('Remove for good', { input: 1, pw: 1, title: 'Remove for good', placeholder: 'Your password', ok: 'Remove', danger: 1 }); if (!k) return; try { await api('POST', `/api/recycle/${b.dataset.pg}/purge`, { password: k }); toast('Removed for good', 'ok'); draw(); } catch (e) { err(e); } });
      };
      return draw();
    }
    if (sec === 'audit') {
      const a = await api('GET', '/api/audit');
      sp.innerHTML = `<div class="tscroll"><table class="tbl resp"><thead><tr><th>Time (UTC)</th><th>User</th><th>Action</th><th>Document</th></tr></thead><tbody>${a.map(r => `<tr><td data-l="Time">${esc(r.ts)}</td><td data-l="User">${esc(r.user)}</td><td data-l="Action">${esc(r.action)}</td><td data-l="Doc">${meta(r.doctype) && r.action !== 'Delete' ? `<a href="#/form/${enc(r.doctype)}/${enc(r.docname)}">${esc(r.doctype)} ${esc(r.docname)}</a>` : esc(r.doctype + ' ' + r.docname)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    if (sec === 'network') {
      const st = await api('GET', '/api/remote');
      sp.innerHTML = `<div class="panel" style="margin-bottom:16px"><div class="panel-h"><div><b>1 · Local Network (LAN / Wi-Fi)</b><small>Office PCs, tablets and mobiles on the same network</small></div><span class="badge Active">Always on</span></div>
        <div style="padding:14px 18px">${ME.lan.map(u => `<p style="font-size:17px;margin:4px 0"><b><a class="lnk" href="${esc(u)}">${esc(u)}</a></b> <button class="btn sm" data-copy="${esc(u)}">Copy</button></p>`).join('') || '<p>No network card found.</p>'}
        <p style="color:var(--mu);font-size:13px">📱 Mobile: open the address in Chrome → menu → <b>Add to Home screen</b>.</p></div></div>
        ${st ? `<div class="panel" id="ww"><div class="panel-h"><div><b>2 · World Wide (Internet)</b><small>Open from anywhere – like ngrok – secure https link through Cloudflare Tunnel, no router settings</small></div>
          <span class="badge ${st.running ? 'Active' : 'Disabled'}">${st.running ? 'Online' : 'Off'}</span></div><div style="padding:14px 18px">
          ${!st.binary ? `<div class="note"><b>One-time setup:</b> download <b>cloudflared-windows-amd64.exe</b> from Cloudflare (developers.cloudflare.com › Cloudflare Tunnel › Downloads) and put it in <code>${esc(st.bin_path.replace(/[\\/]data[\\/]bin[\\/].*$/, ''))}\\bin</code> or <code>${esc(st.bin_path.replace(/[\\/][^\\/]+$/, ''))}</code> (any name starting with "cloudflared" works). Then click Refresh.</div>` : `<p style="color:var(--mu);font-size:12.5px;margin:0 0 8px">Tunnel program: <code>${esc(st.found_at)}</code></p>`}
          ${st.running && st.url ? `<div class="wwurl"><small>Your world wide address</small><a class="lnk" href="${esc(st.url)}" target="_blank">${esc(st.url)}</a><button class="btn sm" data-copy="${esc(st.url)}">Copy</button></div>` : st.running ? '<p>Connecting… refresh in a few seconds.</p>' : ''}
          <div class="grid" style="margin-top:10px"><div class="fld chk" style="padding-top:0"><input type="checkbox" id="ww-en" ${st.enabled ? 'checked' : ''}><span>Enable World Wide access (auto-start with server)</span></div><div></div>
          <div class="fld"><label>Tunnel type</label><select class="inp" id="ww-mode"><option value="quick" ${st.mode === 'quick' ? 'selected' : ''}>Quick (free, no account – new link on every restart)</option><option value="token" ${st.mode === 'token' ? 'selected' : ''}>Fixed address (Cloudflare account token + your domain)</option></select></div>
          <div class="fld ww-tok"><label>Tunnel token<small>Cloudflare Zero Trust › Networks › Tunnels › your tunnel › Install connector</small></label><input class="inp" id="ww-token" type="password" value="${st.has_token ? '********' : ''}" placeholder="eyJh…"></div>
          <div class="fld ww-tok"><label>Public hostname<small>e.g. erp.mycompany.com (set in the tunnel's Public Hostname → http://localhost:${esc(location.port || '8090')})</small></label><input class="inp" id="ww-host" value="${esc(st.hostname || '')}"></div></div>
          <p style="margin-top:12px"><button class="btn p" id="ww-save">💾 Save &amp; Apply</button> <button class="btn" id="ww-ref">↻ Refresh</button></p>
          <div class="note" style="margin-top:8px">🔒 Anyone with the link sees the login page: give every user a strong password. Turn it off when not needed.</div>
          ${st.log.length ? `<details><summary style="cursor:pointer;color:var(--mu);font-size:12.5px">Tunnel log</summary><pre class="wwlog">${esc(st.log.join('\n'))}</pre></details>` : ''}</div></div>` : ''}`;
      $$('[data-copy]', sp).forEach(b => b.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(b.dataset.copy); toast('Copied: ' + b.dataset.copy, 'ok'); });
      if (st) {
        const tog = () => $$('.ww-tok', sp).forEach(x => x.style.display = $('#ww-mode').value === 'token' ? '' : 'none'); tog(); $('#ww-mode').onchange = tog;
        $('#ww-ref').onclick = () => renderSettings('network');
        $('#ww-save').onclick = async e => { e.target.disabled = true; try { await api('PUT', '/api/remote', { enabled: $('#ww-en').checked ? 1 : 0, mode: $('#ww-mode').value, token: $('#ww-token').value, hostname: $('#ww-host').value.trim() }); toast('World Wide settings saved', 'ok'); setTimeout(() => renderSettings('network'), 4000); } catch (x) { err(x); e.target.disabled = false; } };
      }
    }
    if (sec === 'updates') {
      sp.innerHTML = '<div class="card empty">Checking GitHub…</div>';
      const u = await api('GET', '/api/update-check?force=1');
      sp.innerHTML = `<div class="card" style="max-width:760px"><p>Installed version: <b>${esc(u.current)}</b></p>
        ${u.error ? `<p style="color:var(--mu)">Could not check (${esc(u.error)}). Internet needed.</p>` : u.update ? `<p><span class="badge Active">New version ${esc(u.latest)} available</span></p><p><a class="btn p" href="${esc(u.url)}" target="_blank">⬇ Download GreenWarehouse-Setup-${esc(u.latest)}.exe</a></p><p style="color:var(--mu)">Run the setup on the same folder (D:\\GreenWarehouse). All data stays.</p>${u.notes ? `<pre class="wwlog" style="background:#f9fafb;color:var(--tx2)">${esc(u.notes)}</pre>` : ''}` : `<p><span class="badge Active">You have the latest version</span></p>`}
        <p><a class="lnk" href="${esc(u.page || '#')}" target="_blank">All releases on GitHub ›</a></p></div>`;
    }
    if (sec === 'password') {
      sp.innerHTML = `<div class="card" style="max-width:520px"><div class="fld"><label>Old password</label><input class="inp" type="password" id="op"></div>
        <div class="fld" style="margin-top:10px"><label>New password</label><input class="inp" type="password" id="np"></div>
        <div class="fld" style="margin-top:10px"><label>Confirm new password</label><input class="inp" type="password" id="np2"></div>
        <div class="fld" style="margin-top:14px"><label>After changing</label>
          <label class="radio"><input type="radio" name="lo" value="others" checked> Logout my other devices (stay logged in here)</label>
          <label class="radio"><input type="radio" name="lo" value="me"> Logout me everywhere (login again with new password)</label>
          ${ME.user.is_admin ? '<label class="radio"><input type="radio" name="lo" value="all"> Logout ALL users (admin only)</label>' : ''}</div>
        <p><button class="btn p" id="cp">Change Password</button></p></div>`;
      $('#cp').onclick = async () => {
        if ($('#np').value !== $('#np2').value) return err(new Error('New password and Confirm do not match'));
        const lo = ($('input[name=lo]:checked', sp) || {}).value || 'others';
        try { const r = await api('POST', '/api/change-password', { old_password: $('#op').value, new_password: $('#np').value, logout: lo }); toast('Password changed', 'ok');
          if (r.logged_out) { ME = null; setTimeout(() => location.reload(), 900); } else { $('#op').value = $('#np').value = $('#np2').value = ''; } } catch (e) { err(e); }
      };
    }
    if (sec === 'security') {
      const o = await api('GET', '/api/settings/reset-owner');
      sp.innerHTML = `<div class="card" style="max-width:760px"><h2 class="sec" style="margin-top:0">Forgot password</h2>
        <p>On the <b>login page</b> of this computer click <b>Forgot password?</b>. It makes a request code with the Machine ID and Licence ID below; e-mail it to Green Digitize, who sends back a key. The key works once, for 7 days, only on this computer, and opens the new password window for an admin user. From the LAN or World Wide it is not available.</p>
        <div class="grid2"><div class="fld"><label>Machine ID</label><div class="mid"><code>${esc(o.machine_id)}</code></div></div><div class="fld"><label>Licence ID</label><div class="mid"><code>${esc(o.licence_id)}</code></div></div></div>
        <h2 class="sec">Owner (checked by Green Digitize before a key is made)</h2>
        <div class="grid2"><div class="fld"><label>Owner e-mail</label><input class="inp" id="owe" type="email" value="${esc(o.email)}" placeholder="name@example.com"></div><div class="fld"><label>Owner mobile</label><input class="inp" id="owm" inputmode="tel" value="${esc(o.mobile)}" placeholder="+966 5x xxx xxxx"></div></div>
        <p><button class="btn p" id="ows">💾 Save</button></p></div>`;
      $('#ows').onclick = async () => { try { await api('PUT', '/api/settings/reset-owner', { email: $('#owe').value, mobile: $('#owm').value }); toast('Saved', 'ok'); } catch (e) { err(e); } };
    }
    if (sec === 'reset') {
      sp.innerHTML = `<div class="card" style="max-width:760px"><div class="note" style="border-left-color:var(--red)">A <b>backup is made automatically</b> before reset (Settings › Backup can restore it).</div>
        <label class="radio"><input type="radio" name="rm" value="transactions" checked> <b>Transactions only</b> – delete Goods Receipts, Transfers, Production, Deliveries, Fleet expenses, reimbursements, partner transactions and all stock. Items, warehouses, vendors, customers, fleets, drivers, users and settings stay.</label>
        <label class="radio"><input type="radio" name="rm" value="all"> <b>Everything</b> – brand new company: all data, users and roles are deleted. Only <b>admin</b> stays (same password). Company profile, backup and network settings are kept.</label>
        <div class="fld" style="margin-top:14px;max-width:420px"><label>Type the company name to confirm: <b>${esc(ME.company.company_name)}</b></label><input class="inp" id="rcf" autocomplete="off"></div>
        <p><button class="btn d" id="rgo">Reset Data</button></p></div>`;
      $('#rgo').onclick = async e => {
        const mode = $('input[name=rm]:checked', sp).value;
        if (!await askBox(mode === 'all' ? 'Delete EVERYTHING and start a new company?' : 'Delete all transactions and stock?')) return;
        e.target.disabled = true; e.target.textContent = 'Backing up and resetting…';
        try { const r = await api('POST', '/api/reset-data', { mode, confirm: $('#rcf').value }); toast('Reset done. Backup: ' + r.backup, 'ok'); setTimeout(() => { location.href = '/green/overview'; }, 1200); }
        catch (x) { err(x); e.target.disabled = false; e.target.textContent = 'Reset Data'; }
      };
    }
  } catch (e) { sp.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
}

/* ---------------- router ---------------- */
async function route() {
  if (!ME) return;
  const h = curRoute().replace(/^#\/?/, '');
  const [path, query] = h.split('?'); const qs = new URLSearchParams(query || '');
  const p = path.split('/').map(decodeURIComponent);

  if (!p[0]) return renderHome();
  if (p[0] === 'm') return renderModule(p[1]);
  if ((p[0] === 'list' || p[0] === 'form') && p[1] === 'UoM') return go('#/list/Unit%20Profile'); // units live only in Unit Profiles
  if (p[0] === 'list') return renderList(p[1], qs);
  if (p[0] === 'form') return renderForm(p[1], p[2] || 'new', qs);
  if (p[0] === 'report') return renderReport(p[1], qs);
  if (p[0] === 'settings') return renderSettings(p[1]);
  renderHome();
}
/* ---------------- first-run setup wizard (fresh install only) ---------------- */
function renderSetup(step, st) {
  st = st || { demo: null, company_name: ME.company.company_name === 'My Company' ? '' : ME.company.company_name, currency: ME.company.currency || 'PKR', address: ME.company.address || '', phone: ME.company.phone || '', modules: { inventory: 1, purchase: 1, delivery: 1, fleet: 1, manufacturing: 1, prices: 1 },
    warehouses: [['Raw Store 1', 'Raw Material'], ['Production 1', 'Production'], ['Finished Store 1', 'Finished Goods'], ['Recycle', 'Recycle'], ['Scrap', 'Scrap']] };
  step = step || 1;
  const steps = ['Start', 'Company', 'Modules', 'Warehouses'];
  const head = `<div class="wz-steps">${steps.map((s, i) => `<span class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
  let body = '';
  if (step === 1) body = `<h2>Welcome to Green Warehouse Management</h2><p class="muted">One company, one setup. How would you like to start?</p>
    <label class="wz-opt"><input type="radio" name="wz" value="fresh" ${st.demo === false ? 'checked' : ''}><span><b>Set up my company</b><small>Empty system. Enter your company, choose modules and warehouses. Nothing else is added.</small></span></label>
    <label class="wz-opt"><input type="radio" name="wz" value="demo" ${st.demo ? 'checked' : ''}><span><b>Explore with demo data</b><small>"Green Digitize" fabric factory: 2 raw stores, Production 1, 3 finished stores, Recycle, Scrap, BOMs with 12% / 15% scrap, own & hired transport, payroll. Demo is read-only; remove it later in Settings › Demo Data and this setup opens again for your real company.</small></span></label>`;
  if (step === 2) body = `<h2>Your company</h2>${REQ_HINT}<div class="grid">
    <div class="fld"><label>Company Name *</label><input class="inp" id="wz-cn" value="${esc(st.company_name)}" autofocus></div>
    <div class="fld"><label>Currency</label><input class="inp" id="wz-cur" value="${esc(st.currency)}" placeholder="PKR, SAR, USD"></div>
    <div class="fld"><label>Mobile *</label><input class="inp" id="wz-ph" value="${esc(st.phone)}" placeholder="+966 5x xxx xxxx"></div>
    <div class="fld"><label>E-mail *</label><input class="inp" id="wz-em" type="email" value="${esc(st.email || '')}" placeholder="name@example.com"></div>
    <div class="fld"><label>Country *</label><select class="inp" id="wz-co">${ctryOpts(WZL, st.country || WZL.guess)}</select></div>
    <div class="fld"><label>Address</label><input class="inp" id="wz-ad" value="${esc(st.address)}"></div></div>`;
  if (step === 3) body = `<h2>What does this company do?</h2><p class="muted">You can change this any time in Settings › Modules.</p><div class="panel">${[['inventory', 'Inventory', 'Base: items, warehouses, stock'], ['purchase', 'Receiving', 'Goods receipts from vendors'], ['delivery', 'Delivery', 'Delivery orders to customers'], ['fleet', 'Fleet', 'Own & hired vehicles, drivers, salaries, expenses'], ['manufacturing', 'Manufacturing', 'BOM, scrap / recycle, production'], ['prices', 'Prices & Stock Value', 'Optional: values of goods']].map(([k, t, d]) =>
    `<label class="mrow"><span class="sct"><b>${t}</b><small>${d}</small></span><span class="sw"><input type="checkbox" data-m="${k}" ${+st.modules[k] ? 'checked' : ''} ${k === 'inventory' ? 'disabled' : ''}><i></i></span></label>`).join('')}</div>`;
  if (step === 4) body = `<h2>Warehouses</h2><p class="muted">Rename, add or remove. More can be added later in Inventory › Warehouses.</p>
    <table class="tbl"><thead><tr><th>Warehouse</th><th>Type</th><th></th></tr></thead><tbody>${st.warehouses.map((w, i) => `<tr><td><input class="inp" data-wn="${i}" value="${esc(w[0])}"></td><td><select class="inp" data-wt="${i}">${['Raw Material', 'Production', 'Finished Goods', 'Recycle', 'Scrap', 'Transit', 'Other'].map(o => `<option ${o === w[1] ? 'selected' : ''}>${o}</option>`).join('')}</select></td><td><button class="btn sm d" data-wd="${i}">✕</button></td></tr>`).join('')}</tbody></table>
    <p><button class="btn sm" id="wz-add">+ Add Warehouse</button></p>`;
  APP().innerHTML = `<div class="wz"><div class="wz-card"><div class="wz-logo">${ic('box', '#16a34a')}<b>Green Warehouse Management</b></div>${head}<div class="wz-body">${body}</div>
    <div class="wz-foot">${step > 1 ? '<button class="btn" id="wz-back">← Back</button>' : '<span></span>'}<button class="btn p" id="wz-next">${step === 4 || (step === 1 && st.demo) ? 'Finish ✔' : 'Next →'}</button></div></div></div>`;
  const keep = () => {
    if (step === 2) { st.company_name = $('#wz-cn').value.trim(); st.currency = $('#wz-cur').value.trim() || 'PKR'; st.phone = $('#wz-ph').value; st.address = $('#wz-ad').value; st.email = $('#wz-em').value.trim(); st.country = $('#wz-co').value; }
    if (step === 3) $$('[data-m]').forEach(c => st.modules[c.dataset.m] = c.checked ? 1 : 0);
    if (step === 4) st.warehouses = st.warehouses.map((w, i) => [$(`[data-wn="${i}"]`).value, $(`[data-wt="${i}"]`).value]);
  };
  $$('[name=wz]').forEach(r => r.onchange = () => { st.demo = r.value === 'demo'; renderSetup(1, st); });
  if (step === 3) $$('[data-m]').forEach(c => c.onchange = e => modCascade(k => $(`[data-m=${k}]`), e.target.dataset.m, e.target.checked));
  if (step === 4) { $('#wz-add').onclick = () => { keep(); st.warehouses.push(['', 'Finished Goods']); renderSetup(4, st); }; $$('[data-wd]').forEach(b => b.onclick = () => { keep(); st.warehouses.splice(+b.dataset.wd, 1); renderSetup(4, st); }); }
  if ($('#wz-back')) $('#wz-back').onclick = () => { keep(); renderSetup(step - 1, st); };
  $('#wz-next').onclick = async e => {
    keep();
    if (step === 1 && st.demo === null) return toast('Choose one option', 'err');
    if (step === 2 && !st.company_name) return toast('Enter your company name', 'err');
    if (step === 2 && String(st.phone || '').replace(/\D/g, '').length < 7) return toast('Enter the mobile number with country code', 'err');
    if (step === 2 && !EMAIL_RE.test(st.email || '')) return toast(EMAIL_HINT, 'err');
    if (step === 2 && !st.country) return toast('Select the country', 'err');
    if (step === 2 && st.email && !EMAIL_RE.test(st.email)) return toast(EMAIL_HINT, 'err');
    if ((step === 1 && st.demo) || step === 4) {
      e.target.disabled = true; e.target.textContent = st.demo ? 'Loading demo…' : 'Saving…';
      try {
        await api('POST', '/api/setup', st.demo ? { demo: 1 } : { company_name: st.company_name, currency: st.currency, phone: st.phone, address: st.address, email: st.email, country: st.country, modules: st.modules, warehouses: st.warehouses.filter(w => w[0].trim()).map(w => ({ name: w[0].trim(), type: w[1] })) });
        history.replaceState(null, '', '/green/overview'); ME = null; return boot();
      } catch (x) { e.target.disabled = false; e.target.textContent = 'Finish ✔'; return err(x); }
    }
    renderSetup(step + 1, st);
  };
}
let WZL = { list: [], guess: '' };
async function boot() {
  try {
    ME = await api('GET', '/api/me'); applyUI(ME.ui); try { localStorage.setItem('gw-ui', JSON.stringify(ME.ui || {})); } catch (e) {}
    if (ME.setup_needed) { WZL = await countries(); return renderSetup(); }
    let h0 = curRoute();
    if (ME.company_incomplete) { h0 = '#/settings/company'; setTimeout(() => toast('Please complete Country, E-mail and Mobile', 'err'), 400); } setRoute(h0); if (!HIST.length) HIST.push(h0);
    const atHome = h0 === '#/' || h0 === '#';
    route();
    if (atHome && !ME.company_incomplete) setTimeout(openApps, 60); // the app opens on the main menu (Odoo style)
  } catch (e) { if (!ME) renderLogin(); }
}
/* link dropdowns: open on every click / focus, close on outside click, Esc or page scroll (not when scrolling the list itself) */
const closeDD = except => $$('.link .dd').forEach(d => { if (d !== except) d.style.display = 'none'; });
document.addEventListener('focusin', e => { const el = e.target; if (el.dataset && el.dataset.link && !el.readOnly) { closeDD(el.nextElementSibling); linkSearch(el, true); } });
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('[data-caret]');
  const el = c ? c.parentElement.querySelector('input') : e.target;
  if (el.dataset && el.dataset.link && !el.readOnly) {
    const dd = el.nextElementSibling;
    if (c && dd.style.display === 'block') { dd.style.display = 'none'; return; }
    closeDD(dd); if (c) el.focus(); linkSearch(el, true);
  }
});
document.addEventListener('mousedown', e => { if (!e.target.closest('.link')) closeDD(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDD(); if (e.key === 'Tab') closeDD(); });
window.addEventListener('scroll', e => { if (e.target && e.target.closest && e.target.closest('.dd')) return; closeDD(); }, true);
boot();
