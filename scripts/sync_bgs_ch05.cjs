const fs = require('fs');
const path = require('path');
const { PDFDocument } = require('pdf-lib');

async function run() {
  const softPdf = '05 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ.pdf';
  const hardSrc = 'source_notes/bgs_notes/ch05_bangladesher_nodnodi_o_sompod.pdf';

  const softBytes = fs.readFileSync(softPdf);
  const softDoc = await PDFDocument.load(softBytes);
  const softPages = softDoc.getPageCount();
  const softMb = (softBytes.length / (1024 * 1024)).toFixed(1) + ' MB';

  const hardBytes = fs.readFileSync(hardSrc);
  const hardDoc = await PDFDocument.load(hardBytes);
  const hardPages = hardDoc.getPageCount();
  const hardMb = (hardBytes.length / (1024 * 1024)).toFixed(1) + ' MB';

  console.log(`Soft: ${softPages} p, ${softMb} | Hard: ${hardPages} p, ${hardMb}`);

  // Copy soft variants
  const softNames = [
    '05 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ.pdf',
    '05 বাংলাদেশ ও বিশ্ব পরিচয় - বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ.pdf',
    '05 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ.pdf',
    'bgs_ch05_bangladesher_nodnodi_o_sompod.pdf'
  ];

  softNames.forEach(name => {
    fs.copyFileSync(softPdf, name);
    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(softPdf, path.join(dir, name));
    });
  });

  // Copy hard variants
  const hardNames = [
    '05 বাংলাদেশ ও বিশ্বপরিচয় - বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ - হার্ড কপি.pdf',
    'bgs_ch05_hard_copy.pdf'
  ];

  hardNames.forEach(name => {
    fs.copyFileSync(hardSrc, name);
    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(hardSrc, path.join(dir, name));
    });
  });

  console.log('Chapter 5 files copied to public/notes and dist/notes!');

  // Update initialData.ts
  let dataContent = fs.readFileSync('src/data/initialData.ts', 'utf8');

  const bgs5Entries = `  {
    noteId: 'note-bgs-ch05-hardcopy',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-05',
    title: '৫ম অধ্যায়: বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ — মূল হার্ড কপি (হাতে লেখা)',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৫ম অধ্যায় (বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ) মূল স্ক্যানকৃত সম্পূর্ণ ১৭ পৃষ্ঠার হাতে লেখা হার্ড কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/bgs_ch05_hard_copy.pdf',
    fileType: 'pdf',
    fileSize: '${hardMb}',
    pageCount: ${hardPages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  },
  {
    noteId: 'note-bgs-ch05-handmaking',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-05',
    title: '৫ম অধ্যায়: বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ — সফট কপি',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৫ম অধ্যায় (বাংলাদেশের নদ-নদী ও প্রাকৃতিক সম্পদ) নদী মানচিত্র, শাখা-উপনদী ও নির্ভুল টাইপড সম্পূর্ণ সফট কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/bgs_ch05_bangladesher_nodnodi_o_sompod.pdf',
    fileType: 'pdf',
    fileSize: '${softMb}',
    pageCount: ${softPages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '2026-11-26T04:10:00.000Z'
  }`;

  const targetPattern = /noteId:\s*['"]note-bgs-ch04-handmaking['"],[\s\S]*?createdAt:\s*['"]2026-11-26T04:10:00.000Z['"]\s*}/;
  dataContent = dataContent.replace(targetPattern, (match) => `${match},\n${bgs5Entries}`);

  fs.writeFileSync('src/data/initialData.ts', dataContent, 'utf8');
  console.log('src/data/initialData.ts updated with Chapter 5 entries!');
}

run().catch(console.error);
