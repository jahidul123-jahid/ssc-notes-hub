import React from 'react';
import { Note } from '../types';
import { NoteCard } from './NoteCard';

export type NoteGroupKey = 'hard' | 'soft' | 'hand' | 'other';

// Order matters: the clear AI-made notes come first, then the handwritten copy.
const GROUPS: { key: NoteGroupKey; title: string; hint: string }[] = [
  { key: 'soft', title: '📘 Complete clear notes (AI-made)', hint: 'Easy-to-read typed notes for the whole chapter' },
  { key: 'hard', title: '✍️ Original handwritten notes', hint: 'Full scanned handwritten copy' },
  { key: 'hand', title: '📒 Handnotes & summaries', hint: 'Key parts of the chapter' },
  { key: 'other', title: '📎 Other notes shared by students', hint: 'Approved student uploads' }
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
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-3 border-b border-cardBorder pb-2">
            <h3 className="text-base sm:text-lg font-black text-primaryText">{g.title}</h3>
            <span className="text-xs text-secondaryText sm:shrink-0">{g.hint} • {buckets[g.key].length}</span>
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
