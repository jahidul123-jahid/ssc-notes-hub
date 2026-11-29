const fs = require('fs');

const meta = JSON.parse(fs.readFileSync('scripts/notes_metadata.json', 'utf8'));

// Format note object
function formatNote(n) {
  return `  {
    noteId: '${n.noteId}',
    subjectId: '${n.subjectId}',
    chapterId: '${n.chapId}',
    title: '${n.title}',
    description: '${n.description}',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '${n.fileURL}',
    fileType: 'pdf',
    fileSize: '${n.fileSize}',
    pageCount: ${n.pageCount},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`;
}

const chemistryEntries = [];

// For chapters 1 to 10
for (let i = 1; i <= 10; i++) {
  const pad = String(i).padStart(2, '0');
  const chapId = `chm-${pad}`;
  
  const hc = meta.hardCopies.find(h => h.chapId === chapId);
  const sc = meta.softCopies.find(s => s.chapId === chapId);

  if (hc) {
    chemistryEntries.push(formatNote({
      noteId: `note-chm-ch${pad}-hardcopy`,
      subjectId: 'chemistry',
      chapId: chapId,
      title: `রসায়ন ${hc.chapNum} অধ্যায়: ${hc.chapName} - হার্ড কপি (মূল হাতে লেখা)`,
      description: `রসায়ন ${hc.chapNum} অধ্যায় (${hc.chapName}) মূল স্ক্যানকৃত সম্পূর্ণ ${hc.info.pageCount} পৃষ্ঠার হাতে লেখা হার্ড কপি নোট।`,
      fileURL: `/notes/${hc.engName}`,
      fileSize: hc.info.fileSize,
      pageCount: hc.info.pageCount
    }));
  }

  if (sc) {
    chemistryEntries.push(formatNote({
      noteId: `note-chm-ch${pad}-softcopy`,
      subjectId: 'chemistry',
      chapId: chapId,
      title: `রসায়ন ${sc.chapNum} অধ্যায়: ${sc.chapName} - সফট কপি`,
      description: `রসায়ন ${sc.chapNum} অধ্যায় (${sc.chapName}) পরিচ্ছন্ন ও নির্ভুল কম্পিউটার-টাইপড সম্পূর্ণ সফট কপি নোট।`,
      fileURL: `/notes/${sc.engName}`,
      fileSize: sc.info.fileSize,
      pageCount: sc.info.pageCount
    }));
  }
}

// Chapters 11 and 12
chemistryEntries.push(`  {
    noteId: 'note-chm-ch11-softcopy',
    subjectId: 'chemistry',
    chapterId: 'chm-11',
    title: 'রসায়ন ১১শ অধ্যায়: খনিজ সম্পদ: জীবাশ্ম - সফট কপি',
    description: 'রসায়ন ১১শ অধ্যায় (খনিজ সম্পদ: জীবাশ্ম) হাইড্রোকার্বন ও পলিমার সংক্রান্ত সম্পূর্ণ সফট কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/chm_ch11_khonij_sompod_jibashmo_soft_copy.pdf',
    fileType: 'pdf',
    fileSize: '0.9 MB',
    pageCount: 8,
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`);

chemistryEntries.push(`  {
    noteId: 'note-chm-ch12-softcopy',
    subjectId: 'chemistry',
    chapterId: 'chm-12',
    title: 'রসায়ন ১২শ অধ্যায়: আমাদের জীবনে রসায়ন - সফট কপি',
    description: 'রসায়ন ১২শ অধ্যায় (আমাদের জীবনে রসায়ন) গৃহস্থালি রসায়ন ও পরিষ্কারক সামগ্রী সংক্রান্ত সফট কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/chm_ch12_amader_jibone_rosayon_soft_copy.pdf',
    fileType: 'pdf',
    fileSize: '0.4 MB',
    pageCount: 5,
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`);

// BGS Chapter 3
const bgsHc = meta.hardCopies.find(h => h.chapId === 'bgs-chap-03');
const bgsSc = meta.softCopies.find(s => s.chapId === 'bgs-chap-03');

const bgsEntries = [
  formatNote({
    noteId: 'note-bgs-ch03-hardcopy',
    subjectId: 'bgs',
    chapId: 'bgs-chap-03',
    title: '৩য় অধ্যায়: সৌরজগৎ ও ভূমণ্ডল — মূল হার্ড কপি (হাতে লেখা)',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৩য় অধ্যায় (সৌরজগৎ ও ভূমণ্ডল) মূল স্ক্যানকৃত সম্পূর্ণ ২১ পৃষ্ঠার হাতে লেখা হার্ড কপি নোট।',
    fileURL: `/notes/${bgsHc.engName}`,
    fileSize: bgsHc.info.fileSize,
    pageCount: bgsHc.info.pageCount
  }),
  formatNote({
    noteId: 'note-bgs-ch03-handmaking',
    subjectId: 'bgs',
    chapId: 'bgs-chap-03',
    title: '৩য় অধ্যায়: সৌরজগৎ ও ভূমণ্ডল — সফট কপি',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৩য় অধ্যায় (সৌরজগৎ ও ভূমণ্ডল) নির্ভুল ও পরিপাটি কম্পিউটার-টাইপড সম্পূর্ণ সফট কপি নোট।',
    fileURL: `/notes/${bgsSc.engName}`,
    fileSize: bgsSc.info.fileSize,
    pageCount: bgsSc.info.pageCount
  })
];

fs.writeFileSync('scripts/chem_entries.txt', chemistryEntries.join(',\n'), 'utf8');
fs.writeFileSync('scripts/bgs_entries.txt', bgsEntries.join(',\n'), 'utf8');
console.log('Entries written to chem_entries.txt and bgs_entries.txt');
