import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Subject } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface SubjectCardProps {
  subject: Subject;
  chapterCount?: number;
  noteCount?: number;
}

// A subject reads like the label on an exercise book: margin line, name, the other-language name
export const SubjectCard: React.FC<SubjectCardProps> = ({ subject }) => {
  const { isBn } = useLanguage();
  const displayName = isBn ? subject.name : (subject.englishName || subject.name);
  const secondaryName = isBn ? subject.englishName : subject.name;

  return (
    <Link
      to={`/subject/${subject.subjectId}`}
      className="group relative flex items-center gap-3 min-h-[96px] sm:min-h-[112px] bg-white rounded-xl border border-cardBorder pl-6 sm:pl-8 pr-3 sm:pr-5 py-4 transition-colors hover:border-slate-300 hover:bg-slate-50/60 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 select-none"
    >
      <span className="absolute left-3 sm:left-4 top-3 bottom-3 w-0.5 bg-margin/70 rounded-full" aria-hidden="true" />
      <span className="flex-1 min-w-0">
        <span className="block text-base sm:text-xl font-semibold text-primaryText leading-snug line-clamp-2 group-hover:text-brand-700 transition-colors">
          {displayName}
        </span>
        {secondaryName && secondaryName !== displayName && (
          <span className="mt-1 block text-xs sm:text-sm text-secondaryText line-clamp-1">{secondaryName}</span>
        )}
      </span>
      <ArrowRight className="hidden sm:block w-[18px] h-[18px] shrink-0 text-slate-400 group-hover:text-brand-600 transition-colors" strokeWidth={1.5} />
    </Link>
  );
};
