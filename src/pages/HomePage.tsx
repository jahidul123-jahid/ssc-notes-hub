import React, { useState, useEffect, useRef } from 'react';
import { Hero } from '../components/Hero';
import { SubjectCard } from '../components/SubjectCard';
import { NoteCard } from '../components/NoteCard';
import { ExamCountdownBanner } from '../components/ExamCountdownBanner';
import { StudyPlannerWidget } from '../components/StudyPlannerWidget';
import { Subject, Note } from '../types';
import { dataService } from '../services/dataService';
import { dataEvents } from '../services/dataEvents';
import { BookOpen, Upload, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

interface HomePageProps {
  onOpenUpload: (subjectId?: string, chapterId?: string) => void;
  onViewNote: (note: Note) => void;
  onDownloadNote: (note: Note) => void;
  onReportNote: (note: Note) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onOpenUpload,
  onViewNote,
  onDownloadNote,
  onReportNote
}) => {
  const { t, isBn } = useLanguage();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  const subjectsSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    const loadData = async (showLoading = true) => {
      if (showLoading) setLoading(true);
      try {
        const [subList, noteList] = await Promise.all([
          dataService.getSubjects(),
          dataService.getNotes('approved')
        ]);
        if (!isMounted) return;
        setSubjects(subList);
        setNotes(noteList);
      } catch (err) {
        console.error("Home page data fetch error:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadData();

    // Auto-update content seamlessly without requiring manual browser reload
    const unsubscribe = dataEvents.subscribe((event) => {
      if (event.type === 'notes' || event.type === 'subjects') {
        loadData(false);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleScrollToSubjects = () => {
    subjectsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-12 sm:space-y-20 pb-16 bg-paperBg">
      {/* Hero Section */}
      <Hero
        onOpenUpload={() => onOpenUpload()}
        onScrollToSubjects={handleScrollToSubjects}
      />

      {/* SSC Exam Live Countdown Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ExamCountdownBanner />
      </section>

      {/* Main Subjects Section */}
      <section ref={subjectsSectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="flex items-center gap-3 text-2xl sm:text-3xl font-semibold text-primaryText">
              <span className="w-0.5 h-7 bg-margin" aria-hidden="true" />
              {t('class_10_subjects')}
            </h2>
          </div>

          <Link
            to="/subjects"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors py-2 px-1 min-h-[40px] touch-manipulation select-none"
          >
            <span>{t('all_subjects_link')}</span>
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </Link>
        </div>

        {/* Responsive Grid of Subject Cards - 2 per row on mobile */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-24 sm:h-28 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {subjects.map((sub) => (
              <SubjectCard
                key={sub.subjectId}
                subject={sub}
              />
            ))}
          </div>
        )}
      </section>

      {/* Daily Study Planner & Smart AI Hub */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <StudyPlannerWidget />
          </div>
          <div className="bg-white rounded-2xl border border-cardBorder p-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-sm text-secondaryText mb-1">{isBn ? 'দিনরাত যেকোনো সময়' : 'Any time of day'}</p>
              <h3 className="text-xl font-semibold text-primaryText">{isBn ? 'AI স্টাডি টিউটর' : 'AI study tutor'}</h3>
              <p className="mt-2 text-sm text-secondaryText leading-relaxed">
                {isBn
                  ? 'গণিত, বিজ্ঞান বা ইংরেজির কঠিন টপিক বা অঙ্ক নিয়ে প্রশ্ন করো, ধাপে ধাপে ব্যাখ্যা পাবে।'
                  : 'Ask about a hard topic or problem in Math, Science or English and get a step-by-step explanation.'}
              </p>
            </div>
            <Link
              to="/ai-tutor"
              className="inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors"
            >
              {isBn ? 'টিউটরকে প্রশ্ন করো' : 'Ask the tutor'}
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </section>

      {/* Recent Notes Showcase */}
      <section className="bg-white py-14 border-y border-cardBorder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-8">
            <h2 className="flex items-center gap-3 text-2xl sm:text-3xl font-semibold text-primaryText">
              <span className="w-0.5 h-7 bg-margin" aria-hidden="true" />
              {t('recent_notes')}
            </h2>

            <Link
              to="/search"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors"
            >
              <span>{t('view_all_notes')}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>
          </div>

          {notes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-cardBorder p-10 text-center shadow-soft space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mx-auto">
                <BookOpen className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-semibold text-primaryText">
                {t('no_notes_yet')}
              </h3>
              <div className="pt-2">
                <button
                  onClick={() => onOpenUpload()}
                  className="inline-flex items-center gap-2 bg-brand-500 text-white font-semibold px-6 py-2.5 rounded-xl shadow-soft hover:shadow-soft-hover"
                >
                  <Upload className="w-4 h-4" />
                  <span>{t('hero_share_note')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {notes.slice(0, 4).map((note) => (
                <NoteCard
                  key={note.noteId}
                  note={note}
                  onView={onViewNote}
                  onDownload={onDownloadNote}
                  onReport={onReportNote}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
