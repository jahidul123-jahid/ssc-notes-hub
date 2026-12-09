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
  const { t, isBn } = useLanguage();

  return (
    <section className="relative overflow-hidden border-b border-cardBorder bg-paperBg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center pt-10 sm:pt-16 lg:pt-0">
        {/* Copy */}
        <div className="lg:py-24">
          <p className="inline-flex items-center gap-3 text-sm text-secondaryText mb-5">
            <span className="w-0.5 h-5 bg-margin" aria-hidden="true" />
            {isBn ? 'নবম-দশম শ্রেণি · NCTB পাঠ্যবই' : 'Class 9–10 · NCTB textbooks'}
          </p>
          <h1 className="text-[32px] leading-[1.25] sm:text-[44px] sm:leading-[1.2] font-semibold text-primaryText mb-5">
            <span className="block">{t('hero_title_1')}</span>
            <span className="block text-brand-600">{t('hero_title_2')}</span>
          </h1>
          <p className="max-w-xl text-base sm:text-lg text-secondaryText leading-relaxed mb-8">
            {t('hero_subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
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

        {/* The moment: a real page from one of the site's notebook notes */}
        <figure className="relative self-end h-[300px] sm:h-[420px] lg:h-[520px] lg:mt-12 m-0">
          <div className="absolute inset-x-2 sm:inset-x-8 top-0 bottom-0 rotate-[-1.5deg] origin-bottom rounded-t-md bg-white border border-cardBorder border-b-0 shadow-[0_1px_2px_rgba(30,29,26,0.06),0_12px_32px_-12px_rgba(30,29,26,0.18)] overflow-hidden">
            <img
              src="/hero-note-page.webp"
              alt={isBn ? 'বাংলা ২য় পত্রের কারক অধ্যায়ের হাতে লেখা নোটের পাতা' : 'A handwritten note page on কারক from Bangla 2nd Paper'}
              className="w-full h-auto -mt-[7%] select-none"
              width={1191}
              height={1685}
              loading="eager"
              draggable={false}
            />
          </div>
          <figcaption className="absolute left-4 sm:left-12 bottom-4 z-10 inline-flex items-center rounded-lg bg-white border border-cardBorder px-3 py-1.5 text-xs text-secondaryText">
            {isBn ? 'বাংলা ২য় পত্র · পরিচ্ছেদ ৩৫ · কারক' : 'Bangla 2nd Paper · Ch 35 · কারক'}
          </figcaption>
        </figure>
      </div>
    </section>
  );
};
