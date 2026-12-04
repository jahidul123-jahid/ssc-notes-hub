// Build notebook-style note PDFs (handwriting font, orange margin, logo watermark).
// Usage: node scripts/notebook/build.mjs notes-src/<subject>/<file>.md [...more]
// Output: public/notes/<subject>_<file>_notes.pdf
//
// Source format (one line per item):
//   ---                       front matter: subject:, chapter:, part: (optional)
//   MAIN TOPIC:               underlined label
//   [] text                   checkbox line;  **term** -> underlined term
//   # Bangla title | English  centered section title with rule
//   => heading                arrow heading (underlined)
//   ## heading                bold underlined sub heading
//   i. / 1. / ক. text         indented numbered item
//   - text                    indented bullet
//   | a | b |                 table row (first row = header)
//   ===                       page break
//   anything else             paragraph
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FONT = pathToFileURL(path.join(ROOT, 'scripts/notebook/BenSenHandwriting.ttf')).href;
const LOGO = pathToFileURL(path.join(ROOT, 'public/logo.png')).href;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const TMP = process.env.TEMP || process.env.TMP || '.';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<u>$1</u>')
  .replace(/__(.+?)__/g, '<b>$1</b>')
  .replace(/\^(\S+?)\^/g, '<sup>$1</sup>')
  .replace(/~(\S+?)~/g, '<sub>$1</sub>');

