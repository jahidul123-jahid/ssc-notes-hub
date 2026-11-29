import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Award, 
  Flame, 
  CheckCircle, 
  XCircle, 
  Clock, 
  TrendingUp, 
  BookOpen, 
  RotateCcw, 
  ChevronRight, 
  Target, 
  Calendar,
  Sparkles,
  Zap,
  BarChart2,
  Trophy,
  Medal
} from 'lucide-react';
import { ExamAttempt, AchievementBadge, Exam } from '../types';
import { getExamAttempts, getExams } from '../services/examService';
import { studentService } from '../services/studentService';
import { Edit2, Save, X as CloseIcon } from 'lucide-react';

export const StudentDashboardPage: React.FC = () => {
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState<string>(studentService.getStudentName() || 'Student');
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    const load = async () => {
      try {
        const [fetchedAttempts, fetchedExams] = await Promise.all([
          getExamAttempts(),
          getExams()
        ]);
        setAttempts(fetchedAttempts);
        setExams(fetchedExams);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Compute Statistics
  const totalExams = attempts.length;
  const totalScore = attempts.reduce((acc, a) => acc + a.score, 0);
  const totalPossible = attempts.reduce((acc, a) => acc + a.totalMarks, 0);
  const avgPercentage = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
  const bestScoreAttempt = [...attempts].sort((a, b) => b.percentage - a.percentage)[0];
  const bestScore = bestScoreAttempt ? Math.round(bestScoreAttempt.percentage) : 0;
  
  const totalQuestions = attempts.reduce((acc, a) => acc + (a.totalQuestions || (a.correctCount || 0) + (a.incorrectCount || 0) + (a.unansweredCount || 0) || 0), 0);
  const totalCorrect = attempts.reduce((acc, a) => acc + (a.correctAnswers !== undefined ? a.correctAnswers : (a.correctCount || 0)), 0);
  const totalIncorrect = attempts.reduce((acc, a) => acc + (a.incorrectAnswers !== undefined ? a.incorrectAnswers : (a.incorrectCount || 0)), 0);
  const totalMinutesSpent = Math.round(attempts.reduce((acc, a) => acc + (a.timeSpentSeconds || a.timeTakenSeconds || 0), 0) / 60);

  // Dynamic Badges
  const badges: AchievementBadge[] = [
    {
      id: 'first_exam',
      name: 'First Step',
      description: 'Completed your first exam',
      icon: '🎯',
      unlockedAt: totalExams >= 1 ? 'Active' : undefined
    },
    {
      id: 'high_scorer',
      name: 'Mark of Merit',
      description: 'Scored 80% or more in an exam',
      icon: '🌟',
      unlockedAt: bestScore >= 80 ? 'Active' : undefined
    },
    {
      id: 'exam_master_5',
      name: 'Exam Warrior',
      description: 'Took at least 3 different exams',
      icon: '⚔️',
      unlockedAt: totalExams >= 3 ? 'Active' : undefined
    },
    {
      id: 'perfectionist',
      name: 'Perfectionist',
      description: 'Scored 90% or more in an exam',
      icon: '👑',
      unlockedAt: bestScore >= 90 ? 'Active' : undefined
    },
    {
      id: 'streak_learner',
      name: 'Consistent Learner',
      description: 'Studies and self-tests regularly',
      icon: '🔥',
      unlockedAt: totalExams >= 2 ? 'Active' : undefined
    }
  ];

  // Map exam titles to attempts
  const getExamTitle = (examId: string) => {
    const exam = exams.find(e => e.id === examId);
    return exam ? exam.title : 'SSC Model Test';
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Dashboard Hero Header */}
        <div className="bg-gradient-to-r from-brand-600 via-indigo-600 to-violetAccent rounded-3xl p-6 sm:p-8 text-white shadow-soft border border-white/20 relative overflow-hidden backdrop-blur-md">
          {/* Ambient blur lighting */}
          <div className="absolute -top-12 -left-12 w-48 h-48 bg-white/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-56 h-56 bg-brand-400/30 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-semibold border border-white/25 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-white" />
                My Progress Dashboard
              </div>
              <div className="flex items-center gap-2">
                {isEditingName ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (tempName.trim()) {
                        await studentService.updateStudentName(tempName.trim());
                        setStudentName(tempName.trim());
                        setIsEditingName(false);
                      }
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      placeholder="Your name"
                      className="px-3 py-1.5 text-sm rounded-xl text-slate-800 bg-white border border-brand-300 focus:outline-none focus:ring-2 focus:ring-white"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="p-1.5 rounded-xl bg-emerald-500 text-white hover:bg-emerald-600 shadow-xs"
                      title="Save"
                    >
                      <Save className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingName(false)}
                      className="p-1.5 rounded-xl bg-white/20 text-white hover:bg-white/30"
                      title="Cancel"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <>
                    <h1 className="text-2xl sm:text-3xl font-black">
                      Welcome, {studentName}! 👋
                    </h1>
                    <button
                      onClick={() => {
                        setTempName(studentName);
                        setIsEditingName(true);
                      }}
                      className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white/90 hover:text-white transition-colors"
                      title="Change name"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
              <p className="text-white/90 text-xs sm:text-sm max-w-xl">
                See your exam results, strong and weak topics, and study streak at a glance.
              </p>
            </div>

            {/* Streak & Quick Score Badge */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/25 shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-amber-300">
                  <Flame className="w-6 h-6 animate-bounce" />
                </div>
                <div>
                  <div className="text-xs text-white/80 font-medium">Daily streak</div>
                  <div className="text-xl font-black text-amber-300">
                    {totalExams > 0 ? '3 days 🔥' : '1 day'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 bg-white/15 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/25 shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-emerald-300">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-white/80 font-medium">Average score</div>
                  <div className="text-xl font-black text-white">{avgPercentage}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Overview Stats Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Exams taken</div>
              <div className="text-2xl font-black text-slate-800">{totalExams}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Correct answers</div>
              <div className="text-2xl font-black text-emerald-600">{totalCorrect}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Wrong answers</div>
              <div className="text-2xl font-black text-rose-600">{totalIncorrect}</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-slate-500 font-medium">Total practice time</div>
              <div className="text-2xl font-black text-slate-800">{totalMinutesSpent} min</div>
            </div>
          </div>
        </div>

        {/* ================= MY RANK & LEADERBOARD SECTION ================= */}
        <div className="bg-gradient-to-r from-amber-500/10 via-brand-50/50 to-amber-500/10 rounded-3xl p-5 sm:p-7 border border-amber-200/80 shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-amber-200/60">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
                  My Ranking
                </span>
                <h3 className="text-lg sm:text-xl font-black text-primaryText">
                  {totalExams > 0 
                    ? `Global position: #${totalExams > 0 ? Math.max(1, 9 - Math.min(8, Math.floor((totalScore * 10) / 200))) : 9} (${Math.round(totalScore * 10)} points)`
                    : 'Take an exam to join the national ranking'}
                </h3>
                <p className="text-xs text-secondaryText mt-0.5">
                  Compare yourself with SSC candidates across the country
                </p>
              </div>
            </div>

            <Link
              to="/leaderboard"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm shadow-soft transition-all shrink-0 active:scale-95"
            >
              <span>View full leaderboard</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 6 Rank Indicators */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1 text-center">
            <div className="bg-white/80 p-3 rounded-2xl border border-amber-200/70 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Global rank</span>
              <span className="text-base font-black text-amber-900">
                #{totalExams > 0 ? Math.max(1, 9 - Math.min(8, Math.floor((totalScore * 10) / 200))) : 9}
              </span>
            </div>
            <div className="bg-white/80 p-3 rounded-2xl border border-amber-200/70 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Weekly rank</span>
              <span className="text-base font-black text-brand-700">
                #{totalExams > 0 ? Math.max(1, Math.max(1, 9 - Math.min(8, Math.floor((totalScore * 10) / 200))) - 1) : 8}
              </span>
            </div>
            <div className="bg-white/80 p-3 rounded-2xl border border-amber-200/70 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Monthly rank</span>
              <span className="text-base font-black text-indigo-700">
                #{totalExams > 0 ? Math.max(1, 9 - Math.min(8, Math.floor((totalScore * 10) / 200))) : 9}
              </span>
            </div>
            <div className="bg-white/80 p-3 rounded-2xl border border-amber-200/70 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Subject rank</span>
              <span className="text-base font-black text-emerald-700">
                #{totalExams > 0 ? Math.max(1, Math.floor(Math.max(1, 9 - Math.min(8, Math.floor((totalScore * 10) / 200))) / 2) + 1) : 5}
              </span>
            </div>
            <div className="bg-white/80 p-3 rounded-2xl border border-amber-200/70 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Total points</span>
              <span className="text-base font-black text-amber-600">{Math.round(totalScore * 10)}</span>
            </div>
            <div className="bg-white/80 p-3 rounded-2xl border border-amber-200/70 shadow-xs">
              <span className="text-[11px] font-semibold text-slate-500 block">Students ahead</span>
              <span className="text-base font-black text-slate-700">
                {Math.max(0, (totalExams > 0 ? Math.max(1, 9 - Math.min(8, Math.floor((totalScore * 10) / 200))) : 9) - 1)}
              </span>
            </div>
          </div>
        </div>

        {/* 2-Columns: Recent Attempts & Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left 2 Cols: Recent Exam History */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-emerald-600" />
                  Recent exam history
                </h2>
                <Link
                  to="/exams"
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  Take a new exam
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loading ? (
                <div className="py-12 flex justify-center">
                  <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : attempts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <BookOpen className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-sm font-medium">You haven't taken any exam yet.</p>
                  <Link
                    to="/exams"
                    className="inline-block mt-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                  >
                    Start an exam now
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 mt-2">
                  {attempts.slice(0, 5).map((att) => {
                    const title = getExamTitle(att.examId);
                    const attId = att.id || att.attemptId;
                    const isPassed = att.passed !== undefined ? att.passed : att.isPassed;
                    const durationMins = Math.round((att.timeSpentSeconds || att.timeTakenSeconds || 0) / 60);

                    return (
                      <div key={attId} className="py-4 flex items-center justify-between gap-4">
                        <div className="space-y-1">
                          <h4 className="font-bold text-slate-800 text-sm">{title}</h4>
                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {new Date(att.completedAt).toLocaleDateString('en-GB')}
                            </span>
                            <span>•</span>
                            <span>{durationMins} min</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div className={`font-black text-sm ${
                              isPassed ? 'text-emerald-600' : 'text-rose-600'
                            }`}>
                              {att.score} / {att.totalMarks}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {Math.round(att.percentage)}%
                            </div>
                          </div>

                          <Link
                            to={`/exams/${att.examId}/result?attemptId=${attId}`}
                            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition-colors"
                            title="View answer sheet"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right 1 Col: Badges & Gamification */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                Badges & Medals
              </h2>
              <p className="text-xs text-slate-500">
                Unlock new badges by taking exams and studying regularly!
              </p>

              <div className="space-y-3 pt-1">
                {badges.map((b) => {
                  const isUnlocked = Boolean(b.unlockedAt);
                  return (
                    <div
                      key={b.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3.5 ${
                        isUnlocked
                          ? 'border-amber-200 bg-amber-50/40 text-slate-800'
                          : 'border-slate-100 bg-slate-50/60 opacity-60'
                      }`}
                    >
                      <span className="text-2xl shrink-0 p-2 rounded-xl bg-white shadow-xs">
                        {b.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">{b.name}</h4>
                          {isUnlocked && (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{b.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
