const { PDFDocument } = require('pdf-lib');
const fs = require('fs');
const path = require('path');

async function getPdfInfo(filePath) {
  const bytes = fs.readFileSync(filePath);
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const mb = (bytes.length / (1024 * 1024)).toFixed(1);
  return {
    pageCount: pdf.getPageCount(),
    fileSize: `${mb} MB`,
    bytes: bytes.length
  };
}

async function run() {
  const hardCopies = [
    {
      src: 'source_notes/chm_ch01_hard_copy.pdf',
      engName: 'chm_ch01_hard_copy.pdf',
      bngName: '01 রসায়ন - রসায়নের ধারণা - হার্ড কপি.pdf',
      chapId: 'chm-01',
      subjectId: 'chemistry',
      chapNum: '১ম',
      chapName: 'রসায়নের ধারণা'
    },
    {
      src: 'source_notes/chm_ch02_hard_copy.pdf',
      engName: 'chm_ch02_hard_copy.pdf',
      bngName: '02 রসায়ন - পদার্থের অবস্থা - হার্ড কপি.pdf',
      chapId: 'chm-02',
      subjectId: 'chemistry',
      chapNum: '২য়',
      chapName: 'পদার্থের অবস্থা'
    },
    {
      src: 'source_notes/ch3.pdf',
      engName: 'chm_ch03_hard_copy.pdf',
      bngName: '03 রসায়ন - পদার্থের গঠন - হার্ড কপি.pdf',
      chapId: 'chm-03',
      subjectId: 'chemistry',
      chapNum: '৩য়',
      chapName: 'পদার্থের গঠন'
    },
    {
      src: 'source_notes/ch4.pdf',
      engName: 'chm_ch04_hard_copy.pdf',
      bngName: '04 রসায়ন - পর্যায় সারণি - হার্ড কপি.pdf',
      chapId: 'chm-04',
      subjectId: 'chemistry',
      chapNum: '৪র্থ',
      chapName: 'পর্যায় সারণি'
    },
    {
      src: 'source_notes/ch5.pdf',
      engName: 'chm_ch05_hard_copy.pdf',
      bngName: '05 রসায়ন - রাসায়নিক বন্ধন - হার্ড কপি.pdf',
      chapId: 'chm-05',
      subjectId: 'chemistry',
      chapNum: '৫ম',
      chapName: 'রাসায়নিক বন্ধন'
    },
    {
      src: 'source_notes/ch6.pdf',
      engName: 'chm_ch06_hard_copy.pdf',
      bngName: '06 রসায়ন - মোলের ধারণা ও রাসায়নিক গণনা - হার্ড কপি.pdf',
      chapId: 'chm-06',
      subjectId: 'chemistry',
      chapNum: '৬ষ্ঠ',
      chapName: 'মোলের ধারণা ও রাসায়নিক গণনা'
    },
    {
      src: 'source_notes/ch7.pdf',
      engName: 'chm_ch07_hard_copy.pdf',
      bngName: '07 রসায়ন - রাসায়নিক বিক্রিয়া - হার্ড কপি.pdf',
      chapId: 'chm-07',
      subjectId: 'chemistry',
      chapNum: '৭ম',
      chapName: 'রাসায়নিক বিক্রিয়া'
    },
    {
      src: 'source_notes/ch8.pdf',
      engName: 'chm_ch08_hard_copy.pdf',
      bngName: '08 রসায়ন - রসায়ন ও শক্তি - হার্ড কপি.pdf',
      chapId: 'chm-08',
      subjectId: 'chemistry',
      chapNum: '৮ম',
      chapName: 'রসায়ন ও শক্তি'
    },
    {
      src: 'source_notes/ch9.pdf',
      engName: 'chm_ch09_hard_copy.pdf',
      bngName: '09 রসায়ন - এসিড-ক্ষার সমতা - হার্ড কপি.pdf',
      chapId: 'chm-09',
      subjectId: 'chemistry',
      chapNum: '৯ম',
      chapName: 'এসিড-ক্ষার সমতা'
    },
    {
      src: 'source_notes/ch10.pdf',
      engName: 'chm_ch10_hard_copy.pdf',
      bngName: '10 রসায়ন - খনিজ সম্পদ (ধাতু ও অধাতু) - হার্ড কপি.pdf',
      chapId: 'chm-10',
      subjectId: 'chemistry',
      chapNum: '১০ম',
      chapName: 'খনিজ সম্পদ: ধাতু-অধাতু'
    },
    {
      src: 'source_notes/bgs_notes/ch03_souro_jogot_o_bhumondol.pdf',
      engName: 'bgs_ch03_hard_copy.pdf',
      bngName: '03 বাংলাদেশ ও বিশ্বপরিচয় - সৌরজগৎ ও ভূমণ্ডল - হার্ড কপি.pdf',
      chapId: 'bgs-chap-03',
      subjectId: 'bgs',
      chapNum: '৩য়',
      chapName: 'সৌরজগৎ ও ভূমণ্ডল'
    }
  ];

  console.log('Copying hard copies...');
  for (const hc of hardCopies) {
    if (!fs.existsSync(hc.src)) {
      console.warn(`Source missing: ${hc.src}`);
      continue;
    }
    const info = await getPdfInfo(hc.src);
    hc.info = info;

    ['public/notes', 'dist/notes'].forEach(dir => {
      fs.copyFileSync(hc.src, path.join(dir, hc.engName));
      fs.copyFileSync(hc.src, path.join(dir, hc.bngName));
    });
    console.log(`Copied ${hc.engName} (${info.pageCount} p, ${info.fileSize})`);
  }

  // Also inspect soft copies
  const softCopies = [
    { src: '01 রসায়ন - রসায়নের ধারণা.pdf', chapId: 'chm-01', engName: 'chm_ch01_rosayoner_dharona_soft_copy.pdf', chapNum: '১ম', chapName: 'রসায়নের ধারণা', subjectId: 'chemistry' },
    { src: '02 রসায়ন - পদার্থের অবস্থা.pdf', chapId: 'chm-02', engName: 'chm_ch02_podarther_obostha_soft_copy.pdf', chapNum: '২য়', chapName: 'পদার্থের অবস্থা', subjectId: 'chemistry' },
    { src: '03 রসায়ন - পদার্থের গঠন.pdf', chapId: 'chm-03', engName: 'chm_ch03_podarther_gothon_soft_copy.pdf', chapNum: '৩য়', chapName: 'পদার্থের গঠন', subjectId: 'chemistry' },
    { src: '04 রসায়ন - পর্যায় সারণি.pdf', chapId: 'chm-04', engName: 'chm_ch04_porjay_saroni_soft_copy.pdf', chapNum: '৪র্থ', chapName: 'পর্যায় সারণি', subjectId: 'chemistry' },
    { src: '05 রসায়ন - রাসায়নিক বন্ধন.pdf', chapId: 'chm-05', engName: 'chm_ch05_rasayonik_bondhon_soft_copy.pdf', chapNum: '৫ম', chapName: 'রাসায়নিক বন্ধন', subjectId: 'chemistry' },
    { src: '06 রসায়ন - মোলের ধারণা ও রাসায়নিক গণনা.pdf', chapId: 'chm-06', engName: 'chm_ch06_moler_dharona_o_gonona_soft_copy.pdf', chapNum: '৬ষ্ঠ', chapName: 'মোলের ধারণা ও রাসায়নিক গণনা', subjectId: 'chemistry' },
    { src: '07 রসায়ন - রাসায়নিক বিক্রিয়া.pdf', chapId: 'chm-07', engName: 'chm_ch07_rasayonik_bikriya_soft_copy.pdf', chapNum: '৭ম', chapName: 'রাসায়নিক বিক্রিয়া', subjectId: 'chemistry' },
    { src: '08 রসায়ন - রসায়ন ও শক্তি.pdf', chapId: 'chm-08', engName: 'chm_ch08_rosayon_o_shokti_soft_copy.pdf', chapNum: '৮ম', chapName: 'রসায়ন ও শক্তি', subjectId: 'chemistry' },
    { src: '09 রসায়ন - এসিড-ক্ষার সমতা.pdf', chapId: 'chm-09', engName: 'chm_ch09_acid_khar_somota_soft_copy.pdf', chapNum: '৯ম', chapName: 'এসিড-ক্ষার সমতা', subjectId: 'chemistry' },
    { src: '10 রসায়ন - খনিজ সম্পদ (ধাতু ও অধাতু).pdf', chapId: 'chm-10', engName: 'chm_ch10_khonij_sompod_dhatu_odhatu_soft_copy.pdf', chapNum: '১০ম', chapName: 'খনিজ সম্পদ: ধাতু-অধাতু', subjectId: 'chemistry' },
    { src: '03 বাংলাদেশ ও বিশ্বপরিচয় - সৌরজগৎ ও ভূমণ্ডল.pdf', chapId: 'bgs-chap-03', engName: 'bgs_ch03_souro_jogot_o_bhumondol.pdf', chapNum: '৩য়', chapName: 'সৌরজগৎ ও ভূমণ্ডল', subjectId: 'bgs' }
  ];

  for (const sc of softCopies) {
    if (fs.existsSync(sc.src)) {
      const info = await getPdfInfo(sc.src);
      sc.info = info;
      ['public/notes', 'dist/notes'].forEach(dir => {
        fs.copyFileSync(sc.src, path.join(dir, sc.engName));
      });
      console.log(`Soft Copy ${sc.engName} (${info.pageCount} p, ${info.fileSize})`);
    }
  }

  fs.writeFileSync('scripts/notes_metadata.json', JSON.stringify({ hardCopies, softCopies }, null, 2));
  console.log('Saved metadata to scripts/notes_metadata.json');
}

run().catch(console.error);