function parse(src) {
  const meta = {};
  let body = src.replace(/\r\n/g, '\n');
  const fm = body.match(/^---\n([\s\S]*?)\n---\n/);
  if (fm) {
    for (const l of fm[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
    body = body.slice(fm[0].length);
  }
  const out = [];
  let table = null;
  const flushTable = () => {
    if (!table) return;
    const [head, ...rows] = table;
    out.push('<table><tr>' + head.map((c) => `<th>${inline(c)}</th>`).join('') + '</tr>' +
      rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table>');
    table = null;
  };
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('|')) {
      const cells = line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;
      (table ||= []).push(cells);
      continue;
    }
    flushTable();
    if (!line) continue;
    let m;
    if (line === '===') out.push('<div class="pb"></div>');
    else if (/^MAIN TOPIC:?$/i.test(line)) out.push('<p class="label"><u>MAIN TOPIC:</u></p>');
    else if ((m = line.match(/^\[\]\s*(.*)$/))) out.push(`<p class="cb"><span class="box">☐</span>${inline(m[1])}</p>`);
    else if ((m = line.match(/^#\s+(.*)$/))) {
      const [a, b] = m[1].split('|').map((x) => x.trim());
      out.push(`<div class="title"><div>${inline(a)}</div>${b ? `<div class="en">${inline(b)}</div>` : ''}<hr></div>`);
    }
    else if ((m = line.match(/^=>\s*(.*)$/))) out.push(`<p class="arrow">⇒ <u>${inline(m[1])}</u></p>`);
    else if ((m = line.match(/^##\s+(.*)$/))) out.push(`<p class="sub"><u>${inline(m[1])}</u></p>`);
    else if ((m = line.match(/^((?:[ivx]+|\d+|[০-৯]+|[ক-হ]))[.)]\s+(.*)$/))) out.push(`<p class="li"><span class="n">${m[1]}.</span> ${inline(m[2])}</p>`);
    else if ((m = line.match(/^-\s+(.*)$/))) out.push(`<p class="li"><span class="n">•</span> ${inline(m[1])}</p>`);
    else out.push(`<p>${inline(line)}</p>`);
  }
  flushTable();
  return { meta, html: out.join('\n') };
}

function page({ meta, html }) {
  return `<!doctype html><html lang="bn"><head><meta charset="utf-8"><title>${esc(meta.chapter || '')}</title>
<style>
@font-face { font-family: 'BenSen'; src: url('${FONT}'); unicode-range: U+0980-09FF, U+0964-0965, U+200C-200D, U+25CC; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: 'BenSen', Arial, sans-serif; font-size: 14.5pt; line-height: 1.65; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.margin { position: fixed; top: 0; bottom: 0; left: 21mm; width: 0; border-left: 1.6px solid #f07a4a; z-index: 2; }
.topline { position: fixed; left: 0; right: 0; top: 24mm; border-top: 1px solid #9ca3af; z-index: 2; }
.wm { position: fixed; top: 50%; left: 50%; width: 95mm; height: 95mm; margin: -47.5mm 0 0 -47.5mm; background: url('${LOGO}') center/contain no-repeat; opacity: .09; z-index: 0; }
table.sheet { width: 100%; border-collapse: collapse; position: relative; z-index: 1; }
table.sheet > thead td { height: 29mm; padding: 0; }
table.sheet > tfoot td { height: 14mm; padding: 0; }
table.sheet > tbody > tr > td { padding: 0 13mm 0 26mm; }
p { margin: 0 0 1.5mm; }
p.label { font-family: Arial, sans-serif; font-size: 12pt; margin-bottom: 2mm; }
p.cb { padding-left: 7mm; text-indent: -7mm; }
.box { display: inline-block; width: 7mm; text-indent: 0; font-family: 'Segoe UI Symbol', Arial; }
p.arrow { margin-top: 3mm; }
p.sub { font-weight: bold; margin-top: 3mm; }
p.li { padding-left: 12mm; text-indent: -6mm; }
p.li .n { display: inline-block; min-width: 6mm; font-family: Arial, sans-serif; font-size: 12pt; }
.title { text-align: center; margin: 5mm auto 4mm; break-inside: avoid; }
.title .en { font-family: Arial, sans-serif; font-size: 12pt; }
.title hr { width: 55%; border: 0; border-top: 1px solid #555; margin: 1mm auto 0; }
table:not(.sheet) { border-collapse: collapse; width: 100%; margin: 2mm 0 3mm; font-size: 13pt; }
table:not(.sheet) th, table:not(.sheet) td { border: 1px solid #777; padding: 1mm 2mm; text-align: left; vertical-align: top; }
table:not(.sheet) th { background: rgba(240,122,74,.12); }
tr, p { break-inside: avoid; }
.pb { break-after: page; }
.cover { height: 246mm; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; break-after: page; gap: 4mm; }
.cover .s { font-size: 17pt; }
.cover .c { font-size: 25pt; font-weight: bold; line-height: 1.4; }
.cover .p { font-size: 17pt; }
.cover .brand { margin-top: 10mm; font-family: Arial, sans-serif; font-size: 11pt; color: #555; letter-spacing: .5px; }
</style></head><body>
<div class="margin"></div><div class="topline"></div><div class="wm"></div>
<table class="sheet"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>
<div class="cover">
  ${meta.subject ? `<div class="s">${inline(meta.subject)}</div>` : ''}
  <div class="c">${inline(meta.chapter || '')}</div>
  ${meta.part ? `<div class="p">${inline(meta.part)}</div>` : ''}
  <div class="brand">SSC Note Box Hub</div>
</div>
${html}
</td></tr></tbody></table></body></html>`;
}

for (const file of process.argv.slice(2)) {
  const abs = path.resolve(file);
  const parsed = parse(fs.readFileSync(abs, 'utf8'));
  const subject = path.basename(path.dirname(abs));
  const name = path.basename(abs, '.md');
  const htmlPath = path.join(TMP, `nb_${subject}_${name}.html`);
  fs.writeFileSync(htmlPath, page(parsed));
  const pdf = path.join(ROOT, 'public/notes', `${subject}_${name}_notes.pdf`);
  const before = fs.existsSync(pdf) ? fs.statSync(pdf).mtimeMs : 0;
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', `--user-data-dir=${path.join(TMP, 'edgeprint')}`, '--no-pdf-header-footer', '--allow-file-access-from-files', `--print-to-pdf=${pdf}`, pathToFileURL(htmlPath).href], { stdio: 'ignore' });
  // Edge may finish writing after the launcher exits: wait for a fresh, stable file
  let last = -1;
  for (let i = 0; i < 120; i++) {
    const st = fs.existsSync(pdf) ? fs.statSync(pdf) : null;
    if (st && st.mtimeMs > before && st.size === last) break;
    last = st && st.mtimeMs > before ? st.size : -1;
    execFileSync(process.execPath, ['-e', 'setTimeout(()=>{},500)']);
  }
  console.log('built', path.relative(ROOT, pdf));
}
