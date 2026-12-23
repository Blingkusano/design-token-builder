const REMOVE = false;
const D = __DATA__;
const ST = [50,100,200,300,400,500,600,700,800,900,950];
const cols = await figma.variables.getLocalVariableCollectionsAsync(), vars = await figma.variables.getLocalVariablesAsync();
const V = {}, ids = [], log = { created: 0, updated: 0 };
const col = n => { let c = cols.find(x => x.name === n); if (!c) { c = figma.variables.createVariableCollection(n); cols.push(c); } if (c.modes[0].name !== 'Value') c.renameMode(c.modes[0].modeId, 'Value'); return c; };
const CO = { Global: col('Global'), Color: col('Color'), Foundation: col('Foundation') };
for (const n in CO) for (const v of vars) if (v.variableCollectionId === CO[n].id) V[n + ':' + v.name] = v;
const put = (c, name, type, val, scopes, desc) => {
  const k = c + ':' + name; let v = V[k];
  if (v) log.updated++; else { v = V[k] = figma.variables.createVariable(name, CO[c], type); log.created++; }
  v.setValueForMode(CO[c].modes[0].modeId, val); v.scopes = scopes; v.description = desc; v.hiddenFromPublishing = c === 'Global'; ids.push(v.id);
};
const link = (c, name, type, to, scopes, desc) => { const g = V['Global:' + to]; if (!g) throw Error('Missing Global ' + to); put(c, name, type, figma.variables.createVariableAlias(g), scopes, desc); };
const rgba = s => s[0] === '#' ? { r: parseInt(s.slice(1, 3), 16) / 255, g: parseInt(s.slice(3, 5), 16) / 255, b: parseInt(s.slice(5, 7), 16) / 255, a: 1 } : (([r, g, b, a]) => ({ r: r / 255, g: g / 255, b: b / 255, a }))(s.match(/[\d.]+/g).map(Number));
const SC = { color: ['ALL_FILLS', 'STROKE_COLOR', 'EFFECT_COLOR'], spacing: ['GAP'], radius: ['CORNER_RADIUS'], border: ['STROKE_FLOAT'], 'font-family': ['FONT_FAMILY'], 'font-size': ['FONT_SIZE'], 'font-weight': ['FONT_WEIGHT'], 'line-height': [], 'letter-spacing': [] };
const EL = { background: [['FRAME_FILL', 'SHAPE_FILL'], 'Frame, Shape fill'], content: [['TEXT_FILL', 'SHAPE_FILL'], 'Text, Shape fill'], border: [['STROKE_COLOR'], 'Stroke'], focus_ring: [['STROKE_COLOR'], 'Stroke'], overlay: [['FRAME_FILL', 'SHAPE_FILL'], 'Frame, Shape fill'] };
const LB = { spacing: 'Gap, Padding', radius: 'Corner radius', border: 'Stroke width' }, RAW = 'Raw value. Use a Color or Foundation variable instead.';
const list = s => s ? s.split(';') : [], cut = (s, c) => { const i = s.indexOf(c); return [s.slice(0, i), s.slice(i + 1)]; };
for (const p in D.R) D.R[p].split(',').forEach((h, i) => put('Global', `color/${p}/${p}-${ST[i]}`, 'COLOR', rgba('#' + h), SC.color, RAW));
for (const s of list(D.G)) { const [n, v] = cut(s, '='), [f, g] = n.split('/'), str = g === 'font-family'; put('Global', n, f === 'color' ? 'COLOR' : str ? 'STRING' : 'FLOAT', f === 'color' ? rgba(v) : str ? v : Number(v), SC[f === 'typography' ? g : f], RAW); }
const gc = k => /^(white|black)$/.test(k) ? 'color/' + k : `color/${k.replace(/-\d+$/, '')}/${k}`;
const want = [];
for (const s of list(D.C)) { const [a, use] = cut(s, '|'), [n, to] = cut(a, '>'), e = EL[n.split('/')[0]]; link('Color', n, 'COLOR', gc(to), e[0], e[1] + ' · ' + use); want.push([n, gc(to)]); }
for (const s of list(D.N)) { const [a, use] = cut(s, '|'), [n, to] = cut(a, '>'), f = n.split('/')[0]; link('Foundation', n, 'FLOAT', f + '/' + to, SC[f], LB[f] + ' · ' + use); }
const PR = ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing'], SN = { 100: 'thin', 200: 'extralight', 300: 'light', 400: 'regular', 500: 'medium', 600: 'semibold', 700: 'bold', 800: 'extrabold', 900: 'black' };
const flat = s => s.toLowerCase().replace(/[^a-z]/g, ''), fonts = D.T ? await figma.listAvailableFontsAsync() : [], styles = await figma.getLocalTextStylesAsync(), missing = new Set(); let textStyles = 0;
const raw = n => { const v = V['Global:' + n]; return v.valuesByMode[CO.Global.modes[0].modeId]; };
for (const s of list(D.T)) {
  const [a, use] = cut(s, '|'), [n, to] = cut(a, '>'), g = {};
  to.split(',').forEach((k, i) => { const p = PR[i], path = `typography/${p}/${p}-${k}`; g[p] = raw(path); link('Foundation', `typography/${n}/${p}`, i ? 'FLOAT' : 'STRING', path, SC[p], (SC[p].length ? 'Text · ' : 'Reference value, applied by the text style · ') + use); });
  const f = fonts.find(x => x.fontName.family === g['font-family'] && flat(x.fontName.style) === SN[g['font-weight']]);
  if (!f) { missing.add(`${g['font-family']} ${g['font-weight']}`); continue; }
  await figma.loadFontAsync(f.fontName);
  const t = styles.find(x => x.name === n) || figma.createTextStyle();
  t.name = n; t.fontName = f.fontName; t.fontSize = g['font-size']; t.lineHeight = { unit: 'PERCENT', value: g['line-height'] * 100 }; t.letterSpacing = { unit: 'PERCENT', value: g['letter-spacing'] * 100 };
  t.description = 'Text · ' + use; t.setBoundVariable('fontSize', V[`Foundation:typography/${n}/font-size`]); textStyles++; ids.push(t.id);
}
const gone = [], pending = [];
for (const k of D.X) {
  const isType = k.startsWith('Foundation:typography/'), m = isType ? Object.keys(V).filter(x => x.startsWith(k + '/')) : [k];
  for (const x of m) if (V[x]) { if (REMOVE) { V[x].remove(); gone.push(x); } else pending.push(x); }
  if (isType && REMOVE) styles.filter(x => x.name === k.split('/')[1]).forEach(x => x.remove());
}
const mid = CO.Color.modes[0].modeId;
const wrong = want.filter(([n, to]) => V['Color:' + n].valuesByMode[mid].id !== V['Global:' + to].id).map(x => x[0]);
return { ...log, textStyles, missingFonts: [...missing], aliasMismatches: wrong, removed: gone.length, waitingForRemove: pending, extraModes: Object.keys(CO).filter(n => CO[n].modes.length > 1), otherCollections: cols.map(c => c.name).filter(n => !CO[n]), totals: Object.fromEntries(Object.keys(CO).map(n => [n, Object.keys(V).filter(k => k.startsWith(n + ':')).length - gone.filter(k => k.startsWith(n + ':')).length])) };
