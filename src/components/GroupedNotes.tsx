import React from 'react';
import { Note } from '../types';
import { NoteCard } from './NoteCard';

export type NoteGroupKey = 'hard' | 'soft' | 'hand' | 'other';

const GROUPS: { key: NoteGroupKey; title: string; hint: string }[] = [
  { key: 'hard', title: '✍️ মূল হাতে লেখা নোট (হার্ড কপি)', hint: 'স্ক্যান করা সম্পূর্ণ হাতে লেখা নোট' },
  { key: 'soft', title: '💻 সফট কপি (টাইপ করা)', hint: 'পরিষ্কার কম্পিউটার-টাইপড নোট' },
  { key: 'hand', title: '📒 হ্যান্ডনোট ও সারসংক্ষেপ', hint: 'অধ্যায়ের গুরুত্বপূর্ণ অংশের নোট' },
  { key: 'other', title: '📎 শিক্ষার্থীদের শেয়ার করা অন্যান্য নোট', hint: 'অনুমোদিত শিক্ষার্থী আপলোড' }
];

export function classifyNote(note: Note): NoteGroupKey {
  const t = `${note.title} ${note.description || ''}`.toLowerCase();
  if (t.includes('হার্ড কপি') || t.includes('hard copy') || t.includes('হাতে লেখা')) return 'hard';
  if (t.includes('সফট কপি') || t.includes('soft copy')) return 'soft';
  if (t.includes('হ্যান্ডনোট') || t.includes('হ্যান্ড মেকিং') || t.includes('বেসিক নোট') || t.includes('সারসংক্ষেপ') || t.includes('শর্ট টেকনিক')) return 'hand';
  return 'other';
}

interface Props {
  notes: Note[];
  onView: (n: Note) => void;
  onDownload: (n: Note) => void;
  onReport: (n: Note) => void;
}

/** Notes of ONE chapter, grouped by type and sorted newest first. */
export const GroupedNotes: React.FC<Props> = ({ notes, onView, onDownload, onReport }) => {
  const buckets: Record<NoteGroupKey, Note[]> = { hard: [], soft: [], hand: [], other: [] };
  for (const n of notes) buckets[classifyNote(n)].push(n);
  for (const k of Object.keys(buckets) as NoteGroupKey[]) {
    buckets[k].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  return (
    <div className="space-y-8">
      {GROUPS.filter(g => buckets[g.key].length > 0).map(g => (
        <section key={g.key} className="space-y-3">
          <div className="flex items-baseline justify-between gap-3 border-b border-cardBorder pb-2">
            <h3 className="text-base sm:text-lg font-black text-primaryText">{g.title}</h3>
            <span className="text-xs text-secondaryText shrink-0">{g.hint} • {buckets[g.key].length}টি</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {buckets[g.key].map(note => (
              <NoteCard key={note.noteId} note={note} onView={onView} onDownload={onDownload} onReport={onReport} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
