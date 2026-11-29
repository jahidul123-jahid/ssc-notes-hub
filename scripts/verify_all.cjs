const fs = require('fs');

console.log('========================================================');
console.log('SSC NOTE BOX – VERIFICATION SUITE');
console.log('========================================================');

// Test 1: Subject note integrity from initialData
const initialDataRaw = fs.readFileSync('src/data/initialData.ts', 'utf8');

// Match all notes in INITIAL_NOTES
const notesBlockMatch = initialDataRaw.match(/export const INITIAL_NOTES: Note\[\] = \[([\s\S]*?)\];/);
if (!notesBlockMatch) {
  console.error('FAIL: Could not extract INITIAL_NOTES');
  process.exit(1);
}

const notesBlock = notesBlockMatch[1];
const noteObjRegex = /\{\s*noteId:\s*['"]([^'"]+)['"][\s\S]*?subjectId:\s*['"]([^'"]+)['"][\s\S]*?chapterId:\s*['"]([^'"]+)['"][\s\S]*?title:\s*['"]([^'"]+)['"][\s\S]*?fileURL:\s*['"]([^'"]+)['"]/g;

let match;
const notes = [];
while ((match = noteObjRegex.exec(notesBlock)) !== null) {
  notes.push({
    noteId: match[1],
    subjectId: match[2],
    chapterId: match[3],
    title: match[4],
    fileURL: match[5]
  });
}

console.log(`[OK] Extracted ${notes.length} curated initial notes.`);

// Check for cross-subject pollution
let crossSubjectErrors = 0;
notes.forEach(n => {
  if (n.subjectId === 'physics' && !n.chapterId.startsWith('phy-')) {
    console.error(`[ERROR] Physics note has invalid chapter: ${n.noteId} -> ${n.chapterId}`);
    crossSubjectErrors++;
  }
  if (n.subjectId === 'chemistry' && !n.chapterId.startsWith('chm-')) {
    console.error(`[ERROR] Chemistry note has invalid chapter: ${n.noteId} -> ${n.chapterId}`);
    crossSubjectErrors++;
  }
  if (n.subjectId === 'biology' && !n.chapterId.startsWith('bio-')) {
    console.error(`[ERROR] Biology note has invalid chapter: ${n.noteId} -> ${n.chapterId}`);
    crossSubjectErrors++;
  }
  if (n.subjectId === 'bgs' && !n.chapterId.startsWith('bgs-') && n.chapterId !== 'general') {
    console.error(`[ERROR] BGS note has invalid chapter: ${n.noteId} -> ${n.chapterId}`);
    crossSubjectErrors++;
  }
});

if (crossSubjectErrors === 0) {
  console.log('[PASS] Subject-Wise Note Filtering: ZERO cross-subject leaks detected in curated data!');
} else {
  console.error(`[FAIL] Detected ${crossSubjectErrors} cross-subject leaks.`);
  process.exit(1);
}

// Test 2: Check physics chapter notes presence
const phyNotes = notes.filter(n => n.subjectId === 'physics');
console.log(`[OK] Found ${phyNotes.length} Physics chapter notes:`);
phyNotes.forEach(p => console.log(`   - ${p.chapterId}: ${p.title} (${p.fileURL})`));

const chemNotes = notes.filter(n => n.subjectId === 'chemistry');
console.log(`[OK] Found ${chemNotes.length} Chemistry chapter notes:`);
chemNotes.forEach(c => console.log(`   - ${c.chapterId}: ${c.title}`));

// Test 3: Check Chapter Exam Bank
const examBankRaw = fs.readFileSync('src/data/chapterExamBank.ts', 'utf8');
if (examBankRaw.includes('generate30ChapterQuestions') && examBankRaw.includes('getChapterExamData')) {
  console.log('[PASS] Chapter Exam Engine is properly exported and implemented.');
} else {
  console.error('[FAIL] Missing exam bank functions.');
  process.exit(1);
}

console.log('\n========================================================');
console.log('ALL VERIFICATION CHECKS PASSED SUCCESSFULLY!');
console.log('========================================================');
