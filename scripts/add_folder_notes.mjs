// Copy new notes from the inventory into public/notes and register them
// in INITIAL_NOTES (src/data/initialData.ts).
// Usage: node scripts/add_folder_notes.mjs <inventory.json>
import fs from 'fs';
import path from 'path';

const inv = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const dataPath = 'src/data/initialData.ts';
let src = fs.readFileSync(dataPath, 'utf8');
const nl = src.includes('\r\n') ? '\r\n' : '\n';

// chapterId -> chapterName
const chapterNames = {};
for (const m of src.matchAll(/"chapterId": "([^"]+)",[\s\S]*?"chapterName": "([^"]+)"/g)) chapterNames[m[1]] = m[2];

const prefix = { physics: 'phy', chemistry: 'chm', biology: 'bio', bgs: 'bgs' };
const toAdd = inv.filter(f => !f.dupOf && !f.onSite && !f.inDb);

// Number multiple handwritten parts per chapter
const partCount = {};
for (const f of toAdd) if (f.kind === 'hand') partCount[f.chapterId] = (partCount[f.chapterId] || 0) + 1;
const partSeen = {};

const entries = [];
for (const f of toAdd) {
  const chapterName = chapterNames[f.chapterId];
  if (!chapterName) throw new Error('Unknown chapter ' + f.chapterId);
  const num = f.chapterId.match(/(\d+)$/)[1];
  let fileName, title, description, noteId;
  if (f.kind === 'hand') {
    partSeen[f.chapterId] = (partSeen[f.chapterId] || 0) + 1;
    const part = partCount[f.chapterId] > 1 ? partSeen[f.chapterId] : 0;
    fileName = `${prefix[f.subjectId]}_ch${num}_handnote${part ? '_part' + part : ''}.pdf`;
    noteId = `note-${prefix[f.subjectId]}-ch${num}-handnote${part ? '-p' + part : ''}`;
    title = `${chapterName} — হাতে লেখা নোট${part ? ` (পর্ব ${'১২৩৪'[part - 1]})` : ''}`;
    description = `${chapterName} — মূল হাতে লেখা হ্যান্ডনোট (${f.pages} পৃষ্ঠা)।`;
  } else {
    fileName = `${prefix[f.subjectId]}_ch${num}_ai_notes.pdf`;
    noteId = `note-${prefix[f.subjectId]}-ch${num}-ai`;
    title = `${chapterName} — সফট কপি (AI নোট)`;
    description = `${chapterName} — পরিষ্কার ও সাজানো টাইপ করা নোট (${f.pages} পৃষ্ঠা)।`;
  }
  if (src.includes(`noteId: '${noteId}'`)) continue;
  fs.copyFileSync(f.file, path.join('public/notes', fileName));
  entries.push([
    '  {',
    `    noteId: '${noteId}',`,
    `    subjectId: '${f.subjectId}',`,
    `    chapterId: '${f.chapterId}',`,
    `    title: '${title.replace(/'/g, "\\'")}',`,
    `    description: '${description.replace(/'/g, "\\'")}',`,
    `    studentName: 'Jahidul Islam (মালিক)',`,
    `    rollNumber: 'মালিক',`,
    `    section: 'বিজ্ঞান',`,
    `    schoolName: 'SSC Note Box',`,
    `    fileURL: '/notes/${fileName}',`,
    `    fileType: 'pdf',`,
    `    fileSize: '${(f.size / 1e6).toFixed(1)} MB',`,
    `    pageCount: ${f.pages},`,
    `    downloadCount: 0,`,
    `    status: 'approved',`,
    `    createdAt: '2026-11-30T10:00:00.000Z'`,
    '  },'
  ].join(nl));
  console.log('added', noteId, '->', fileName);
}

// Insert before the end of INITIAL_NOTES
const start = src.indexOf('export const INITIAL_NOTES');
const end = src.indexOf(nl + '];', start);
if (start < 0 || end < 0) throw new Error('INITIAL_NOTES not found');
src = src.slice(0, end) + nl + entries.join(nl) + src.slice(end);
fs.writeFileSync(dataPath, src);
console.log('entries:', entries.length);
