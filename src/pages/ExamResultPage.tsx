import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, MinusCircle, Clock, RotateCcw, ArrowLeft, Trophy, BookOpen, Lightbulb } from 'lucide-react';
import { examService, ExamResult, toBn } from '../services/examService';
import { INITIAL_CHAPTERS } from '../data/initialData';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
type Filter = 'all' | 'correct' | 'wrong' | 'skipped';

export const ExamResultPage: React.FC = () => {
  const { examId = '' } = useParams<{ examId: string }>();
  const [searchParams] = useSearchParams();
  const attemptId = searchParams.get('attemptId');
  const [result, setResult] = useState<ExamResult | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    window.scrollTo(0, 0);
    setResult(attemptId ? examService.getResult(attemptId) : examService.getLatestResultForExam(examId));
  }, [attemptId, examId]);

  const chapterStats = useMemo(() => {
    if (!result || result.meta.kind !== 'model') return [];
    const map = new Map<string, { total: number; correct: number }>();
    for (const r of result.review) {
      const s = map.get(r.chapterId) || { total: 0, correct: 0 };
      s.total++;
      if (r.isCorrect) s.correct++;
      map.set(r.chapterId, s);
    }
    return [...map.entries()]
      .map(([chapterId, s]) => {
        const chap = INITIAL_CHAPTERS.find(c => c.chapterId === chapterId);
        return { chapterId, name: chap?.chapterName || chapterId, num: chap?.chapterNumber || 0, ...s, pct: Math.round((s.correct / s.total) * 100) };
      })
      .sort((a, b) => a.pct - b.pct || a.num - b.num);
  }, [result]);

  if (!result) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-cardBorder p-8 text-center space-y-4 shadow-soft">
          <h1 className="text-xl font-semibold text-primaryText">Result not found</h1>
          <p className="text-sm text-secondaryText">No result for this exam is saved on this device.</p>
          <Link to="/exams" className="inline-flex items-center gap-2 bg-brand-600 text-white font-semibold px-5 py-2.5 rounded-xl">
            <ArrowLeft className="w-4 h-4" /> All exams
          </Link>
        </div>
      </div>
    );
  }

  const { attempt, meta, review } = result;
  const negative = attempt.incorrectCount * meta.negativeMark;
  const pct = Math.round(attempt.percentage);
  const grade = pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'A-' : pct >= 50 ? 'B' : pct >= 40 ? 'C' : pct >= 33 ? 'D' : 'F';
  const mins = Math.floor(attempt.timeTakenSeconds / 60);
  const secs = attempt.timeTakenSeconds % 60;

  const shown = review.filter(r =>
    filter === 'all' ? true : filter === 'correct' ? r.isCorrect : filter === 'wrong' ? r.selectedOption !== null && !r.isCorrect : r.selectedOption === null
  );

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: review.length },
    { key: 'correct', label: 'Correct', count: attempt.correctCount },
    { key: 'wrong', label: 'Wrong', count: attempt.incorrectCount },
    { key: 'skipped', label: 'Skipped', count: attempt.unansweredCount }
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-6 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Score card */}
        <div className="bg-white rounded-2xl border border-cardBorder shadow-soft overflow-hidden">
          <div className="bg-brand-600 text-white p-6 text-center space-y-1">
            <p className="text-xs font-semibold opacity-90">{meta.subjectName} • {meta.kind === 'model' ? 'Model Test' : meta.chapterName}</p>
            <p className="text-5xl font-semibold">{toBn(attempt.score)}<span className="text-2xl opacity-80"> / {toBn(attempt.totalMarks)}</span></p>
            <p className="text-sm font-semibold">{toBn(pct)}% • Grade {grade}</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-cardBorder text-center">
            <Stat icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />} label="Correct" value={toBn(attempt.correctCount)} />
            <Stat icon={<XCircle className="w-5 h-5 text-rose-600" />} label="Wrong" value={toBn(attempt.incorrectCount)} />
            <Stat icon={<MinusCircle className="w-5 h-5 text-slate-500" />} label="Skipped" value={toBn(attempt.unansweredCount)} />
            <Stat icon={<Clock className="w-5 h-5 text-brand-600" />} label="Time" value={`${toBn(mins)}:${toBn(String(secs).padStart(2, '0'))}`} />
          </div>
          {negative > 0 && (
            <p className="text-center text-xs text-rose-600 font-semibold py-2 border-t border-cardBorder">
              Negative marking: −{toBn(negative)} marks
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to={`/exams/${meta.examId}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm">
            <RotateCcw className="w-4 h-4" /> Retake
          </Link>
          <Link to="/exams" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-cardBorder font-semibold text-sm text-primaryText">
            <ArrowLeft className="w-4 h-4" /> All exams
          </Link>
          <Link to="/leaderboard" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-cardBorder font-semibold text-sm text-primaryText">
            <Trophy className="w-4 h-4 text-amber-500" /> Leaderboard
          </Link>
          {meta.chapterId && (
            <Link to={`/subject/${meta.subjectId}/chapter/${meta.chapterId}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-cardBorder font-semibold text-sm text-primaryText">
              <BookOpen className="w-4 h-4 text-brand-600" /> Chapter notes
            </Link>
          )}
        </div>

        {/* Weak chapters for model tests */}
        {chapterStats.length > 0 && (
          <div className="bg-white rounded-2xl border border-cardBorder p-5 space-y-3">
            <h2 className="font-semibold text-primaryText">Chapter-wise analysis</h2>
            {chapterStats.map(c => (
              <Link key={c.chapterId} to={`/subject/${meta.subjectId}/chapter/${c.chapterId}`} className="block">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-primaryText truncate pr-2">{c.name}</span>
                  <span className={c.pct < 50 ? 'text-rose-600 font-semibold' : 'text-emerald-600 font-semibold'}>{toBn(c.correct)}/{toBn(c.total)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className={`h-2 rounded-full ${c.pct < 50 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${c.pct}%` }} />
                </div>
              </Link>
            ))}
            <p className="text-[11px] text-secondaryText">Revise the chapters marked red — tap a name to open its notes.</p>
          </div>
        )}

        {/* Answer review */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-sm font-semibold cursor-pointer ${filter === t.key ? 'bg-primaryText text-white' : 'bg-white border border-cardBorder text-secondaryText'}`}
            >
              {t.label} ({toBn(t.count)})
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shown.map(r => {
            const idx = review.indexOf(r);
            return (
              <div key={r.questionId} className="bg-white rounded-2xl border border-cardBorder p-4 sm:p-5">
                <div className="flex items-start gap-3 mb-3">
                  <span className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold text-white ${r.isCorrect ? 'bg-emerald-600' : r.selectedOption === null ? 'bg-slate-400' : 'bg-rose-600'}`}>
                    {toBn(idx + 1)}
                  </span>
                  <p className="font-semibold text-primaryText leading-relaxed pt-0.5">{r.questionText}</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {r.options.map((opt, oi) => {
                    const isAns = oi === r.correctOption;
                    const isWrongPick = oi === r.selectedOption && !isAns;
                    return (
                      <div
                        key={oi}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border-2 text-sm ${
                          isAns ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold' : isWrongPick ? 'border-rose-400 bg-rose-50 text-rose-700' : 'border-slate-100 text-secondaryText'
                        }`}
                      >
                        <span className="shrink-0 w-6 h-6 rounded-full border flex items-center justify-center text-xs font-semibold">{OPTION_LABELS[oi]}</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>
                {r.explanation && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-100 text-sm text-amber-900 flex gap-2">
                    <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>{r.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}
          {shown.length === 0 && <p className="text-center text-sm text-secondaryText py-6">No questions in this list.</p>}
        </div>
      </div>
    </div>
  );
};

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({ icon, label, value }) => (
  <div className="p-4 space-y-1">
    <div className="flex justify-center">{icon}</div>
    <p className="text-lg font-semibold text-primaryText">{value}</p>
    <p className="text-[11px] text-secondaryText">{label}</p>
  </div>
);

export default ExamResultPage;
