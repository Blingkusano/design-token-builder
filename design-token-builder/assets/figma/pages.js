const ONLY = [];
const P = __DATA__;
const cols = await figma.variables.getLocalVariableCollectionsAsync(), V = {}, L = { Global: [], Color: [], Foundation: [] }, byId = {}, mode = {};
for (const c of cols) mode[c.id] = [c.name, c.modes[0].modeId];
for (const v of await figma.variables.getLocalVariablesAsync()) { byId[v.id] = v; const n = (mode[v.variableCollectionId] || [])[0]; if (L[n]) { V[n + '/' + v.name] = v; L[n].push(v); } }
const val = v => { const x = v.valuesByMode[mode[v.variableCollectionId][1]]; return x && x.type === 'VARIABLE_ALIAS' ? val(byId[x.id]) : x; };
const target = v => { const x = v.valuesByMode[mode[v.variableCollectionId][1]]; return byId[x.id].name; };
const hex = v => { const c = val(v), h = '#' + [c.r, c.g, c.b].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); return c.a < 1 ? `${h} · ${Math.round(c.a * 100)}%` : h; };
const paint = v => [figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', v)], C = n => paint(V['Color/' + n]);
const styles = await figma.getLocalTextStylesAsync(), INTER = { family: 'Inter', style: 'Regular' }; await figma.loadFontAsync(INTER);
for (const s of styles) await figma.loadFontAsync(s.fontName);
const sty = n => styles.find(s => s.name.startsWith(n));
const bind = (n, o) => { for (const k in o) n.setBoundVariable(k, V['Foundation/' + o[k]]); };
const box = (dir, name, gap, pad) => { const f = figma.createAutoLayout(dir); f.name = name; f.fills = []; bind(f, { itemSpacing: 'spacing/' + (gap || 'none') }); if (pad) bind(f, { paddingLeft: 'spacing/' + pad, paddingRight: 'spacing/' + pad, paddingTop: 'spacing/' + pad, paddingBottom: 'spacing/' + pad }); return f; };
const text = async (s, style, color, w) => { const t = figma.createText(); t.fontName = INTER; const st = sty(style); if (st) await t.setTextStyleIdAsync(st.id); t.characters = String(s); t.fills = color ? paint(color) : C('content/base-primary'); if (w) { t.resize(w, t.height); t.textAutoResize = 'HEIGHT'; } return t; };
const round = (n, r) => bind(n, { topLeftRadius: 'radius/' + r, topRightRadius: 'radius/' + r, bottomLeftRadius: 'radius/' + r, bottomRightRadius: 'radius/' + r });
const line = (n, sides, color, w) => { n.strokes = paint(color); n.strokeAlign = 'INSIDE'; for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (sides.includes(s)) bind(n, { [`stroke${s}Weight`]: 'border/' + w }); else n[`stroke${s}Weight`] = 0; };
const swatch = v => { const r = figma.createFrame(); r.name = 'Swatch'; r.resize(32, 32); r.fills = paint(v); round(r, 'sm'); line(r, ['Top', 'Right', 'Bottom', 'Left'], V['Color/border/base-secondary'], 'md'); return r; };
const row = async (cells, W, head) => {
  const r = box('HORIZONTAL', head ? 'HeaderRow' : 'Row', 'none'); r.counterAxisAlignItems = 'CENTER'; line(r, ['Bottom'], V['Color/border/base-secondary'], 'md');
  for (let i = 0; i < cells.length; i++) {
    const c = box('HORIZONTAL', 'Cell', 'md', 'md'); c.counterAxisAlignItems = 'CENTER'; r.appendChild(c); c.resize(W[i], 40); c.layoutSizingHorizontal = 'FIXED'; c.layoutSizingVertical = 'HUG';
    for (const x of [].concat(cells[i])) c.appendChild(typeof x === 'object' ? x : await text(x, head ? 'body-md-strong' : 'body-md-default', V['Color/content/' + (head ? 'base-secondary' : 'base-primary')], Array.isArray(cells[i]) ? 0 : W[i] - 16));
  }
  return r;
};
const table = async (name, head, W, rows) => { const t = box('VERTICAL', name); t.appendChild(await row(head, W, true)); for (const r of rows) t.appendChild(await row(r, W)); return t; };
const frame = async (badge, title) => { const f = box('VERTICAL', title.replace(/\s+(.)/g, (_, c) => c.toUpperCase()), '3xl', '6xl'); f.fills = C('background/base-plain'); const b = box('HORIZONTAL', 'Badge', 'none', 'sm'); b.fills = C('background/base-secondary'); round(b, 'sm'); b.appendChild(await text(badge, 'body-sm-default')); f.appendChild(b); f.appendChild(await text(title, 'headline-xl-strong')); return f; };
const group = (v, i) => v.name.split('/')[i];
const cards = async items => { const g = box('HORIZONTAL', 'Cards', '3xl'); for (const [n, d, fx] of items) { const c = box('VERTICAL', 'Card', 'md', '3xl'); c.resize(240, 120); c.layoutSizingHorizontal = 'FIXED'; c.layoutSizingVertical = 'HUG'; c.fills = C('background/base-plain'); round(c, 'xl'); fx(c); c.appendChild(await text(n, 'body-lg-strong')); for (const x of d) c.appendChild(await text(x, 'body-sm-default', V['Color/content/base-secondary'], 192)); g.appendChild(c); } return g; };
const uses = v => v.description || '-';
const scale = (title, fam) => async () => { const f = await frame('Variables', title); f.appendChild(await table(title + 'Table', ['Name', 'Value', 'Global variable', 'Description'], [140, 100, 240, 440], L.Foundation.filter(v => v.name.startsWith(fam + '/')).sort((a, b) => val(a) - val(b)).map(v => [group(v, 1), String(val(v)), target(v), uses(v)]))); return [f]; };
const section = (name, f) => { const s = figma.createSection(); s.name = name; s.fills = C('background/base-secondary'); s.appendChild(f); f.x = 40; f.y = 40; s.resizeWithoutConstraints(f.width + 80, f.height + 80); return s; };
const B = {
  'Cover': async () => {
    const f = box('VERTICAL', 'CoverFrame', 'none', '7xl'); f.resize(1440, 960); f.primaryAxisAlignItems = 'CENTER'; f.fills = paint(V['Global/' + P.anchor]);
    const c = val(V['Global/' + P.anchor]), l = [c.r, c.g, c.b].map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4), y = .2126 * l[0] + .7152 * l[1] + .0722 * l[2];
    f.appendChild(await text(P.project, 'headline-2xl-strong', V[1.05 / (y + .05) >= (y + .05) / .05 ? 'Global/color/white' : 'Global/color/black'], 1200)); return [f];
  },
  '  --> Color': async () => {
    const s = await frame('Style', 'Semantic Colors'), W = [240, 220, 460];
    for (const e of ['background', 'content', 'border', 'overlay', 'focus_ring']) { s.appendChild(await text(e, 'headline-xs-strong')); s.appendChild(await table(e + 'Table', ['Name', 'Value', 'Description'], W, L.Color.filter(v => group(v, 0) === e).map(v => [group(v, 1), [swatch(v), hex(v)], uses(v)]))); }
    const g = await frame('Style', 'Global Colors'), gs = {}; for (const v of L.Global) if (group(v, 0) === 'color') { const k = v.name.split('/').length > 2 ? group(v, 1) : 'base'; (gs[k] = gs[k] || []).push(v); }
    for (const k in gs) { g.appendChild(await text(k, 'headline-xs-strong')); g.appendChild(await table(k + 'Table', ['Name', 'Hex code'], [280, 260], gs[k].map(v => [v.name.split('/').pop(), [swatch(v), hex(v)]]))); }
    const a = section('Semantic Colors', s), b = section('Global Colors', g); b.y = a.height + 120; return [a, b];
  },
  '  --> Typography': async () => {
    const f = await frame('Style', 'Typography'), names = [...new Set(L.Foundation.filter(v => v.name.startsWith('typography/')).map(v => group(v, 1)))], q = (n, p) => val(V[`Foundation/typography/${n}/${p}`]);
    for (const k of ['headline', 'body']) { f.appendChild(await text(k === 'body' ? 'Body' : 'Headline', 'headline-xs-strong')); const rows = [];
      for (const n of names.filter(n => n.startsWith(k + '-')).sort((a, b) => q(b, 'font-size') - q(a, 'font-size'))) rows.push([n, [await text('สวัสดี Aa 123', n)], String(q(n, 'font-weight')), String(q(n, 'font-size')), Math.round(q(n, 'line-height') * 100) + '%', uses(V[`Foundation/typography/${n}/font-size`])]);
      f.appendChild(await table(k + 'Table', ['Name', 'Preview', 'Font weight', 'Font size', 'Line height', 'Description'], [220, 340, 110, 100, 110, 260], rows)); }
    return [f];
  },
  '  --> Spacing': scale('Spacing', 'spacing'),
  '  --> Radius': scale('Radius', 'radius'),
  '  --> Shadow': async () => {
    const f = await frame('Style', 'Shadows'); f.fills = C('background/base-primary');
    f.appendChild(await cards(Object.entries(P.shadow).map(([n, [x, y, r, s, c, d]]) => [n, [`${x} ${y} ${r} ${s} · ${c.split('/').pop()}`, 'Effect · ' + d], b => { if (r || y) b.effects = [figma.variables.setBoundVariableForEffect({ type: 'DROP_SHADOW', color: { r: 0, g: 0, b: 0, a: .1 }, offset: { x, y }, radius: r, spread: s, visible: true, blendMode: 'NORMAL' }, 'color', V['Global/' + c])]; }]))); return [f];
  },
  '  --> Focus ring': async () => { const f = await frame('Style', 'Focus rings'); f.appendChild(await cards(L.Color.filter(v => group(v, 0) === 'focus_ring').map(v => [group(v, 1), [hex(v), uses(v)], b => line(b, ['Top', 'Right', 'Bottom', 'Left'], v, 'lg')]))); return [f]; },
};
const TAG = 'Token docs / ', skeleton = ['Cover', '---', 'FOUNDATION', '  --> Color', '  --> Typography', '  --> Spacing', '  --> Radius', '  --> Shadow', '  --> Focus ring', '---', 'Utilities', 'Changelog'];
const pages = [...figma.root.children], used = new Set(), at = {}, first = pages[0];
if (pages.length === 1 && first.name === 'Page 1' && !first.children.length) first.name = 'Cover';
for (const n of skeleton) { let p = pages.find(x => x.name === n && !used.has(x.id)); if (!p) { p = figma.createPage(); p.name = n; } used.add(p.id); at[n] = at[n] || p; }
const built = [], loose = [];
for (const n in B) {
  if (ONLY.length && !ONLY.includes(n.replace('  --> ', ''))) continue;
  await figma.setCurrentPageAsync(at[n]);
  for (const old of at[n].children.filter(x => x.name.startsWith(TAG))) old.remove();
  const right = at[n].children.reduce((m, x) => Math.max(m, x.x + x.width + 120), 0);
  for (const r of await B[n]()) {
    at[n].appendChild(r); r.name = TAG + r.name; r.x = right; built.push({ page: n.trim(), id: r.id, w: Math.round(r.width), h: Math.round(r.height) });
    for (const x of [r, ...r.findAll(() => true)]) { for (const k of ['fills', 'strokes']) if (Array.isArray(x[k]) && x[k].some(q => q.type === 'SOLID' && !(q.boundVariables && q.boundVariables.color))) loose.push(`${n.trim()}: ${x.name} ${k}`); if (x.name === 'Cell' && x.height < 2) loose.push(`${n.trim()}: collapsed cell`); }
  }
}
return { pages: figma.root.children.map(p => p.name), built, unboundOrBroken: loose.length, examples: loose.slice(0, 5) };
