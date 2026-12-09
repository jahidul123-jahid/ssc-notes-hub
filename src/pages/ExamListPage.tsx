import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, HelpCircle, PlayCircle, BarChart3, Trophy, Layers, CheckCircle2 } from 'lucide-react';
import { examService, ExamMeta, toBn } from '../services/examService';
import { INITIAL_SUBJECTS } from '../data/initialData';
import { ExamAttempt } from '../types';

const SELECTED_SUBJECT_KEY = 'ssc_exam_selected_subject';

export const ExamListPage: React.FC = () => {
  const [catalog, setCatalog] = useState<ExamMeta[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [subjectId, setSubjectId] = useState<string>(() => {
    try {
      return localStorage.getItem(SELECTED_SUBJECT_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    examService.getCatalog().then(c => {
      setCatalog(c);
      setLoading(false);
    });
    setAttempts(examService.getStudentAttempts());
  }, []);

  const subjects = useMemo(() => {
    const ids = new Set(catalog.map(m => m.subjectId));
    return INITIAL_SUBJECTS.filter(s => ids.has(s.subjectId)).map(s => ({
      ...s,
      chapterExams: catalog.filter(m => m.subjectId === s.subjectId && m.kind === 'chapter').length,
      questions: catalog.filter(m => m.subjectId === s.subjectId && m.kind === 'chapter').reduce((n, m) => n + m.questionCount, 0)
    }));
  }, [catalog]);

  const activeSubject = subjects.find(s => s.subjectId === subjectId) || subjects[0];

  const pick = (id: string) => {
    setSubjectId(id);
    try {
      localStorage.setItem(SELECTED_SUBJECT_KEY, id);
    } catch {
      // ignore
    }
  };

  const best = (examId: string) => {
    const list = attempts.filter(a => a.examId === examId);
    if (!list.length) return null;
    return list.reduce((b, a) => (a.score > b.score ? a : b));
  };

  const exams = activeSubject ? catalog.filter(m => m.subjectId === activeSubject.subjectId) : [];
  const model = exams.find(m => m.kind === 'model');
  const chapterExams = exams.filter(m => m.kind === 'chapter').sort((a, b) => (a.chapterNumber || 0) - (b.chapterNumber || 0));

  const totalAttempts = attempts.length;
  const avg = totalAttempts ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / totalAttempts) : 0;

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 text-primaryText border border-cardBorder">
          <h1 className="text-2xl sm:text-3xl font-semibold">Chapter-wise MCQ Exams</h1>
          <p className="text-sm text-secondaryText mt-1">Pick a subject → pick a chapter → take the exam. Each wrong answer costs 0.25 marks.</p>
          <div className="grid grid-cols-3 gap-3 mt-5 max-w-md">
            <HeaderStat icon={<Layers className="w-4 h-4" />} label="Total exams" value={toBn(catalog.length)} />
            <HeaderStat icon={<CheckCircle2 className="w-4 h-4" />} label="You took" value={toBn(totalAttempts)} />
            <HeaderStat icon={<BarChart3 className="w-4 h-4" />} label="Average" value={`${toBn(avg)}%`} />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          </div>
        ) : subjects.length === 0 ? (
          <p className="text-center text-secondaryText py-12">No exams have been added yet.</p>
        ) : (
          <>
            {/* Subject chips */}
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {subjects.map(s => {
                const active = activeSubject?.subjectId === s.subjectId;
                return (
                  <button
                    key={s.subjectId}
                    type="button"
                    onClick={() => pick(s.subjectId)}
                    className={`shrink-0 px-4 py-2.5 rounded-2xl text-sm font-semibold border transition-colors cursor-pointer ${
                      active ? 'bg-primaryText text-white border-primaryText shadow-soft' : 'bg-white text-primaryText border-cardBorder hover:border-brand-300'
                    }`}
                  >
                    {s.englishName || s.name}
                    <span className={`ml-2 text-[11px] font-semibold ${active ? 'text-white/70' : 'text-secondaryText'}`}>{toBn(s.chapterExams)} chapters</span>
                  </button>
                );
              })}
            </div>

            {/* Model test */}
            {model && (
              <div className="bg-white rounded-2xl border-2 border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                <div>
                  <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 mb-1">Model Test</span>
                  <h2 className="text-lg font-semibold text-primaryText">{activeSubject?.englishName || activeSubject?.name} — Full Book</h2>
                  <p className="text-xs text-secondaryText mt-0.5">
                    {toBn(model.questionCount)} random questions from all chapters • {toBn(model.durationMinutes)} min • chapter-wise weakness report at the end
                  </p>
                  {best(model.examId) && (
                    <p className="text-xs font-semibold text-emerald-700 mt-1">Best: {toBn(best(model.examId)!.score)}/{toBn(best(model.examId)!.totalMarks)}</p>
                  )}
                </div>
                <Link to={`/exams/${model.examId}`} className="shrink-0 inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-900 font-semibold px-5 py-3 rounded-2xl">
                  <PlayCircle className="w-5 h-5" /> Start
                </Link>
              </div>
            )}

            {/* Chapter list */}
            <div className="bg-white rounded-2xl border border-cardBorder divide-y divide-cardBorder overflow-hidden shadow-sm">
              {chapterExams.map(m => {
                const b = best(m.examId);
                return (
                  <div key={m.examId} className="p-4 sm:p-5 flex items-center gap-4">
                    <span className="shrink-0 w-10 h-10 rounded-2xl bg-brand-50 text-brand-700 font-semibold flex items-center justify-center">
                      {toBn(m.chapterNumber || 0)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-primaryText text-sm sm:text-base leading-snug">{m.chapterName}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-secondaryText mt-1">
                        <span className="inline-flex items-center gap-1"><HelpCircle className="w-3 h-3" />{toBn(m.questionCount)} questions</span>
                        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{toBn(m.durationMinutes)} min</span>
                        {b && (
                          <Link to={`/exams/${m.examId}/result?attemptId=${encodeURIComponent(b.attemptId)}`} className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                            <Trophy className="w-3 h-3" /> Best {toBn(b.score)}/{toBn(b.totalMarks)}
                          </Link>
                        )}
                      </div>
                    </div>
                    <Link
                      to={`/exams/${m.examId}`}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold ${b ? 'bg-slate-100 text-primaryText' : 'bg-brand-600 text-white'}`}
                    >
                      <PlayCircle className="w-4 h-4" /> {b ? 'Retake' : 'Start'}
                    </Link>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const HeaderStat: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="bg-paperBg rounded-xl px-3 py-2.5 border border-cardBorder">
    <div className="flex items-center gap-1 text-[11px] text-secondaryText">{icon}{label}</div>
    <p className="text-lg font-semibold tabular-nums">{value}</p>
  </div>
);

export default ExamListPage;
