import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Clock, Send, ArrowLeft, AlertTriangle, LayoutGrid, X, PlayCircle, Lock, BookOpen } from 'lucide-react';
import { examService, ExamMeta, PaperQuestion, toBn } from '../services/examService';
import { studentService } from '../services/studentService';
import { StudentNameModal } from '../components/StudentNameModal';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

interface SavedSession {
  questions: PaperQuestion[];
  answers: Record<string, number>;
  startedAt: number;
  source: 'server' | 'local';
  meta: ExamMeta;
}

const sessionKey = (examId: string) => `ssc_exam_session_v2_${examId}`;

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${toBn(String(m).padStart(2, '0'))}:${toBn(String(s).padStart(2, '0'))}`;
}

export const ExamTakingPage: React.FC = () => {
  const { examId = '' } = useParams<{ examId: string }>();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<'loading' | 'intro' | 'running' | 'submitting' | 'missing'>('loading');
  const [meta, setMeta] = useState<ExamMeta | null>(null);
  const [questions, setQuestions] = useState<PaperQuestion[]>([]);
  const [source, setSource] = useState<'server' | 'local'>('local');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [showConfirm, setShowConfirm] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showNameModal, setShowNameModal] = useState(false);
  const [error, setError] = useState('');
  const submittedRef = useRef(false);
  const [headerH, setHeaderH] = useState(0);

  // Keep the exam bar just below the (sticky) site header
  useEffect(() => {
    const measure = () => setHeaderH(document.querySelector('header')?.getBoundingClientRect().height || 0);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [phase]);

  // Load meta (and resume an unfinished session if any)
  useEffect(() => {
    window.scrollTo(0, 0);
    let alive = true;
    (async () => {
      try {
        const raw = sessionStorage.getItem(sessionKey(examId));
        if (raw) {
          const saved: SavedSession = JSON.parse(raw);
          const total = saved.meta.durationMinutes * 60;
          if (Date.now() - saved.startedAt < total * 1000 && saved.questions.length) {
            if (!alive) return;
            setMeta(saved.meta);
            setQuestions(saved.questions);
            setAnswers(saved.answers || {});
            setStartedAt(saved.startedAt);
            setSource(saved.source);
            setPhase('running');
            return;
          }
          sessionStorage.removeItem(sessionKey(examId));
        }
      } catch {
        // ignore broken session
      }
      const m = await examService.getMeta(examId);
      if (!alive) return;
      if (!m) {
        setPhase('missing');
        return;
      }
      setMeta(m);
      setPhase('intro');
    })();
    return () => {
      alive = false;
    };
  }, [examId]);

  // Lock the AI assistant while an exam is running
  useEffect(() => {
    if (phase !== 'running') return;
    // Lock expires on its own when the exam time is over (even if the tab is closed)
    const until = startedAt + (meta?.durationMinutes || 30) * 60 * 1000;
    try {
      localStorage.setItem('ssc_active_exam_lock', JSON.stringify({ examId, until }));
    } catch {
      // ignore
    }
    return () => {
      localStorage.removeItem('ssc_active_exam_lock');
    };
  }, [phase, examId, startedAt, meta]);

  // Persist progress so a refresh does not lose answers
  useEffect(() => {
    if (phase !== 'running' || !meta) return;
    try {
      const s: SavedSession = { questions, answers, startedAt, source, meta };
      sessionStorage.setItem(sessionKey(examId), JSON.stringify(s));
    } catch {
      // ignore
    }
  }, [phase, questions, answers, startedAt, source, meta, examId]);

  // Ticking clock
  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Warn before closing the tab mid-exam
  useEffect(() => {
    if (phase !== 'running') return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [phase]);

  const totalSeconds = (meta?.durationMinutes || 0) * 60;
  const timeLeft = phase === 'running' ? Math.max(0, totalSeconds - Math.floor((now - startedAt) / 1000)) : totalSeconds;
  const answeredCount = Object.keys(answers).length;

  const submit = useCallback(async () => {
    if (!meta || submittedRef.current) return;
    submittedRef.current = true;
    setShowConfirm(false);
    setPhase('submitting');
    setError('');
    try {
      const spent = Math.min(totalSeconds, Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
      const result = await examService.submit(meta, questions, answers, spent, source);
      sessionStorage.removeItem(sessionKey(examId));
      navigate(`/exams/${examId}/result?attemptId=${encodeURIComponent(result.attempt.attemptId)}`, { replace: true });
    } catch (e: any) {
      submittedRef.current = false;
      setError(e?.message || 'Submission failed.');
      setPhase('running');
    }
  }, [meta, questions, answers, source, startedAt, totalSeconds, examId, navigate]);

  // Auto-submit when the time runs out
  useEffect(() => {
    if (phase === 'running' && timeLeft === 0) submit();
  }, [phase, timeLeft, submit]);

  const start = async () => {
    if (!studentService.hasRegisteredName()) {
      setShowNameModal(true);
      return;
    }
    setPhase('loading');
    const paper = await examService.getPaper(examId);
    if (!paper) {
      setPhase('missing');
      return;
    }
    setMeta(paper.meta);
    setQuestions(paper.questions);
    setSource(paper.source);
    setAnswers({});
    setStartedAt(Date.now());
    setNow(Date.now());
    setPhase('running');
    window.scrollTo(0, 0);
  };

  // Chorcha-style: an answer is locked once chosen
  const choose = (qid: string, idx: number) => {
    if (answers[qid] !== undefined || phase !== 'running') return;
    setAnswers(prev => ({ ...prev, [qid]: idx }));
  };

  const jumpTo = (i: number) => {
    setShowPalette(false);
    document.getElementById(`q-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // ---------------- screens ----------------
  if (phase === 'loading') {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (phase === 'missing' || !meta) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-3xl border border-cardBorder p-8 text-center space-y-4 shadow-soft">
          <BookOpen className="w-10 h-10 text-brand-500 mx-auto" />
          <h1 className="text-xl font-black text-primaryText">This chapter's exam isn't ready yet</h1>
          <p className="text-sm text-secondaryText">Questions will be added soon. You can take another chapter's exam meanwhile.</p>
          <Link to="/exams" className="inline-flex items-center gap-2 bg-brand-600 text-white font-bold px-5 py-2.5 rounded-xl">
            <ArrowLeft className="w-4 h-4" /> All exams
          </Link>
        </div>
      </div>
    );
  }

  if (phase === 'intro') {
    return (
      <div className="min-h-[80vh] bg-slate-50 py-8 px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl border border-cardBorder shadow-soft overflow-hidden">
          <div className="bg-gradient-to-r from-brand-600 to-violetAccent text-white p-6 space-y-1">
            <p className="text-xs font-bold opacity-90">{meta.subjectName}{meta.kind === 'model' ? ' • Model Test' : ''}</p>
            <h1 className="text-xl sm:text-2xl font-black leading-snug">
              {meta.kind === 'model' ? 'Full Book Model Test' : meta.chapterName}
            </h1>
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-slate-50 border border-cardBorder p-3">
                <p className="text-[11px] text-secondaryText">Questions</p>
                <p className="text-lg font-black text-primaryText">{toBn(meta.questionCount)}</p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-cardBorder p-3">
                <p className="text-[11px] text-secondaryText">Time</p>
                <p className="text-lg font-black text-primaryText">{toBn(meta.durationMinutes)} min</p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-cardBorder p-3">
                <p className="text-[11px] text-secondaryText">Full marks</p>
                <p className="text-lg font-black text-primaryText">{toBn(meta.questionCount)}</p>
              </div>
            </div>
            <ul className="text-sm text-primaryText space-y-2">
              <li className="flex gap-2"><span>✅</span><span>Each correct answer gives 1 mark.</span></li>
              <li className="flex gap-2"><span>❌</span><span>Each wrong answer deducts {toBn(meta.negativeMark)} marks (negative marking).</span></li>
              <li className="flex gap-2"><span>🔒</span><span>Once you pick an answer it can't be changed — think before you choose.</span></li>
              <li className="flex gap-2"><span>⏱️</span><span>The exam submits automatically when time runs out.</span></li>
              <li className="flex gap-2"><span>🤖</span><span>The AI assistant is turned off during the exam.</span></li>
            </ul>
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={start}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-brand-600 to-violetAccent text-white font-black py-3.5 rounded-2xl shadow-soft active:scale-95 cursor-pointer"
              >
                <PlayCircle className="w-5 h-5" /> Start Exam
              </button>
              <Link to="/exams" className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl border border-cardBorder text-secondaryText font-bold">
                <ArrowLeft className="w-4 h-4" /> Go back
              </Link>
            </div>
          </div>
        </div>
        <StudentNameModal
          isOpen={showNameModal}
          onSuccess={() => {
            setShowNameModal(false);
            start();
          }}
          onCancel={() => setShowNameModal(false)}
        />
      </div>
    );
  }

  // running / submitting
  const lowTime = timeLeft <= 60;
  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Sticky exam bar */}
      <div className="sticky z-30 bg-white/95 backdrop-blur border-b border-cardBorder" style={{ top: headerH }}>
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-secondaryText truncate">{meta.subjectName}</p>
            <p className="text-sm font-black text-primaryText truncate">
              {meta.kind === 'model' ? 'Model Test' : meta.chapterName}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono font-black text-sm ${lowTime ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-brand-50 text-brand-700'}`}>
              <Clock className="w-4 h-4" /> {formatTime(timeLeft)}
            </span>
            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              disabled={phase === 'submitting'}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Submit
            </button>
          </div>
        </div>
        <div className="h-1 bg-slate-100">
          <div className="h-1 bg-gradient-to-r from-brand-500 to-violetAccent transition-all" style={{ width: `${(answeredCount / Math.max(1, questions.length)) * 100}%` }} />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 pt-5 grid lg:grid-cols-[1fr_260px] gap-6">
        <div className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
          {questions.map((q, i) => {
            const chosen = answers[q.questionId];
            const locked = chosen !== undefined;
            return (
              <div key={q.questionId} id={`q-${i}`} className="bg-white rounded-2xl border border-cardBorder p-4 sm:p-5 shadow-sm">
                <div className="flex items-start gap-3 mb-3">
                  <span className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-black ${locked ? 'bg-brand-600 text-white' : 'bg-slate-100 text-primaryText'}`}>
                    {toBn(i + 1)}
                  </span>
                  <p className="text-[15px] sm:text-base font-semibold text-primaryText leading-relaxed pt-0.5">{q.questionText}</p>
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oi) => {
                    const isChosen = chosen === oi;
                    return (
                      <button
                        key={oi}
                        type="button"
                        disabled={locked || phase === 'submitting'}
                        onClick={() => choose(q.questionId, oi)}
                        className={`flex items-center gap-3 text-left px-3.5 py-3 rounded-xl border-2 transition-all text-sm ${
                          isChosen
                            ? 'border-brand-600 bg-brand-50 text-brand-800 font-bold'
                            : locked
                              ? 'border-slate-100 bg-slate-50 text-slate-400'
                              : 'border-cardBorder hover:border-brand-400 hover:bg-brand-50/40 text-primaryText cursor-pointer'
                        }`}
                      >
                        <span className={`shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-black ${isChosen ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300'}`}>
                          {OPTION_LABELS[oi]}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {locked && (
                  <p className="mt-2 text-[11px] text-secondaryText flex items-center gap-1"><Lock className="w-3 h-3" /> Answer locked</p>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={phase === 'submitting'}
            className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl shadow-soft disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-5 h-5" /> {phase === 'submitting' ? 'Submitting...' : 'Submit Exam'}
          </button>
        </div>

        {/* Desktop question palette */}
        <aside className="hidden lg:block">
          <div className="sticky top-40 bg-white rounded-2xl border border-cardBorder p-4 shadow-sm">
            <Palette questions={questions} answers={answers} onJump={jumpTo} />
          </div>
        </aside>
      </div>

      {/* Mobile palette button */}
      <button
        type="button"
        onClick={() => setShowPalette(true)}
        className="lg:hidden fixed bottom-24 right-4 z-40 inline-flex items-center gap-2 bg-primaryText text-white font-bold px-4 py-3 rounded-2xl shadow-lg cursor-pointer"
      >
        <LayoutGrid className="w-4 h-4" /> {toBn(answeredCount)}/{toBn(questions.length)}
      </button>
      {showPalette && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/40 flex items-end" onClick={() => setShowPalette(false)}>
          <div className="w-full bg-white rounded-t-3xl p-5 max-h-[70vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-3">
              <p className="font-black text-primaryText">Questions</p>
              <button type="button" onClick={() => setShowPalette(false)} className="p-1 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <Palette questions={questions} answers={answers} onJump={jumpTo} />
          </div>
        </div>
      )}

      {/* Submit confirmation */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 text-center">
            <h2 className="text-lg font-black text-primaryText">Submit the exam?</h2>
            <p className="text-sm text-secondaryText">
              Answered <strong className="text-emerald-600">{toBn(answeredCount)}</strong>, remaining{' '}
              <strong className="text-rose-600">{toBn(questions.length - answeredCount)}</strong>.
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setShowConfirm(false)} className="flex-1 py-3 rounded-xl border border-cardBorder font-bold text-secondaryText cursor-pointer">
                Go back
              </button>
              <button type="button" onClick={submit} className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
                Yes, submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Palette: React.FC<{ questions: PaperQuestion[]; answers: Record<string, number>; onJump: (i: number) => void }> = ({ questions, answers, onJump }) => (
  <div className="space-y-3">
    <div className="grid grid-cols-6 gap-2">
      {questions.map((q, i) => (
        <button
          key={q.questionId}
          type="button"
          onClick={() => onJump(i)}
          className={`h-9 rounded-lg text-xs font-black cursor-pointer ${answers[q.questionId] !== undefined ? 'bg-brand-600 text-white' : 'bg-slate-100 text-primaryText hover:bg-slate-200'}`}
        >
          {toBn(i + 1)}
        </button>
      ))}
    </div>
    <div className="flex gap-4 text-[11px] text-secondaryText">
      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-brand-600" /> Answered</span>
      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-slate-200" /> Remaining</span>
    </div>
  </div>
);

export default ExamTakingPage;
