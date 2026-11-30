// Inventory the owner's notes folder: map each PDF to subject/chapter,
// detect AI-made (has a text layer) vs handwritten (scanned images),
// drop duplicates and files already on the site.
// Usage: node scripts/inventory_notes.mjs "<notes root>" > out.json
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const root = process.argv[2];
const SUBJECTS = {
  '01': 'bangla-1st',
  '02': 'bangla-2nd',
  '08': 'physics',
  '09': 'chemistry',
  '10': 'biology',
  '12': 'bgs'
};

function chapterIdFor(subjectId, n) {
  const nn = String(n).padStart(2, '0');
  switch (subjectId) {
    case 'physics': return `phy-${nn}`;
    case 'chemistry': return `chm-${nn}`;
    case 'biology': return `bio-${nn}`;
    case 'bgs': return `bgs-chap-${nn}`;
    case 'bangla-2nd': return `b2-chap-${nn}`;
    case 'bangla-1st':
      if (n <= 15) return `b1-prose-${nn}`;
      if (n <= 30) return `b1-poem-${String(n - 15).padStart(2, '0')}`;
      return `b1-sahapath-${String(n - 30).padStart(2, '0')}`;
  }
  return null;
}

const md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');

async function inspect(file) {
  const data = new Uint8Array(fs.readFileSync(file));
  const doc = await pdfjs.getDocument({ data, verbosity: 0, isEvalSupported: false }).promise;
  let chars = 0;
  for (let p = 1; p <= Math.min(3, doc.numPages); p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    chars += tc.items.reduce((s, i) => s + (i.str || '').trim().length, 0);
  }
  const pages = doc.numPages;
  await doc.destroy();
  return { pages, textChars: chars };
}

const siteHashes = new Set(fs.readdirSync('public/notes').map(f => md5(path.join('public/notes', f))));

const out = [];
for (const subjDir of fs.readdirSync(root)) {
  const subjectId = SUBJECTS[subjDir.slice(0, 2)];
  if (!subjectId) continue;
  const subjPath = path.join(root, subjDir);
  const walk = (dir, chapterNo) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      if (fs.statSync(p).isDirectory()) {
        const m = name.match(/^(\d+)_/);
        walk(p, m ? Number(m[1]) : chapterNo);
      } else if (name.toLowerCase().endsWith('.pdf')) {
        out.push({ subjectId, chapterNo, chapterId: chapterNo ? chapterIdFor(subjectId, chapterNo) : null, file: p, name, size: fs.statSync(p).size });
      }
    }
  };
  walk(subjPath, null);
}

const seen = new Map();
for (const f of out) {
  f.hash = md5(f.file);
  f.onSite = siteHashes.has(f.hash);
  f.dupOf = seen.get(f.hash) || null;
  if (!seen.has(f.hash)) seen.set(f.hash, f.file);
  if (!f.dupOf) {
    try {
      Object.assign(f, await inspect(f.file));
    } catch (e) {
      f.error = String(e.message || e);
    }
    f.kind = f.textChars > 80 ? 'ai' : 'hand';
  }
}
process.stdout.write(JSON.stringify(out, null, 1));
