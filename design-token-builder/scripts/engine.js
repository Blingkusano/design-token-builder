// Token engine: every rule of the token set lives here.
const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHT = [97, 94, 86, 76, 64, 50, 40, 32, 24, 16, 10];
const HEX = /^#[0-9A-F]{6}$/i;
const MIN_FONT = 10;

/* ---------- colour maths ---------- */
const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);
function toHsl(x) {
  const [r, g, b] = rgb(x), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
  if (!d) return [0, 0, l * 100];
  const h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)) * 100, l * 100];
}
function toHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return ('#' + f(0) + f(8) + f(4)).toUpperCase();
}
const linear = x => rgb(x).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const lum = x => { const [r, g, b] = linear(x); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
function oklab(x) {
  const [r, g, b] = linear(x), c = Math.cbrt;
  const l = c(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = c(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = c(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
const deltaE = (a, b) => { const p = oklab(a), q = oklab(b); return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

/* ---------- colour rules ---------- */
function ramp(x) {
  const [h, s, l] = toHsl(x); let a = 0;
  LIGHT.forEach((t, i) => { if (Math.abs(t - l) < Math.abs(LIGHT[a] - l)) a = i; });
  const steps = {};
  STEPS.forEach((k, i) => { steps[k] = i === a ? x.toUpperCase() : toHex(h, s, LIGHT[i]); });
  return { steps, anchor: STEPS[a] };
}
const FAMILY = { base: 'neutral', brand: 'primary', brand_secondary: 'secondary', accent: 'accent', error: 'error', warning: 'warning', success: 'success', info: 'info' };
const EMPH = ['primary', 'secondary', 'tertiary', 'quaternary'];
const STATUS = ['error', 'warning', 'success', 'info'], STATUS_ORDER = ['success', 'warning', 'error', 'info'];
const WHITE = '#FFFFFF';

const DARK = 900; // content.dark: the neutral step for labels on light or bright fills
const reads = (fill, dark) => contrast(fill, WHITE) >= 4.5 || contrast(fill, dark) >= 4.5;
// A solid fill keeps the input colour whenever a white or a dark label reads on it.
// Base and Primary prefer a white label if that takes at most one step darker.
function solidStep(role, r, dark) {
  const from = Math.max(r.anchor, 200), c = STEPS.filter(s => s >= from && s <= 900);
  if (role === 'base' || role === 'brand') { const w = c.slice(0, 2).find(s => contrast(r.steps[s], WHITE) >= 4.5); if (w) return w; }
  return c.find(s => reads(r.steps[s], dark)) || 900;
}
// Text starts at a usual step and moves darker until it reads on the app background.
function contentSteps(role, r, surface) {
  if (role === 'base') return [700, 600, 500, 400];
  const first = STATUS.includes(role) && role !== 'error' ? 700 : 600, i = STEPS.findIndex(s => s >= first && contrast(r.steps[s], surface) >= 4.5), k = i < 0 ? STEPS.length - 2 : Math.min(i, STEPS.length - 2);
  return STATUS.includes(role) ? [STEPS[k], STEPS[k - 1]] : [STEPS[k], STEPS[k + 1], STEPS[k - 1], STEPS[k - 2]];
}
function borderSteps(r, surface) {
  const o = [200, 300, 400, 500, 600, 700];
  let i = o.findIndex(s => contrast(r.steps[s], surface) >= 3);
  if (i < 0) i = o.length - 1;
  return [o[i], o[Math.max(0, i - 2)]];
}

/* ---------- fixed scales ---------- */
const SPACE = [0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128];
const SPACE_S = { none: 0, xs: 2, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 20, '3xl': 24, '4xl': 32, '5xl': 40, '6xl': 48, '7xl': 64 };
const RADIUS_S = { none: 0, xs: 2, sm: 4, md: 8, lg: 10, xl: 12, '2xl': 16, '3xl': 20, '4xl': 24, '5xl': 32, '6xl': 40, full: 999 };
const BORDER_S = { sm: 0.5, md: 1, lg: 2, xl: 4 };
const ALPHA = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const SHADOW = { none: [0, 0, 0], sm: [1, 3, 10], md: [4, 8, 10], lg: [12, 24, 20] };
// name: [multiplier, line height, letter spacing in 1/1000 em]
const TYPE = {
  headline: { xs: [1.125, 1.3, 0], sm: [1.25, 1.3, 0], md: [1.5, 1.25, 0], lg: [1.75, 1.2, 0], xl: [2, 1.2, -10], '2xl': [2.5, 1.15, -20] },
  body: { xs: [.625, 1.4, 20], sm: [.75, 1.4, 10], md: [.875, 1.45, 0], lg: [1, 1.5, 0], xl: [1.125, 1.5, 0] },
};
// Rule 2 (v4.3.0): every body size shares one line height, set by how much room the font's stacked Thai vowels
// and tone marks need. Rule 1 is the table above and stays in use for sets made before v4.3.0.
// Measured on Regular and Bold: tallest mark above + deepest vowel below, in em. TALL needs 1.51-1.65, UNSUITED more.
const BODY_LH = 1.5, BODY_LH_TALL = 1.65;
const TALL = ['bai jamjuree', 'chakra petch', 'fahkwang', 'ibm plex sans thai looped', 'k2d', 'kodchasan', 'krub', 'niramit', 'sarabun', 'sriracha'];
const UNSUITED = ['charm', 'charmonman', 'mali', 'playpen sans thai', 'srisakdi'];
const inList = (list, family) => list.includes(family.trim().toLowerCase());
const bodyLineHeight = family => inList(TALL, family) ? BODY_LH_TALL : BODY_LH;
const unsuitedForBody = family => inList(UNSUITED, family);
const even = n => Math.floor((n + 1) / 2) * 2;
function ladder(weights) {
  const up = weights.filter(w => w > 400), down = weights.filter(w => w < 400).reverse();
  const names = (n, a, b, c) => [[], [a], [a, c], [a, b, c]][n];
  const o = { 400: 'default' };
  names(up.length, 'strong', 'stronger', 'strongest').forEach((n, i) => { o[up[i]] = n; });
  names(down.length, 'light', 'lighter', 'lightest').forEach((n, i) => { o[down[i]] = n; });
  return o;
}

/* ---------- descriptions: "<Figma scope> · <what it is for>" ---------- */
function describe(path) {
  const p = path.split('.'), key = p[p.length - 1];
  const SC = { background: 'Frame, Shape fill', content: 'Text, Shape fill', border: 'Stroke', focus_ring: 'Stroke', overlay: 'Frame, Shape fill' };
  const RO = { base: 'neutral', brand: 'brand', brand_secondary: 'secondary brand', accent: 'accent', error: 'error', warning: 'warning', success: 'success', info: 'info', disabled: 'disabled' };
  if (p[0] === 'color') {
    const el = p[2], [role, em] = key.split('-'), r = RO[role] || role;
    if (el === 'overlay') return SC[el] + ' · Scrim behind modals and bottom sheets';
    if (el === 'focus_ring') return SC[el] + ' · ' + (em === 'primary' ? 'Focus ring' : 'Alternative focus ring') + (role === 'error' ? ' on fields with an error' : ' on focused controls');
    let use;
    if (key === 'dark') use = 'Text and icons on light or bright solid fills';
    else if (key === 'white') use = { background: 'White surface', content: 'Text and icons on dark or solid fills', border: 'Border on dark or solid fills' }[el];
    else if (key === 'placeholder') use = { background: 'Image and skeleton placeholder', content: 'Placeholder text in inputs' }[el];
    else if (key === 'base-plain') use = 'Pure white surface such as sheets and cards';
    else if (el === 'background') use = em === 'solid' ? (role === 'base' ? 'Strong neutral fill' : 'Strong ' + r + ' fill for buttons and badges')
      : role === 'disabled' ? (em === 'primary' ? 'Disabled control fill' : 'Stronger disabled control fill')
      : role === 'base' ? { primary: 'Main app background', secondary: 'Section or card background', tertiary: 'Nested or grouped surface', quaternary: 'Deepest neutral surface' }[em]
      : { primary: 'Lightest ' + r + ' tint', secondary: 'Light ' + r + ' tint', tertiary: 'Medium ' + r + ' tint', quaternary: 'Deepest ' + r + ' tint' }[em];
    else if (el === 'content') use = role === 'disabled' ? (em === 'primary' ? 'Disabled text and icons' : 'Softer disabled text and icons')
      : role === 'base' ? { primary: 'Headings and main text', secondary: 'Supporting text', tertiary: 'Captions and helper text', quaternary: 'Decorative icons and hints' }[em]
      : { primary: 'Main ' + r + ' text, links and icons', secondary: 'Darker or alternative ' + r + ' text and icons', tertiary: 'Softer ' + r + ' icons and large text', quaternary: 'Decorative ' + r + ' icons' }[em];
    else use = role === 'disabled' ? (em === 'primary' ? 'Disabled control outline' : 'Softer disabled outline')
      : role === 'base' ? (em === 'primary' ? 'Input and control outline' : 'Dividers and card outline')
      : em === 'primary' ? r[0].toUpperCase() + r.slice(1) + ' outline for controls' : 'Decorative ' + r + ' outline';
    return SC[el] + ' · ' + use;
  }
  if (p[0] === 'spacing') return 'Gap, Padding · ' + { none: 'No spacing', xs: 'Icon and label', sm: 'Tight inline items', md: 'Default gap between related items', lg: 'Compact padding', xl: 'Default screen and card padding', '2xl': 'Roomy card padding', '3xl': 'Between groups', '4xl': 'Between sections', '5xl': 'Large section gap', '6xl': 'Page-level gap', '7xl': 'Largest page-level gap' }[key];
  if (p[0] === 'radius') return 'Corner radius · ' + { none: 'Square corners', xs: 'Checkboxes and tiny tags', sm: 'Tags and badges', md: 'Default for buttons and inputs', lg: 'Large buttons', xl: 'Cards', '2xl': 'Large cards', '3xl': 'Dialogs', '4xl': 'Bottom sheets', '5xl': 'Hero surfaces', '6xl': 'Largest surfaces', full: 'Pills and avatars' }[key];
  if (p[0] === 'border') return 'Stroke width · ' + { sm: 'Hairline dividers', md: 'Default outline', lg: 'Selected or focused outline', xl: 'Heavy emphasis' }[key];
  if (p[0] === 'elevation') return 'Effect · ' + { none: 'Flat surface', sm: 'Cards', md: 'Menus and floating buttons', lg: 'Dialogs and bottom sheets' }[key];
  if (p[0] === 'typography') {
    const [f, s] = key.split('-');
    return 'Text · ' + (f === 'headline'
      ? { xs: 'List and card title', sm: 'Dialog title', md: 'Section title', lg: 'Screen title', xl: 'Large screen title', '2xl': 'Hero title' }
      : { xs: 'Badges and legal text', sm: 'Captions', md: 'Secondary body and buttons', lg: 'Default body', xl: 'Lead paragraph' })[s];
  }
  return '';
}

/* ---------- build ---------- */
const slug = s => s.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
function validate(c) {
  const e = [];
  if (!c.project) e.push('project: missing');
  for (const k of ['primary', 'neutral', ...STATUS]) if (!HEX.test(c[k] || '')) e.push(`${k}: a #RRGGBB hex is required`);
  for (const k of ['secondary', 'accent']) if (c[k] && !HEX.test(c[k])) e.push(`${k}: use a #RRGGBB hex, or null for none`);
  if (![14, 16, 18].includes(c.base)) e.push('base: must be 14, 16 or 18');
  if (![1, 2].includes(c.lineHeightRule)) e.push('lineHeightRule: must be 1 or 2');
  if (!c.font || !c.font.family) e.push('font.family: missing');
  const w = c.weights;
  if (!w.includes(400)) e.push('weights: must include 400');
  if (w.filter(x => x > 400).length > 3 || w.filter(x => x < 400).length > 3) e.push('weights: at most 3 lighter and 3 heavier than 400');
  return e;
}
function normalise(c) {
  const o = { version: '1.0.0', base: 16, edits: [], lineHeightRule: 2, ...c };
  o.base = Number(o.base);
  o.font = { family: 'Noto Sans Thai', source: 'google', ...(typeof o.font === 'string' ? { family: o.font } : o.font) };
  o.weights = [...new Set((o.weights || [400, 700]).map(Number))].sort((a, b) => a - b);
  for (const k of ['secondary', 'accent']) o[k] = o[k] && o[k] !== 'none' ? o[k] : null;
  for (const k of ['primary', 'secondary', 'neutral', 'accent', ...STATUS]) if (typeof o[k] === 'string') o[k] = o[k].trim().toUpperCase();
  return o;
}
function generate(c) {
  const col = { global: {}, semantic: { background: {}, content: {}, border: {}, focus_ring: {}, overlay: {} } };
  const C = v => ({ $type: 'color', $value: v });
  const ramps = {};
  for (const p of ['primary', 'secondary', 'neutral', 'accent', ...STATUS]) if (c[p]) {
    ramps[p] = ramp(c[p]);
    STEPS.forEach(s => { col.global[`${p}-${s}`] = C(ramps[p].steps[s]); });
  }
  col.global.white = C(WHITE); col.global.black = C('#000000');
  for (const [n, v] of [['black', '0, 0, 0'], ['white', '255, 255, 255']]) ALPHA.forEach(a => { col.global[`${n}-alpha-${a}`] = C(`rgba(${v}, ${(a / 100).toFixed(2)})`); });
  const set = (el, k, ref) => { col.semantic[el][k] = { $type: 'color', $value: `{color.global.${ref}}`, $description: describe(`color.semantic.${el}.${k}`) }; };
  const surface = ramps.neutral.steps[50], dark = ramps.neutral.steps[DARK];
  set('background', 'base-plain', 'white');
  for (const role of ['base', 'brand', 'brand_secondary', ...STATUS]) {
    const f = FAMILY[role]; if (!ramps[f]) continue;
    (STATUS.includes(role) ? [50, 100] : [50, 100, 200, 300]).forEach((s, i) => set('background', `${role}-${EMPH[i]}`, `${f}-${s}`));
    set('background', `${role}-solid`, `${f}-${solidStep(role, ramps[f], dark)}`);
  }
  set('background', 'placeholder', 'neutral-100'); set('background', 'white', 'white');
  set('background', 'disabled-primary', 'neutral-100'); set('background', 'disabled-secondary', 'neutral-200');
  for (const role of ['base', 'brand', 'brand_secondary', 'accent', ...STATUS]) {
    const f = FAMILY[role]; if (!ramps[f]) continue;
    contentSteps(role, ramps[f], surface).forEach((s, i) => set('content', `${role}-${EMPH[i]}`, `${f}-${s}`));
  }
  set('content', 'placeholder', 'neutral-500'); set('content', 'white', 'white'); set('content', 'dark', `neutral-${DARK}`);
  set('content', 'disabled-primary', 'neutral-500'); set('content', 'disabled-secondary', 'neutral-400');
  for (const role of ['base', 'brand', ...STATUS]) borderSteps(ramps[FAMILY[role]], surface).forEach((s, i) => set('border', `${role}-${EMPH[i]}`, `${FAMILY[role]}-${s}`));
  set('border', 'white', 'white'); set('border', 'disabled-primary', 'neutral-300'); set('border', 'disabled-secondary', 'neutral-200');
  set('focus_ring', 'brand-primary', 'primary-600'); set('focus_ring', 'brand-secondary', 'primary-700');
  set('focus_ring', 'error-primary', 'error-600'); set('focus_ring', 'error-secondary', 'error-500');
  set('overlay', 'primary', 'black-alpha-50');

  const D = v => ({ $type: 'dimension', $value: v });
  const scale = (fam, pre, global, sem) => {
    const g = {}, s = {};
    global.forEach(n => { g[`${pre}-${n}`] = D(`${n}px`); });
    for (const k in sem) s[k] = { ...D(`{${fam}.global.${pre}-${sem[k]}}`), $description: describe(`${fam}.semantic.${k}`) };
    return { global: g, semantic: s };
  };
  const T = { global: {}, semantic: {} }, ff = `font-family-${slug(c.font.family)}`, names = ladder(c.weights), later = [];
  T.global[ff] = { $type: 'fontFamily', $value: c.font.family };
  const sizes = new Set(), lhs = new Set(), lss = new Set();
  for (const fam in TYPE) for (const k in TYPE[fam]) {
    const [m, table, ls] = TYPE[fam][k], size = even(m * c.base), lh = fam === 'body' && c.lineHeightRule === 2 ? bodyLineHeight(c.font.family) : table;
    if (size < MIN_FONT) continue;
    sizes.add(size); lhs.add(lh); lss.add(ls);
    for (const w of c.weights) later.push([`${fam}-${k}-${names[w]}`, size, w, Math.round(lh * 100), ls]);
  }
  const lsKey = n => `letter-spacing-${n < 0 ? 'neg-' : ''}${Math.abs(n)}`;
  [...sizes].sort((a, b) => a - b).forEach(s => { T.global[`font-size-${s}`] = D(`${s}px`); });
  c.weights.forEach(w => { T.global[`font-weight-${w}`] = { $type: 'fontWeight', $value: w }; });
  [...lhs].sort().forEach(l => { T.global[`line-height-${Math.round(l * 100)}`] = { $type: 'number', $value: l }; });
  [...lss].sort((a, b) => a - b).forEach(l => { T.global[lsKey(l)] = D(`${l / 1000}em`); });
  const t = k => `{typography.global.${k}}`;
  for (const [name, s, w, lh, ls] of later) T.semantic[name] = { $type: 'typography', $value: { fontFamily: t(ff), fontSize: t(`font-size-${s}`), fontWeight: t(`font-weight-${w}`), lineHeight: t(`line-height-${lh}`), letterSpacing: t(lsKey(ls)) }, $description: describe(`typography.semantic.${name}`) };

  const E = { global: {}, semantic: {} };
  for (const k in SHADOW) {
    const [y, b, a] = SHADOW[k];
    E.global[`shadow-${k}`] = { $type: 'shadow', $value: { color: `{color.global.black-alpha-${a}}`, offsetX: '0px', offsetY: `${y}px`, blur: `${b}px`, spread: '0px' } };
    E.semantic[k] = { $type: 'shadow', $value: `{elevation.global.shadow-${k}}`, $description: describe(`elevation.semantic.${k}`) };
  }
  return {
    color: col, typography: T,
    spacing: scale('spacing', 'space', SPACE, SPACE_S),
    radius: scale('radius', 'radius', Object.values(RADIUS_S), RADIUS_S),
    border: scale('border', 'border', Object.values(BORDER_S), BORDER_S),
    elevation: E,
  };
}

/* ---------- tree access ---------- */
function flat(t) {
  const o = {};
  (function walk(n, p) {
    if (n && typeof n === 'object') { if ('$value' in n) o[p.join('.')] = n; else for (const k in n) if (!k.startsWith('$')) walk(n[k], [...p, k]); }
  })(t, []);
  return o;
}
function resolve(v, F, seen = []) {
  if (typeof v === 'string') {
    const m = /^\{(.+)\}$/.exec(v); if (!m) return v;
    if (!F[m[1]] || seen.includes(m[1])) return undefined;
    return resolve(F[m[1]].$value, F, [...seen, m[1]]);
  }
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = resolve(v[k], F, seen); return o; }
  return v;
}
const refs = v => typeof v === 'string' ? (/^\{(.+)\}$/.exec(v) || []).slice(1) : v && typeof v === 'object' ? Object.values(v).flatMap(refs) : [];
const users = (path, F) => Object.keys(F).filter(k => refs(F[k].$value).includes(path));
function branch(tree, path) { const p = path.split('.'), root = p[0] === 'color' && p[1] === 'semantic' ? 3 : 2; return [p.slice(0, root).reduce((n, k) => (n[k] = n[k] || {}), tree), p.slice(root).join('.')]; }

function applyEdit(tree, e) {
  const F = flat(tree);
  if (e.op === 'delete') {
    if (!F[e.path]) throw Error(`${e.path}: not found`);
    const u = users(e.path, F);
    if (u.length && !e.cascade) throw Error(`${e.path}: still used by ${u.join(', ')} — delete those too with "cascade": true, or keep it`);
    const all = new Set([e.path]);
    for (const p of all) users(p, F).forEach(x => all.add(x));
    all.forEach(p => { const [n, k] = branch(tree, p); delete n[k]; });
    return;
  }
  if (e.op !== 'set') throw Error(`unknown op "${e.op}" — use set or delete`);
  let path = e.path, prop = null;
  if (!F[path] && /^typography\.semantic\./.test(path)) { const i = path.lastIndexOf('.'); if (F[path.slice(0, i)]) { prop = path.slice(i + 1); path = path.slice(0, i); } }
  const old = F[path], p = path.split('.'), isRef = typeof e.value === 'string' && /^\{.+\}$/.test(e.value);
  if (p[1] === 'semantic') {
    if (!old) throw Error(`${path}: not a name in this token set`);
    if (!isRef) throw Error(`${path}: a semantic token must alias a global token, e.g. "{${p[0]}.global.…}"`);
    if (prop && !(prop in old.$value)) throw Error(`${path}: no property "${prop}"`);
    if (!F[e.value.slice(1, -1)]) throw Error(`${path}: ${e.value} does not exist`);
    if (!/\.global\./.test(e.value)) throw Error(`${path}: alias a global token, not another semantic token`);
    if (prop) old.$value[prop] = e.value; else old.$value = e.value;
  } else {
    let value = e.value;
    if (p[1] !== 'global' || p.length < 3) throw Error(`${path}: not a valid token path`);
    if (/^typography\.global\.font-size-/.test(path) && parseFloat(value) < MIN_FONT) throw Error(`${path}: font sizes below ${MIN_FONT}px are not allowed`);
    if (p[0] === 'color' && !/^(#[0-9A-F]{6}|rgba\(.+\))$/i.test(value)) throw Error(`${path}: use a #RRGGBB hex or an rgba() value`);
    if (old && old.$type === 'dimension' && !/^-?[\d.]+(px|em)$/.test(value)) throw Error(`${path}: use a px or em value`);
    if (old) { old.$value = value; return; }
    const type = { spacing: ['space', 'dimension'], radius: ['radius', 'dimension'], border: ['border', 'dimension'] }[p[0]];
    const key = p.slice(2).join('.');
    if (path.startsWith('typography.global.font-size-') || (type && key === `${type[0]}-${parseFloat(value)}`)) tree[p[0]].global[key] = { $type: 'dimension', $value: value };
    else throw Error(`${path}: only spacing, radius, border and font-size steps can be added this way, named after their px value`);
  }
}
function build(cfg) {
  const c = normalise(cfg), errors = validate(c);
  if (errors.length) throw Error(errors.join('\n'));
  const tree = generate(c);
  c.edits.forEach(e => applyEdit(tree, e));
  return { $description: `${c.project} design tokens`, $extensions: { 'design-token-builder': c }, ...tree };
}

/* ---------- checks ---------- */
function check(t) {
  const F = flat(t), bad = [], c = (t.$extensions || {})['design-token-builder'];
  for (const k in F) {
    if (/\.semantic\./.test(k)) {
      const v = F[k].$value, all = typeof v === 'object' ? Object.values(v) : [v];
      if (!all.every(x => typeof x === 'string' && /^\{[a-z]+\.global\..+\}$/.test(x))) bad.push(`${k}: must alias a global token`);
    }
    refs(F[k].$value).forEach(r => { if (!F[r]) bad.push(`${k}: alias target ${r} is missing`); });
    if (/^typography\.global\.font-size-/.test(k) && parseFloat(F[k].$value) < MIN_FONT) bad.push(`${k}: below ${MIN_FONT}px`);
    const name = k.split('.').slice(2).join('.').replace('brand_secondary', 'x').replace('focus_ring', 'x').replace('border-0.5', 'x');
    if (/[A-Z_\s]/.test(name)) bad.push(`${k}: name is not kebab-case`);
  }
  if (c && c.edits && !c.imported) {
    const want = Object.keys(flat(generate(c))), gone = c.edits.filter(e => e.op === 'delete');
    if (!gone.length) want.forEach(k => { if (!F[k]) bad.push(`${k}: missing`); });
  }
  return { bad, notes: contrastNotes(F), counts: counts(F) };
}
function counts(F) {
  const n = p => Object.keys(F).filter(k => k.startsWith(p)).length;
  return { global: Object.keys(F).filter(k => /\.global\./.test(k)).length, color: n('color.semantic.'), typography: n('typography.semantic.'), spacing: n('spacing.semantic.'), radius: n('radius.semantic.') };
}
function contrastNotes(F) {
  const B = 'color.semantic.background.', K = 'color.semantic.content.', val = k => F[k] && resolve(F[k].$value, F);
  const surface = val(B + 'base-primary'), white = val(K + 'white'), dark = val(K + 'dark') || val(K + 'base-primary'), rows = [], large = [], darkLabels = [];
  if (!surface || !white || !dark) return { rows, large, darkLabels };
  for (const k in F) if (k.startsWith(K)) {
    const n = k.slice(K.length); if (/^(white|dark|placeholder|disabled)/.test(n)) continue;
    const r = contrast(val(k), surface); if (r >= 4.5) continue;
    if (/-(tertiary|quaternary)$/.test(n)) large.push(`content.${n} ${r.toFixed(2)}`);
    else rows.push({ token: `content.${n}`, value: val(k), against: 'background.base-primary', ratio: r, status: r >= 3 ? 'AA large only' : 'Fail', use: r >= 3 ? 'Large text and icons only' : 'content.base-primary for text' });
  }
  for (const k in F) if (k.startsWith(B) && k.endsWith('-solid')) {
    const v = val(k), w = contrast(v, white), d = contrast(v, dark), n = `background.${k.slice(B.length)}`;
    if (w >= 4.5) continue;
    if (d >= 4.5) darkLabels.push(n); else rows.push({ token: n, value: v, against: 'content.white', ratio: w, status: w >= 3 ? 'AA large only' : 'Fail', use: 'background.brand-solid for fills with text' });
  }
  return { rows, large, darkLabels };
}
/* ---------- colour suggestions ---------- */
const lch = x => { const [l, a, b] = oklab(x); return [l, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; };
function fromLch(L, C, h) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  const v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  if (v.some(c => c < -.002 || c > 1.002)) return null;
  return '#' + v.map(c => { c = Math.min(1, Math.max(0, c)); return Math.round(255 * (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055)).toString(16).padStart(2, '0'); }).join('').toUpperCase();
}
const maxC = (L, h) => { let a = 0, b = .4; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (fromLch(L, m, h)) a = m; else b = m; } return a; };
const FAR = 11; // colours closer than this look alike side by side
const label = (fill, neutral) => contrast(fill, WHITE) >= 4.5 ? WHITE : ramp(neutral).steps[DARK];
const fillOf = (role, hex, neutral) => { const r = ramp(hex); return r.steps[solidStep(role, r, ramp(neutral).steps[DARK])]; };

function neutralOptions(primary) {
  const [h, s] = toHsl(primary), warm = h < 75 || h > 330;
  return [s < 12 ? ['Cool grey', toHex(215, 12, 46)] : ['Primary tint', toHex(h, 12, 46)], ['Pure grey', toHex(0, 0, 46)], warm && s >= 12 ? ['Cool grey', toHex(215, 12, 46)] : ['Warm grey', toHex(30, 7, 46)]].map(([name, hex]) => ({ name, hex }));
}
// Square harmony: 90, 180 and -90 degrees from Primary, one colour each.
function harmony(primary, neutral, angles, avoid = []) {
  let [H, S, L] = toHsl(primary); if (S < 12) { H = 215; S = 60; }
  const dark = ramp(neutral).steps[DARK], me = [primary, fillOf('brand', primary, neutral), ...avoid];
  return angles.map(b => {
    let best = null, any = null;
    for (let dr = -8; dr <= 8; dr += 2) for (const sf of [1, .9, .8, .7]) for (let l = 34; l <= 62; l += 2) {
      const x0 = toHex(H + b + dr, Math.min(92, Math.max(45, S * sf)), l), q = lch(x0), top = q[2] > 95 && q[2] < 200 ? .17 : .22;
      const x = q[1] > top ? fromLch(q[0], top, q[2]) || x0 : x0;
      if (!reads(x, dark)) continue;
      const cost = Math.abs(dr) * 1.5 + (1 - sf) * 40 + Math.abs(l - Math.min(56, Math.max(42, L))) * .5, gap = Math.min(...me.map(y => deltaE(x, y)));
      if (gap >= FAR && (!best || cost < best.cost)) best = { hex: x, cost };
      if (!any || gap > any.gap) any = { hex: x, gap };
    }
    return (best || any).hex;
  });
}
// OKLCH: [warm hue, cool hue, usual lightness, least and most chroma]. The whole set moves together toward Primary's temperature.
const TONE = { success: [143, 162, .7, .13, .17], warning: [66, 84, .81, .135, .165], error: [31, 17, .585, .17, .215], info: [256, 235, .6, .125, .185] };
function statusSet(primary, neutral, avoid, cool, soft) {
  const [Lp, Cp] = lch(primary), dark = ramp(neutral).steps[DARK], out = {}, done = [primary, fillOf('brand', primary, neutral), ...avoid];
  for (const role of ['error', 'warning', 'success', 'info']) {
    const [w, c, l, c1, c2] = TONE[role], C0 = (c1 + (c2 - c1) * Math.min(1, Math.max(0, (Cp - .08) / .14))) * soft, h0 = w + (c - w) * cool, L0 = l + Math.max(-.05, Math.min(.03, (Lp - .6) * .25)) + (soft < 1 ? .03 : 0);
    let best = null, any = null;
    for (let dh = -20; dh <= 20; dh += 2) for (let dl = -.12; dl <= .1; dl += .01) {
      const L = L0 + dl, h = h0 + dh; if (role === 'error' && (h < 9 || h > 40)) continue;
      const C = Math.min(C0, maxC(L, h) * .99), x = fromLch(L, C, h); if (!x || !reads(x, dark)) continue;
      const cost = Math.abs(dh) * .6 + Math.abs(dl) * 130 + (C0 - C) * 110, gap = Math.min(...done.map(y => deltaE(x, y)));
      if (gap >= FAR && (!best || cost < best.cost)) best = { x, cost };
      if (!any || gap * 3 - cost > any.v) any = { x, v: gap * 3 - cost };
    }
    out[role] = (best || any).x; done.push(out[role]);
  }
  return out;
}
function statusOptions(primary, neutral, avoid = []) {
  const [, C, h] = lch(primary); let t = C < .035 ? .8 : (1 - Math.cos((h - 55) * Math.PI / 180)) / 2;
  t = t < .5 ? Math.min(t, .2) : Math.max(t, .8);
  const far = (a, b) => Math.max(...STATUS.map(k => deltaE(a[k], b[k]))), one = statusSet(primary, neutral, avoid, t, 1), two = statusSet(primary, neutral, avoid, t < .5 ? 1 : 0, 1);
  let three; for (const soft of [.72, .6, .5]) { three = statusSet(primary, neutral, avoid, .5, soft); if (Math.min(far(one, three), far(two, three)) >= 6) break; }
  return [{ name: 'Tuned to Primary', set: one }, { name: t < .5 ? 'Cool' : 'Warm', set: two }, { name: 'Soft', set: three }];
}
// Status roles that look like the given colour, or share its hue family.
function lookalikes(hex, set) { const [, c, h] = lch(hex); return STATUS.filter(k => { const [, c2, h2] = lch(set[k]); return deltaE(hex, set[k]) < 10 || (c > .08 && c2 > .08 && Math.abs(((h - h2 + 540) % 360) - 180) < 16); }); }
// Colours the user typed that are too light for white labels and for text, each with the closest shade of the same hue that passes.
function hardToRead(c, neutral) {
  const bg = ramp(neutral).steps[50], worst = x => Math.min(contrast(x, WHITE), contrast(x, bg)), roles = { primary: 'brand', secondary: 'brand_secondary' };
  return ['primary', 'secondary', 'accent', ...STATUS_ORDER].filter(k => HEX.test(c[k] || '') && worst(c[k]) < 4.5).map(k => {
    const [h, s, l] = toHsl(c[k]); let best = null;
    for (let sf = 1; sf >= .69; sf -= .1) for (let x = l; x >= 5; x--) { const hex = toHex(h, s * sf, x); if (worst(hex) >= 4.5) { const d = deltaE(hex, c[k]); if (!best || d < best.d) best = { hex, d }; break; } }
    const r = ramp(c[k]), role = roles[k] || k;
    return { role: k, hex: c[k], ratio: worst(c[k]), fill: fillOf(role, c[k], neutral), text: r.steps[contentSteps(role, r, bg)[0]], fix: best.hex, fixRatio: worst(best.hex) };
  });
}
function suggest(c) {
  const p = c.primary, neutrals = c.neutral ? [] : neutralOptions(p), n = c.neutral || neutrals[0].hex, given = STATUS.every(k => c[k]), alt = hardToRead({ primary: p }, n).map(o => o.fix); // stay clear of Primary's suggested shade too
  const secondary = c.secondary === 'suggest' ? harmony(p, n, [90, 180, -90], alt) : [], avoid = secondary.length ? secondary : [c.secondary].filter(x => HEX.test(x || ''));
  const accent = c.accent === 'suggest' ? harmony(p, n, [30, 150, -150], avoid) : [];
  const status = given ? [] : (secondary.length ? secondary : [null]).map(x => statusOptions(p, n, [x || avoid[0], ...alt].filter(Boolean)));
  return { neutrals, secondary, accent, status, neutral: n };
}

/* ---------- diff ---------- */
function diff(a, b) {
  const A = flat(a), B = flat(b), s = v => JSON.stringify(v), o = { added: [], changed: [], removed: [], affected: [] };
  for (const k in B) if (!A[k]) o.added.push([k, B[k].$value]); else if (s(A[k].$value) !== s(B[k].$value)) o.changed.push([k, A[k].$value, B[k].$value]);
    else if (s(resolve(A[k].$value, A)) !== s(resolve(B[k].$value, B))) o.affected.push([k, resolve(A[k].$value, A), resolve(B[k].$value, B)]);
  for (const k in A) if (!B[k]) o.removed.push([k, A[k].$value]);
  o.bump = o.removed.length ? 'major' : o.added.length ? 'minor' : o.changed.length ? 'patch' : null;
  return o;
}
const bump = (v, kind) => { const [a, b, c] = v.split('.').map(Number); return kind === 'major' ? `${a + 1}.0.0` : kind === 'minor' ? `${a}.${b + 1}.0` : `${a}.${b}.${c + 1}`; };

module.exports = { bodyLineHeight, unsuitedForBody, STEPS, STATUS, STATUS_ORDER, lch, FAMILY, HEX, WHITE, MIN_FONT, toHsl, toHex, contrast, deltaE, ramp, describe, slug, ladder, FAR, label, fillOf, lookalikes, suggest, hardToRead, normalise, validate, build, applyEdit, flat, resolve, users, check, solidStep, contentSteps, DARK, diff, bump, counts };
