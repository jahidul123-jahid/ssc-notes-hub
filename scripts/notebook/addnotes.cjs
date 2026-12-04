// usage: node addnotes.js <prefix> <subjectId> <chapPrefix> <from> <to> <afterNoteId> <subjectLabel>
const fs=require("fs");const [prefix,subj,cp,from,to,after,label]=process.argv.slice(2);
const p="src/data/initialData.ts";let s=fs.readFileSync(p,"utf8");const crlf=s.includes("\r\n");s=s.replace(/\r\n/g,"\n");
let out="";
for(let n=+from;n<=+to;n++){const k=String(n).padStart(2,"0");
 const i=s.indexOf(`"chapterId": "${cp}${k}"`);const j=s.indexOf('"chapterName": "',i)+16;const name=s.slice(j,s.indexOf('"',j)).replace(/^[^:]+:\s*/,"");
 const f=`public/notes/${prefix}_ch${k}_notes.pdf`;const b=fs.readFileSync(f);const pages=(b.toString("latin1").match(/\/Type\s*\/Page[^s]/g)||[]).length;
 out+=`  {
    noteId: 'note-${prefix}-ch${k}-ai',
    subjectId: '${subj}',
    chapterId: '${cp}${k}',
    title: '${name} — সফট কপি',
    description: '${label}: ${name} — সংজ্ঞা, নিয়ম, উদাহরণ ও পরীক্ষার টিপস (${pages} পৃষ্ঠা)।',
    studentName: 'Jahidul Islam (মালিক)',
    rollNumber: 'মালিক',
    section: 'বিজ্ঞান',
    schoolName: 'SSC Note Box',
    fileURL: '/notes/${prefix}_ch${k}_notes.pdf',
    fileType: 'pdf',
    fileSize: '${(b.length/1048576).toFixed(1)} MB',
    pageCount: ${pages},
    downloadCount: 0,
    status: 'approved',
    createdAt: '${new Date().toISOString()}'
  },
`;}
const idx=s.indexOf(`noteId: '${after}'`);if(idx<0)throw new Error("anchor not found");const anchor="\n  },\n";const at=s.indexOf(anchor,idx)+anchor.length;
s=s.slice(0,at)+out+s.slice(at);if(crlf)s=s.replace(/\n/g,"\r\n");fs.writeFileSync(p,s);console.log(out.match(/title: .*/g).join("\n"));
