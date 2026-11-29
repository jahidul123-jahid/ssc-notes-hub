const fs = require('fs');
const path = require('path');
const { PDFDocument } = require('pdf-lib');

async function run() {
  const softPdf = '06 বাংলাদেশ ও বিশ্বপরিচয় - রাষ্ট্র, নাগরিকতা ও আইন.pdf';
  const hardSrc = 'source_notes/bgs_notes/ch06_rashtro_nagorikota_o_ain.pdf';

  if (!fs.existsSync(softPdf)) {
    console.error('Missing soft pdf:', softPdf);
    return;
  }
  if (!fs.existsSync(hardSrc)) {
    console.error('Missing hard pdf:', hardSrc);
    return;
  }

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
    '06 বাংলাদেশ ও বিশ্বপরিচয় - রাষ্ট্র, নাগরিকতা ও আইন.pdf',
    '06 বাংলাদেশ ও বিশ্ব পরিচয় - রাষ্ট্র, নাগরিকতা ও আইন.pdf',
    '06 বাংলাদেশ ও বিশ্বপরিচয় - রাষ্ট্র, নাগরিকতা ও আইন.pdf',
    'bgs_ch06_rashtro_nagorikota_o_ain.pdf'
  ];

  softNames.forEach(name => {
    fs.copyFileSync(softPdf, name);
    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(softPdf, path.join(dir, name));
    });
  });

  // Copy hard variants
  const hardNames = [
    '06 বাংলাদেশ ও বিশ্বপরিচয় - রাষ্ট্র, নাগরিকতা ও আইন - হার্ড কপি.pdf',
    'bgs_ch06_hard_copy.pdf'
  ];

  hardNames.forEach(name => {
    fs.copyFileSync(hardSrc, name);
    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(hardSrc, path.join(dir, name));
    });
  });

  console.log('Chapter 6 files copied to public/notes and dist/notes!');

  // Update initialData.ts
  let dataContent = fs.readFileSync('src/data/initialData.ts', 'utf8');

  const bgs6Entries = `  {
    noteId: 'note-bgs-ch06-hardcopy',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-06',
    title: '৬ষ্ঠ অধ্যায়: রাষ্ট্র, নাগরিকতা ও আইন — মূল হার্ড কপি (হাতে লেখা)',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৬ষ্ঠ অধ্যায় (রাষ্ট্র, নাগরিকতা ও আইন) মূল স্ক্যানকৃত সম্পূর্ণ ১২ পৃষ্ঠার হাতে লেখা হার্ড কপি নোট।',
    studentName: 'Jahidul Islam (মালিক)',
    school: 'SSC প্রস্তুতি স্পেশাল নোট',
    year: '2026',
    pages: ${hardPages},
    fileSize: '${hardMb}',
    fileUrl: '/notes/06%20%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6%20%E0%A6%93%20%E0%A6%AC%E0%A6%BF%E0%A6%B6%E0%A7%8D%E0%A6%AC%E0%A6%AA%E0%A6%B0%E0%A6%BF%E0%A6%9A%E0%A7%9F%20-%20%E0%A6%B0%E0%A6%BE%E0%A6%B7%E0%A7%8D%E0%A6%9F%E0%A7%8D%E0%A6%B0%2C%20%E0%A6%A8%E0%A6%BE%E0%A6%97%E0%A6%B0%E0%A6%BF%E0%A6%95%E0%A6%A4%E0%A6%BE%20%E0%A6%93%20%E0%A6%86%E0%A6%8Tiny%20-%20%E0%A6%B9%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%A1%20%E0%A6%95%E0%A6%AA%E0%A6%BF.pdf',
    downloadUrl: '/notes/06%20%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6%20%E0%A6%93%20%E0%A6%AC%E0%A6%BF%E0%A6%B6%E0%A7%8D%E0%A6%AC%E0%A6%AA%E0%A6%B0%E0%A6%BF%E0%A6%9A%E0%A7%9F%20-%20%E0%A6%B0%E0%A6%BE%E0%A6%B7%E0%A7%8D%E0%A6%9F%E0%A7%8D%E0%A6%B0%2C%20%E0%A6%A8%E0%A6%BE%E0%A6%97%E0%A6%B0%E0%A6%BF%E0%A6%95%E0%A6%A4%E0%A6%BE%20%E0%A6%93%20%E0%A6%86%E0%A6%8Tiny%20-%20%E0%A6%B9%E0%A6%BE%E0%A6%B0%E0%A7%8D%E0%A6%A1%20%E0%A6%95%E0%A6%AA%E0%A6%BF.pdf',
    rating: 4.9,
    downloadCount: 140,
    tags: ['BGS', 'রাষ্ট্র', 'নাগরিকতা', 'আইন', 'অধ্যায় ৬', 'হাতে লেখা নোট', 'হার্ড কপি', 'SSC 2026']
  },
  {
    noteId: 'note-bgs-ch06-softcopy',
    subjectId: 'bgs',
    chapterId: 'bgs-chap-06',
    title: '৬ষ্ঠ অধ্যায়: রাষ্ট্র, নাগরিকতা ও আইন — সফট কপি (টাইপকৃত ও মার্জিনসহ)',
    description: 'বাংলাদেশ ও বিশ্বপরিচয় ৬ষ্ঠ অধ্যায় সম্পূর্ণ নির্ভুলভাবে টাইপকৃত, প্রমিত বানান ও মার্জিনসহ তৈরি এ৪ সাইজ সফট কপি হ্যান্ডনোট।',
    studentName: 'Jahidul Islam (মালিক)',
    school: 'SSC প্রস্তুতি স্পেশাল নোট',
    year: '2026',
    pages: ${softPages},
    fileSize: '${softMb}',
    fileUrl: '/notes/06%20%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6%20%E0%A6%93%20%E0%A6%AC%E0%A6%BF%E0%A6%B6%E0%A7%8D%E0%A6%AC%E0%A6%AA%E0%A6%B0%E0%A6%BF%E0%A6%9A%E0%A7%9F%20-%20%E0%A6%B0%E0%A6%BE%E0%A6%B7%E0%A7%8D%E0%A6%9F%E0%A7%8D%E0%A6%B0%2C%20%E0%A6%A8%E0%A6%BE%E0%A6%97%E0%A6%B0%E0%A6%BF%E0%A6%95%E0%A6%A4%E0%A6%BE%20%E0%A6%93%20%E0%A6%86%E0%A6%8Tiny.pdf',
    downloadUrl: '/notes/06%20%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE%E0%A6%A6%E0%A7%87%E0%A6%B6%20%E0%A6%93%20%E0%A6%AC%E0%A6%BF%E0%A6%B6%E0%A7%8D%E0%A6%AC%E0%A6%AA%E0%A6%B0%E0%A6%BF%E0%A6%9A%E0%A7%9F%20-%20%E0%A6%B0%E0%A6%BE%E0%A6%B7%E0%A7%8D%E0%A6%9F%E0%A7%8D%E0%A6%B0%2C%20%E0%A6%A8%E0%A6%BE%E0%A6%97%E0%A6%B0%E0%A6%BF%E0%A6%95%E0%A6%A4%E0%A6%BE%20%E0%A6%93%20%E0%A6%86%E0%A6%8Tiny.pdf',
    rating: 5.0,
    downloadCount: 220,
    tags: ['BGS', 'রাষ্ট্র', 'নাগরিকতা', 'আইন', 'অধ্যায় ৬', 'টাইপকৃত হ্যান্ডনোট', 'সফট কপি', 'SSC 2026']
  },`;

  if (!dataContent.includes('note-bgs-ch06-softcopy')) {
    const targetIdx = dataContent.indexOf('note-bgs-ch05-softcopy');
    if (targetIdx !== -1) {
      const nextEnd = dataContent.indexOf('},', targetIdx);
      if (nextEnd !== -1) {
        dataContent = dataContent.slice(0, nextEnd + 2) + '\n' + bgs6Entries + dataContent.slice(nextEnd + 2);
        fs.writeFileSync('src/data/initialData.ts', dataContent, 'utf8');
        console.log('Added Chapter 6 notes to INITIAL_NOTES!');
      }
    }
  } else {
    console.log('Chapter 6 notes already in INITIAL_NOTES.');
  }
}

run().catch(console.error);
