#!/usr/bin/env node
// Usage: node tokens.js <suggest|build|recheck|font|change|figma> … (see SKILL.md)
const fs = require('fs'), path = require('path'), E = require('./engine.js');
const ASSETS = path.join(__dirname, '..', 'assets'), NS = 'design-token-builder';
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const args = process.argv.slice(2), cmd = args.shift();
const opt = n => { const i = args.indexOf('--' + n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const say = s => console.log(s), today = new Date().toISOString().slice(0, 10);
const put = (dir, name, text) => { fs.mkdirSync(dir, { recursive: true }); const f = path.resolve(dir, name); fs.writeFileSync(f, text); return f; };
const js = o => JSON.stringify(o).replace(/</g, '\\u003c');

function fontInfo(family) {
  const q = family.trim().toLowerCase();
  for (const l of fs.readFileSync(path.join(ASSETS, 'google-fonts.txt'), 'utf8').split('\n')) {
    const [name, thai, w] = l.split('|');
    if (name.toLowerCase() === q) return { name, thai: thai === 'T', weights: w.split(',').map(Number) };
  }
  return null;
}
function lineHeightNotes(c, f) {
  const n = c.font.family, lh = E.bodyLineHeight(n), google = c.font.source !== 'upload';
  if (c.lineHeightRule !== 2) return google && f && f.thai && (lh > 1.5 || E.unsuitedForBody(n)) ? [`"${n}" needs more line height for Thai, but this set uses the older line heights. Offer the upgrade in reference/change-mode.md.`] : [];
  if (!google) return [`"${n}" has not been measured: body uses line height ${lh}. Check Thai text with stacked marks, such as "ผู้ ที่ กู้ ปี้", over two lines.`];
  if (!f || !f.thai) return [];
  if (E.unsuitedForBody(n)) return [`"${n}" is not recommended for body text: its Thai marks can touch the next line at line height ${lh}. Use it for headlines and choose another font for body.`];
  return [`Body line height is ${lh}${lh > 1.5 ? `, because Thai marks in "${n}" are taller than usual` : ''}. Headline line heights suit one line: Thai headlines that wrap may touch.`];
}
function fontNotes(c) {
  const f = fontInfo(c.font.family), out = [];
  out.push(...lineHeightNotes(c, f));
  if (c.font.source === 'upload') {
    out.push(`Font "${c.font.family}" was uploaded: it may need a paid licence. Check before using it in a real product.`);
    if (!(c.font.files || []).length) out.push('No font file was given, so the preview shows a fallback unless the font is installed.');
    return out;
  }
  if (!f) return [...out, `"${c.font.family}" is not on Google Fonts: check the spelling, or treat it as an uploaded font.`];
  if (!f.thai) out.push(`"${f.name}" has no Thai characters: Thai text will use a fallback font.`);
  const miss = c.weights.filter(w => !f.weights.includes(w));
  if (miss.length) out.push(`"${f.name}" has no weight ${miss.join(', ')}.`);
  return out;
}
function fontCss(c) {
  const fam = c.font.family;
  if (c.font.source === 'upload') return '<style>' + (c.font.files || []).map(f => {
    const ext = path.extname(f.path).slice(1).toLowerCase(), fmt = { ttf: 'truetype', otf: 'opentype', woff: 'woff', woff2: 'woff2' }[ext];
    if (!fmt) throw Error(`${f.path}: use a .ttf, .otf, .woff or .woff2 file`);
    return `@font-face{font-family:"${fam.replace(/["<\\]/g, '')}";font-weight:${f.weight || 400};src:url(data:font/${ext};base64,${fs.readFileSync(f.path).toString('base64')}) format("${fmt}")}`;
  }).join('') + '</style>';
  const g = fontInfo(fam); if (!g) return '';
  const w = c.weights.filter(x => g.weights.includes(x));
  return `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(g.name).replace(/%20/g, '+')}:wght@${w.join(';')}&display=swap">`
    + w.map(x => `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/${E.slug(g.name)}/${x}.css">`).join('');
}
function notes(n) {
  if (!n.rows.length && !n.large.length && !n.darkLabels.length) return 'Hand-off notes: none — every colour pair passes WCAG AA.';
  const o = [];
  if (n.rows.length) o.push('| Token | Value | Against | Ratio | Status | Use with |', '|---|---|---|---|---|---|', ...n.rows.map(r => `| \`${r.token}\` | \`${r.value}\` | \`${r.against}\` | ${r.ratio.toFixed(2)}:1 | ${r.status} | ${r.use} |`));
  if (n.darkLabels.length) o.push(`Use \`content.dark\` for labels on: ${n.darkLabels.map(x => `\`${x}\``).join(', ')}`);
  if (n.large.length) o.push(`Below 4.5:1 by design, for icons and large text only: ${n.large.join(' · ')}`);
  return o.join('\n');
}
function output(t, dir) {
  const c = t.$extensions[NS], r = E.check(t), s = `${E.slug(c.project) || 'design'}-v${c.version}`;
  if (r.bad.length) { say('CHECK FAILED\n' + r.bad.join('\n')); process.exit(1); }
  const cfg = { weights: [400, 700], font: { family: Object.values(t.typography.global).find(x => x.$type === 'fontFamily').$value, source: 'google' }, ...c };
  const html = fs.readFileSync(path.join(ASSETS, 'preview.html'), 'utf8')
    .replace('__FONT__', () => fontCss(cfg)).replace(/__TITLE__/g, () => c.project.replace(/[<&]/g, x => ({ '<': '&lt;', '&': '&amp;' }[x]))).replace('__TOKENS__', () => js(t));
  say(put(dir, `${s}-preview.html`, html)); say(put(dir, `${s}-tokens.json`, JSON.stringify(t, null, 2) + '\n'));
  const n = r.counts;
  say(`Checks passed · v${c.version} · global ${n.global}, color ${n.color}, typography ${n.typography}, spacing ${n.spacing}, radius ${n.radius}`);
  fontNotes(cfg).forEach(x => say('Font: ' + x));
  if (c.primary && c.neutral) say(recheck(c).join('\n') || 'Colour check passed');
  say('\n' + notes(r.notes));
}

const show = v => typeof v === 'string' || typeof v === 'number' ? String(v) : Object.entries(v).map(([k, x]) => `${k} ${x}`).join(', ');
function changelog(d, v, old) {
  const q = s => '`' + s + '`', sec = [];
  const table = (title, head, rows) => { if (rows.length) sec.push(`### ${title} (${rows.length})\n\n| ${head.join(' | ')} |\n|${head.map(() => '---').join('|')}|\n${rows.map(r => `| ${r.join(' | ')} |`).join('\n')}`); };
  table('Changed', ['Token', 'Old value', 'New value'], d.changed.map(([k, a, b]) => {
    if (typeof a !== 'object') return [q(k), q(show(a)), q(show(b))];
    const ks = Object.keys(b).filter(x => a[x] !== b[x]); return [q(k), ...[a, b].map(o => ks.map(x => `${x} ${q(o[x])}`).join('<br>'))];
  }));
  table('Added', ['Token', 'Value'], d.added.map(([k, a]) => [q(k), q(show(a))]));
  table('Removed', ['Token', 'Last value'], d.removed.map(([k, a]) => [q(k), q(show(a))]));
  table('Looks different because a token it uses changed', ['Token', 'Was', 'Now'], d.affected.map(([k, a, b]) => {
    if (typeof a !== 'object') return [q(k), q(show(a)), q(show(b))];
    const ks = Object.keys(b).filter(x => show(a[x]) !== show(b[x])); return [q(k), ...[a, b].map(o => ks.map(x => `${x} ${show(o[x])}`).join('<br>'))];
  }));
  const kind = { major: 'Major — tokens were removed or renamed; update anything that uses them.', minor: 'Minor — new tokens; existing names still work.', patch: 'Patch — values changed; names are the same.' }[d.bump];
  const head = '# Token changelog\n';
  return `${head}\n## ${v} — ${today}\n\n${kind}\n\n${sec.join('\n\n')}\n${old ? '\n' + old.replace(head, '').trim() + '\n' : ''}`;
}

// Independent re-check of the chosen colours against reference/color-rules.md.
const RANGE = { success: [118, 188], warning: [44, 108], error: [5, 44], info: [210, 280] };
function recheck(c) {
  const out = [], n = E.ramp(c.neutral).steps, picked = c.suggested || [], hue = x => E.lch(x)[2], has = k => E.HEX.test(c[k] || '');
  const roles = { secondary: 'brand_secondary', accent: 'accent' };
  for (const k of ['primary', 'secondary', 'accent', ...E.STATUS]) if (has(k)) {
    const role = k === 'primary' ? 'brand' : roles[k] || k, r = E.ramp(c[k]), fill = r.steps[E.solidStep(role, r, n[E.DARK])], text = r.steps[E.contentSteps(role, r, n[50])[0]];
    const a = Math.max(E.contrast(fill, E.WHITE), E.contrast(fill, n[E.DARK])), b = E.contrast(text, n[50]);
    if (a < 4.5) out.push(`${k}: button label ${a.toFixed(2)}:1, needs 4.5:1`);
    if (b < 4.5) out.push(`${k}: text ${b.toFixed(2)}:1, needs 4.5:1`);
  }
  if (picked.includes('secondary') && has('secondary') && E.toHsl(c.primary)[1] >= 12) {
    const d = ((E.toHsl(c.secondary)[0] - E.toHsl(c.primary)[0] + 540) % 360) - 180, off = Math.min(...[90, 180, -90, -180].map(x => Math.abs(d - x)));
    if (off > SQUARE_TOLERANCE) out.push(`secondary: ${Math.round(d)}° from Primary, not a square angle`);
  }
  if (E.STATUS.every(has)) {
    if (picked.includes('status')) for (const k of E.STATUS) { const [lo, hi] = RANGE[k], h = hue(c[k]); if (h < lo || h > hi) out.push(`${k}: hue ${Math.round(h)}° is outside ${lo}–${hi}°`); }
    const all = [...E.STATUS, 'primary', ...(has('secondary') ? ['secondary'] : [])];
    for (let i = 0; i < E.STATUS.length; i++) for (let j = i + 1; j < all.length; j++) { const d = E.deltaE(c[all[i]], c[all[j]]); if (d < 10) out.push(`Note: ${all[i]} and ${all[j]} look alike (difference ${d.toFixed(1)}, aim for 11): add an icon or a label`); }
  }
  return out;
}
const SQUARE_TOLERANCE = 15;
const TEXT = {
  th: { title: 'เลือกสีที่เข้ากับ Primary', submit: 'ใช้ชุดสีนี้', buttons: ['ปุ่มหลัก', 'ปุ่มรอง', 'ปุ่ม', 'ข้อความ'], heads: ['เลือกสี Secondary', 'เลือกสี Accent', 'เลือกสี Neutral', 'เลือกชุดสี Status'], near: 'Secondary โทนเดียวกับ ', hard: o => `${o.role[0].toUpperCase() + o.role.slice(1)} ที่ใส่มา contrast ไม่ผ่าน: ได้ ${o.ratio.toFixed(2)}:1 ต้องได้ 4.5:1`, keep: white => 'ใช้สีเดิม ระบบจะใช้' + (white ? 'เฉดเข้มขึ้นกับปุ่มและข้อความ' : 'ตัวอักษรเข้มบนปุ่ม และเฉดเข้มขึ้นกับข้อความ'), fixed: o => `<b>✅ แนะนำ</b>ผ่าน ${o.fixRatio.toFixed(2)}:1`,
    hues: ['แดง', 'ส้ม', 'เหลือง', 'เขียวตอง', 'เขียว', 'เขียวมรกต', 'ฟ้าอมเขียว', 'ฟ้า', 'น้ำเงิน', 'ม่วง', 'ชมพูม่วง', 'ชมพู'],
    names: { 'Primary tint': 'อมโทน Primary', 'Pure grey': 'เทากลาง', 'Warm grey': 'เทาอุ่น', 'Cool grey': 'เทาเย็น', 'Tuned to Primary': 'เข้ากับ Primary', Warm: 'โทนอุ่น', Cool: 'โทนเย็น', Soft: 'นุ่มนวล' } },
  en: { title: 'Choose colours that go with Primary', submit: 'Use these colours', buttons: ['Primary', 'Secondary', 'Button', 'Text'], heads: ['Choose Secondary', 'Choose Accent', 'Choose Neutral', 'Choose a Status set'], near: 'Secondary shares a hue with ', hard: o => `Your ${o.role} fails contrast: ${o.ratio.toFixed(2)}:1, needs 4.5:1`, keep: white => 'Keep it: ' + (white ? 'darker shades are used for buttons and text' : 'dark labels on buttons, a darker shade for text'), fixed: o => `<b>✅ Suggested</b>Passes ${o.fixRatio.toFixed(2)}:1`,
    hues: ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Emerald', 'Cyan', 'Sky', 'Blue', 'Violet', 'Magenta', 'Pink'],
    names: Object.fromEntries(['Primary tint', 'Pure grey', 'Warm grey', 'Cool grey', 'Tuned to Primary', 'Warm', 'Cool', 'Soft'].map(x => [x, x])) },
};

const run = {
  build([f, dir = '.']) { output(E.build(read(f)), dir); },
  font([name]) {
    const f = fontInfo(name || '');
    say(f ? `${f.name} · Thai: ${f.thai ? 'yes' : 'no'} · weights: ${f.weights.join(', ')}${!f.thai ? '' : E.unsuitedForBody(f.name) ? ' · not recommended for body text' : ` · body line height: ${E.bodyLineHeight(f.name)}`}` : `"${name}" is not on Google Fonts`);
  },
  suggest([f, dir = '.', lang = 'th', text]) {
    const c = { ...read(f) }, th = lang === 'th', T = th ? TEXT.th : TEXT.en;
    for (const k of ['primary', 'neutral', 'secondary', 'accent', ...E.STATUS]) if (typeof c[k] === 'string') c[k] = /^(suggest|none)$/i.test(c[k]) ? c[k].toLowerCase() : c[k].toUpperCase();
    if (!E.HEX.test(c.primary || '')) throw Error('primary: a #RRGGBB hex is required');
    if (c.neutral === 'suggest') c.neutral = null;
    const g = E.suggest(c), n = g.neutral, name = x => T.hues[Math.floor(((E.toHsl(x)[0] + 15) % 360) / 30)], on = x => E.label(x, n), P = E.fillOf('brand', c.primary, n);
    // Compact form data: hex without "#", and "+" where the label must be dark.
    const h6 = x => x.slice(1) + (on(x) === E.WHITE ? '' : '+'), hue = x => [h6(x), name(x)];
    const warn = (sec, set) => { if (!E.HEX.test(sec || '')) return ''; const l = E.lookalikes(sec, set); return l.length ? T.near + l.map(k => k[0].toUpperCase() + k.slice(1)).join(', ') : ''; };
    const sets = g.status.map((l, i) => l.map(o => [T.names[o.name], warn(g.secondary[i] || c.secondary, o.set), ...E.STATUS_ORDER.map(k => h6(o.set[k]))]));
    const hard = E.hardToRead(c, n);
    const data = { p: h6(c.primary), f: h6(P), k: E.ramp(n).steps[E.DARK], w: T.buttons, h: T.heads, x: hard.map(o => [o.role, T.hard(o), [h6(o.fill), o.text.slice(1), o.hex.slice(1), T.keep(on(o.fill) === E.WHITE)], [o.fix.slice(1), o.fix.slice(1), o.fix.slice(1), T.fixed(o)]]), o: [g.secondary.map(hue), g.accent.map(hue), g.neutrals.map(o => [o.hex.slice(1), T.names[o.name], [100, 300, 500, 700, 900].map(k => E.ramp(o.hex).steps[k].slice(1))]), sets] };
    if (!hard.length && !data.o.some(l => l.length)) { say('Nothing to choose: go on to build.'); return; }
    const html = fs.readFileSync(path.join(ASSETS, 'forms', 'colors.html'), 'utf8').replace('__TITLE__', T.title).replace('__SUBMIT__', T.submit).replace('__DATA__', () => js(data));
    say(put(dir, 'colors.html', html));
    if (hard.length) say(`Hard to read: ${hard.map(o => `${o.role} ${o.hex} ${o.ratio.toFixed(2)}:1, suggested ${o.fix} ${o.fixRatio.toFixed(2)}:1`).join(' · ')}`);
    if (!text) return;
    const line = (h, l) => { if (l.length) say(`${h}: ${l.join(' · ')}`); };
    line(T.heads[0], g.secondary.map(x => `${name(x)} ${x}`)); line(T.heads[1], g.accent.map(x => `${name(x)} ${x}`)); line(T.heads[2], g.neutrals.map(o => `${T.names[o.name]} ${o.hex}`));
    g.status.forEach((l, i) => line(T.heads[3] + (g.status.length > 1 ? ` (${g.secondary[i]})` : ''), l.map(o => `${T.names[o.name]} ${E.STATUS_ORDER.map(k => o.set[k]).join(' ')}`)));
  },
  recheck([f]) {
    if (f) { say(recheck(read(f)).join('\n') || 'Colour check passed'); return; }
    let n = 0, sets = 0; const bad = [];
    for (let h = 0; h < 360; h += 30) for (const s of [0, 45, 75, 100]) for (const l of [25, 45, 60]) {
      const primary = E.toHex(h, s, l), g = E.suggest({ primary, secondary: 'suggest' }); n++;
      if (g.neutrals.length !== 3 || g.secondary.length !== 3 || g.status.some(x => x.length !== 3)) bad.push(`${primary}: fewer than 3 options`);
      g.secondary.forEach((secondary, i) => g.status[i].forEach(o => { sets++; const r = recheck({ primary, secondary, neutral: g.neutral, ...o.set, suggested: ['secondary', 'status'] }).filter(x => !x.startsWith('Note')); r.forEach(x => bad.push(`${primary} + ${secondary}: ${x}`)); }));
    }
    say(`${n} Primary colours, ${sets} sets, ${bad.length} problems`); bad.slice(0, 20).forEach(x => say(x)); if (bad.length) process.exit(1);
  },
  change([f, g, dir = '.'], from) {
    const old = read(f), ch = read(g), saved = (old.$extensions || {})[NS]; let next;
    const inputs = ch.inputs || {}, edits = ch.edits || [];
    if (saved && !saved.imported) next = E.build({ lineHeightRule: 1, ...saved, ...inputs, font: { ...saved.font, ...(typeof inputs.font === 'string' ? { family: inputs.font } : inputs.font) }, edits: [...(saved.edits || []), ...edits] });
    else if (Object.keys(inputs).length) next = E.build({ lineHeightRule: 1, version: (saved || {}).version || '1.0.0', ...inputs, edits });
    else {
      next = JSON.parse(JSON.stringify(old)); edits.forEach(e => E.applyEdit(next, e));
      next.$extensions = { ...next.$extensions, [NS]: { project: ch.project || (saved || {}).project || 'Design', version: (saved || {}).version || '1.0.0', imported: true } };
    }
    const d = E.diff(old, next); if (!d.bump) { say('Nothing changed.'); return; }
    const c = next.$extensions[NS]; c.version = E.bump((saved || {}).version || '1.0.0', d.bump);
    const log = from || path.join(path.dirname(f), 'changelog.md'), prev = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';
    output(next, dir); say('\n' + put(dir, 'changelog.md', changelog(d, c.version, prev)));
    say(`${d.bump}: ${d.changed.length} changed, ${d.added.length} added, ${d.removed.length} removed, ${d.affected.length} affected`);
  },
  figma([f, dir = '.'], _, fromFile) {
    const t = read(f), F = E.flat(t), c = (t.$extensions || {})[NS] || {}, d = fromFile && E.diff(read(fromFile), t);
    const keep = d && new Set([...d.added, ...d.changed].map(x => x[0])), want = k => !keep || keep.has(k);
    const num = v => parseFloat(v), fig = k => k.replace('border-0.5', 'border-0-5'), G = {}, gs = [], C = [], N = [], T = [];
    const gname = r => { const [fam, , ...x] = r.split('.'), k = fig(x.join('.')); return fam === 'color' ? (/^(white|black)$/.test(k) ? `color/${k}` : `color/${k.replace(/-\d+$/, '')}/${k}`) : fam === 'typography' ? `typography/${/^(font-family|font-size|font-weight|line-height|letter-spacing)/.exec(k)[1]}/${k}` : `${fam}/${k}`; };
    const alias = v => gname(v.slice(1, -1)), short = s => s.replace(/^color\/(?:[a-z-]+\/)?/, '');
    const use = k => (F[k].$description || E.describe(k)).split(' · ').slice(1).join(' · ');
    for (const k in F) {
      if (!want(k) || k.startsWith('elevation.')) continue;
      const [fam, tier, ...x] = k.split('.'), v = F[k].$value;
      if (tier === 'global') {
        const m = /^(\w+)-(50|\d00|950)$/.exec(x[0]);
        if (fam === 'color' && m && E.STEPS.includes(+m[2])) (G[m[1]] = G[m[1]] || {})[m[2]] = v.slice(1);
        else gs.push(`${gname(k)}=${fam === 'color' || F[k].$type === 'fontFamily' ? v : num(v)}`);
      } else if (fam === 'color') C.push(`${x.join('/')}>${short(alias(v))}|${use(k)}`);
      else if (fam === 'typography') T.push(`${x[0]}>${['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing'].map(p => alias(v[p]).split('/').pop().replace(/^(font-family|font-size|font-weight|line-height|letter-spacing)-/, '')).join(',')}|${use(k)}`);
      else N.push(`${fam}/${x[0]}>${alias(v).split('/')[1]}|${use(k)}`);
    }
    const R = {}; for (const p in G) { const s = E.STEPS.filter(s => G[p][s]); if (s.length === 11) R[p] = s.map(x => G[p][x]).join(); else s.forEach(x => gs.push(`color/${p}/${p}-${x}=#${G[p][x]}`)); }
    const X = d ? d.removed.filter(x => !x[0].startsWith('elevation.')).flatMap(([k]) => { const [fam, tier, ...x] = k.split('.'); return tier === 'global' ? ['Global:' + gname(k)] : fam === 'color' ? ['Color:' + x.join('/')] : [`Foundation:${fam}/${x[0]}`]; }) : [];
    const anchor = c.primary ? E.ramp(c.primary).anchor : 500;
    const sh = {}; for (const k in t.elevation.semantic) { const v = F[t.elevation.semantic[k].$value.slice(1, -1)].$value; sh[k] = [num(v.offsetX), num(v.offsetY), num(v.blur), num(v.spread), alias(v.color), use(`elevation.semantic.${k}`)]; }
    const A = path.join(ASSETS, 'figma'), fill = (n, o) => fs.readFileSync(path.join(A, n), 'utf8').replace('__DATA__', () => JSON.stringify(o));
    const files = [put(dir, '1-variables.js', fill('variables.js', { R, G: gs.join(';'), C: C.join(';'), N: N.join(';'), T: T.join(';'), X })), put(dir, '2-pages.js', fill('pages.js', { project: c.project || 'Design tokens', anchor: `color/primary/primary-${anchor}`, shadow: sh }))];
    files.forEach(x => say(`${x} (${fs.statSync(x).size} bytes)`));
    if (d) say(`Only what changed since ${path.basename(fromFile)}${X.length ? ` · deletes ${X.length} variables once REMOVE is true` : ''}`);
  },
};
try { if (!run[cmd]) throw Error('Commands: suggest, build, recheck, font, change, figma'); const a = opt('changelog'), b = opt('from'); run[cmd](args, a, b); }
catch (e) { console.error('ERROR ' + e.message); process.exit(1); }
