import React from 'react';
import { BookOpen, Upload } from 'lucide-react';
import { WebsiteStats } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface HeroProps {
  stats?: WebsiteStats | null;
  onOpenUpload: () => void;
  onScrollToSubjects: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onOpenUpload, onScrollToSubjects }) => {
  const { t } = useLanguage();

  return (
    <section className="border-b border-cardBorder bg-paperBg">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
        <h1 className="text-[34px] leading-[1.25] sm:text-6xl sm:leading-[1.15] font-semibold text-primaryText mb-5">
          <span className="block">{t('hero_title_1')}</span>
          <span className="block text-brand-600">{t('hero_title_2')}</span>
        </h1>
        <p className="max-w-2xl mx-auto text-base sm:text-lg text-secondaryText leading-relaxed mb-8">
          {t('hero_subtitle')}
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <button
            onClick={onScrollToSubjects}
            className="inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-6 h-12 rounded-xl font-medium text-base transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2"
          >
            <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.5} />
            <span>{t('hero_view_subjects')}</span>
          </button>
          <button
            onClick={onOpenUpload}
            className="inline-flex items-center justify-center gap-2 bg-white text-primaryText border border-cardBorder hover:border-slate-300 hover:bg-slate-50 px-6 h-12 rounded-xl font-medium text-base transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2"
          >
            <Upload className="w-[18px] h-[18px] text-secondaryText" strokeWidth={1.5} />
            <span>{t('hero_share_note')}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
