// ==========================================================
// SSC Note Box — Exam Service (Chorcha-style practice exams)
// - Every exam is tied to ONE subject (and one chapter for chapter tests)
// - Question papers come from the server WITHOUT answers
// - Grading happens on the server (Supabase RPC); answers are only
//   revealed after submission
// - Offline fallback uses the bundled verified question bank
// ==========================================================

import { Exam, ExamAttempt } from '../types';
import { INITIAL_SUBJECTS, INITIAL_CHAPTERS } from '../data/initialData';
import { getSupabaseClient } from '../supabase/config';
import { studentService } from './studentService';
import type { BankQuestion } from '../data/questionBank';

export type ExamKind = 'chapter' | 'model';

export interface ExamMeta {
  examId: string;
  kind: ExamKind;
  subjectId: string;
  subjectName: string;
  chapterId?: string;
  chapterName?: string;
  chapterNumber?: number;
  title: string;
  questionCount: number;
  durationMinutes: number;
  negativeMark: number;
}

export interface PaperQuestion {
  questionId: string;
  chapterId: string;
  questionText: string;
  options: string[];
}

export interface ReviewQuestion extends PaperQuestion {
  correctOption: number;
  explanation: string;
  selectedOption: number | null;
  isCorrect: boolean;
}

export interface ExamResult {
  attempt: ExamAttempt;
  meta: ExamMeta;
  review: ReviewQuestion[];
}

export interface LeaderboardRow {
  rank: number;
  studentName: string;
  completedExams: number;
  totalScore: number;
  avgPercentage: number;
  isMe?: boolean;
}

const MODEL_TEST_SIZE = 25;
const MAX_CHAPTER_PAPER = 30;
const NEGATIVE_MARK = 0.25;
const RESULTS_KEY = 'ssc_exam_results_v2';
const CATALOG_CACHE_KEY = 'ssc_exam_catalog_cache_v2';

// ---------------- helpers ----------------
const subjectIds = INITIAL_SUBJECTS.map(s => s.subjectId).sort((a, b) => b.length - a.length);

export function parseExamId(examId: string): { kind: ExamKind; subjectId: string; chapterId?: string } | null {
  if (examId.startsWith('model-')) {
    const subjectId = examId.slice('model-'.length);
    return subjectIds.includes(subjectId) ? { kind: 'model', subjectId } : null;
  }
  if (examId.startsWith('exam-')) {
    const rest = examId.slice('exam-'.length);
    for (const sid of subjectIds) {
      if (rest.startsWith(sid + '-')) {
        const chapterId = rest.slice(sid.length + 1);
        const chap = INITIAL_CHAPTERS.find(c => c.chapterId === chapterId);
        if (chap && chap.subjectId === sid) return { kind: 'chapter', subjectId: sid, chapterId };
        return null;
      }
    }
  }
  return null;
}

export const chapterExamId = (subjectId: string, chapterId: string) => `exam-${subjectId}-${chapterId}`;
export const modelExamId = (subjectId: string) => `model-${subjectId}`;

// UI is English: numbers are shown with Western digits
const toBn = (n: number | string) => String(n);
export { toBn };

function buildMeta(kind: ExamKind, subjectId: string, chapterId: string | undefined, available: number): ExamMeta {
  const subject = INITIAL_SUBJECTS.find(s => s.subjectId === subjectId);
  const chapter = chapterId ? INITIAL_CHAPTERS.find(c => c.chapterId === chapterId) : undefined;
  const questionCount = kind === 'model' ? Math.min(MODEL_TEST_SIZE, available) : Math.min(MAX_CHAPTER_PAPER, available);
  return {
    examId: kind === 'model' ? modelExamId(subjectId) : chapterExamId(subjectId, chapterId!),
    kind,
    subjectId,
    subjectName: subject?.englishName || subject?.name || subjectId,
    chapterId,
    chapterName: chapter?.chapterName,
    chapterNumber: chapter?.chapterNumber,
    title: kind === 'model'
      ? `${subject?.englishName || subject?.name || subjectId} — Full Book Model Test`
      : `${subject?.englishName || subject?.name || subjectId}: ${chapter?.chapterName || chapterId}`,
    questionCount,
    durationMinutes: Math.max(5, questionCount), // 1 question = 1 minute
    negativeMark: NEGATIVE_MARK
  };
}

let bankPromise: Promise<BankQuestion[]> | null = null;
function loadLocalBank(): Promise<BankQuestion[]> {
  if (!bankPromise) bankPromise = import('../data/questionBank').then(m => m.QUESTION_BANK);
  return bankPromise;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function countsToCatalog(counts: { subjectId: string; chapterId: string; count: number }[]): ExamMeta[] {
  const metas: ExamMeta[] = [];
  const perSubject: Record<string, number> = {};
  for (const c of counts) {
    const chap = INITIAL_CHAPTERS.find(ch => ch.chapterId === c.chapterId);
    if (!chap || chap.subjectId !== c.subjectId || c.count < 1) continue; // never cross subjects
    metas.push(buildMeta('chapter', c.subjectId, c.chapterId, c.count));
    perSubject[c.subjectId] = (perSubject[c.subjectId] || 0) + c.count;
  }
  for (const [sid, total] of Object.entries(perSubject)) {
    if (total >= 10) metas.push(buildMeta('model', sid, undefined, total));
  }
  return metas.sort((a, b) =>
    a.subjectId === b.subjectId
      ? (a.kind === 'model' ? 1 : 0) - (b.kind === 'model' ? 1 : 0) || (a.chapterNumber || 0) - (b.chapterNumber || 0)
      : 0
  );
}

async function localCounts() {
  const bank = await loadLocalBank();
  const map = new Map<string, { subjectId: string; chapterId: string; count: number }>();
  for (const q of bank) {
    const key = q.subjectId + '|' + q.chapterId;
    const cur = map.get(key) || { subjectId: q.subjectId, chapterId: q.chapterId, count: 0 };
    cur.count++;
    map.set(key, cur);
  }
  return [...map.values()];
}

// ---------------- local result history ----------------
function readResults(): ExamResult[] {
  try {
    const raw = localStorage.getItem(RESULTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
function saveResult(r: ExamResult) {
  try {
    const all = readResults().filter(x => x.attempt.attemptId !== r.attempt.attemptId);
    all.unshift(r);
    localStorage.setItem(RESULTS_KEY, JSON.stringify(all.slice(0, 40)));
  } catch {
    // storage full — result still shown from memory
  }
}

// ==========================================================
export const examService = {
  /** All available exams (chapter tests + subject model tests). */
  async getCatalog(): Promise<ExamMeta[]> {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.rpc('get_exam_catalog');
        if (!error && Array.isArray(data) && data.length > 0) {
          const counts = data.map((r: any) => ({ subjectId: r.subject_id, chapterId: r.chapter_id, count: Number(r.question_count) }));
          try {
            localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(counts));
          } catch {
            // ignore
          }
          return countsToCatalog(counts);
        }
      } catch {
        // fall through to local bank
      }
    }
    return countsToCatalog(await localCounts());
  },

  /** Meta of one exam without loading questions. */
  async getMeta(examId: string): Promise<ExamMeta | null> {
    const parsed = parseExamId(examId);
    if (!parsed) return null;
    const catalog = await this.getCatalog();
    return catalog.find(m => m.examId === examId) || null;
  },

  /** Question paper without answers. */
  async getPaper(examId: string): Promise<{ meta: ExamMeta; questions: PaperQuestion[]; source: 'server' | 'local' } | null> {
    const parsed = parseExamId(examId);
    if (!parsed) return null;
    const meta = await this.getMeta(examId);
    if (!meta) return null;

    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.rpc('get_exam_paper', {
          p_subject: parsed.subjectId,
          p_chapter: parsed.chapterId ?? null,
          p_limit: meta.questionCount
        });
        if (!error && Array.isArray(data) && data.length > 0) {
          const questions: PaperQuestion[] = data.map((r: any) => ({
            questionId: r.question_id,
            chapterId: r.chapter_id,
            questionText: r.question_text,
            options: r.options
          }));
          return { meta: { ...meta, questionCount: questions.length, durationMinutes: Math.max(5, questions.length) }, questions, source: 'server' };
        }
      } catch {
        // fall back
      }
    }

    const bank = await loadLocalBank();
    const pool = bank.filter(q => q.subjectId === parsed.subjectId && (!parsed.chapterId || q.chapterId === parsed.chapterId));
    if (pool.length === 0) return null;
    const picked = shuffle(pool).slice(0, meta.questionCount);
    return {
      meta: { ...meta, questionCount: picked.length, durationMinutes: Math.max(5, picked.length) },
      questions: picked.map(q => ({ questionId: q.questionId, chapterId: q.chapterId, questionText: q.questionText, options: [...q.options] })),
      source: 'local'
    };
  },

  /** Submit answers; server grades when available. */
  async submit(
    meta: ExamMeta,
    questions: PaperQuestion[],
    answers: Record<string, number>,
    timeTakenSeconds: number,
    source: 'server' | 'local'
  ): Promise<ExamResult> {
    const studentName = (studentService.getStudentName() || 'SSC Student').trim();
    const studentId = studentService.getStudentId();
    const questionIds = questions.map(q => q.questionId);

    let payload: any = null;
    const sb = getSupabaseClient();
    if (source === 'server' && sb) {
      const { data, error } = await sb.rpc('submit_exam_paper', {
        p_exam_id: meta.examId,
        p_exam_title: meta.title,
        p_subject: meta.subjectId,
        p_chapter: meta.chapterId ?? null,
        p_question_ids: questionIds,
        p_answers: answers,
        p_time_seconds: timeTakenSeconds,
        p_student_id: studentId,
        p_student_name: studentName,
        p_negative: meta.negativeMark
      });
      if (error) throw new Error('Could not submit your answers to the server. Check your internet connection and try again.');
      payload = data;
    }

    if (!payload) {
      // Local grading (offline / server not set up yet)
      const bank = await loadLocalBank();
      const byId = new Map(bank.map(q => [q.questionId, q]));
      let correct = 0, wrong = 0, skipped = 0, score = 0;
      const review = questions.map(pq => {
        const q = byId.get(pq.questionId)!;
        const sel = answers[pq.questionId];
        const selected = typeof sel === 'number' ? sel : null;
        const isCorrect = selected !== null && selected === q.correctOption;
        if (selected === null) skipped++;
        else if (isCorrect) { correct++; score += 1; }
        else { wrong++; score -= meta.negativeMark; }
        return { ...pq, correctOption: q.correctOption, explanation: q.explanation, selectedOption: selected, isCorrect };
      });
      score = Math.max(0, Math.round(score * 100) / 100);
      payload = {
        attemptId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        score,
        totalMarks: questions.length,
        correctCount: correct,
        incorrectCount: wrong,
        unansweredCount: skipped,
        percentage: Math.round((score * 10000) / questions.length) / 100,
        completedAt: new Date().toISOString(),
        review
      };
    }

    const passMark = payload.totalMarks * 0.4;
    const attempt: ExamAttempt = {
      attemptId: String(payload.attemptId),
      id: String(payload.attemptId),
      examId: meta.examId,
      examTitle: meta.title,
      subjectId: meta.subjectId,
      studentName,
      score: Number(payload.score),
      totalMarks: Number(payload.totalMarks),
      correctCount: payload.correctCount,
      correctAnswers: payload.correctCount,
      incorrectCount: payload.incorrectCount,
      incorrectAnswers: payload.incorrectCount,
      unansweredCount: payload.unansweredCount,
      unanswered: payload.unansweredCount,
      percentage: Number(payload.percentage),
      isPassed: Number(payload.score) >= passMark,
      passed: Number(payload.score) >= passMark,
      timeTakenSeconds,
      timeSpentSeconds: timeTakenSeconds,
      totalQuestions: payload.totalMarks,
      answers,
      completedAt: payload.completedAt
    };

    const review: ReviewQuestion[] = (payload.review || []).map((r: any) => ({
      questionId: r.questionId,
      chapterId: r.chapterId,
      questionText: r.questionText,
      options: r.options,
      correctOption: r.correctOption,
      explanation: r.explanation || '',
      selectedOption: r.selectedOption ?? null,
      isCorrect: !!r.isCorrect
    }));

    const result: ExamResult = { attempt, meta, review };
    saveResult(result);
    return result;
  },

  getResult(attemptId: string): ExamResult | null {
    return readResults().find(r => r.attempt.attemptId === attemptId) || null;
  },

  getLatestResultForExam(examId: string): ExamResult | null {
    return readResults().find(r => r.attempt.examId === examId) || null;
  },

  getStudentAttempts(): ExamAttempt[] {
    return readResults().map(r => r.attempt);
  },

  async getLeaderboard(): Promise<LeaderboardRow[]> {
    const sb = getSupabaseClient();
    if (sb) {
      try {
        const { data, error } = await sb.rpc('get_leaderboard', { p_limit: 200, p_student_id: studentService.getStudentId() });
        if (!error && Array.isArray(data)) {
          return data.map((r: any) => ({
            rank: Number(r.rank),
            studentName: r.student_name,
            completedExams: Number(r.completed_exams),
            totalScore: Number(r.total_score),
            avgPercentage: Number(r.avg_percentage),
            isMe: !!r.is_me
          }));
        }
      } catch {
        // fall back to this device
      }
    }
    const attempts = this.getStudentAttempts();
    if (attempts.length === 0) return [];
    const best = new Map<string, ExamAttempt>();
    for (const a of attempts) {
      const cur = best.get(a.examId);
      if (!cur || a.score > cur.score) best.set(a.examId, a);
    }
    const list = [...best.values()];
    return [{
      rank: 1,
      studentName: attempts[0].studentName,
      completedExams: list.length,
      totalScore: list.reduce((s, a) => s + a.score, 0),
      avgPercentage: Math.round((list.reduce((s, a) => s + a.percentage, 0) / list.length) * 10) / 10,
      isMe: true
    }];
  },

  // ---------------- Owner: question management ----------------
  async adminListQuestions(subjectId?: string): Promise<(BankQuestion & { isActive: boolean })[]> {
    const sb = getSupabaseClient();
    if (!sb) return [];
    let q = sb.from('exam_questions').select('*').order('question_id');
    if (subjectId) q = q.eq('subject_id', subjectId);
    const { data, error } = await q;
    if (error || !data) throw new Error(error?.message || 'Could not load questions');
    return data.map((r: any) => ({
      questionId: r.question_id,
      subjectId: r.subject_id,
      chapterId: r.chapter_id,
      questionText: r.question_text,
      options: r.options,
      correctOption: r.correct_option,
      explanation: r.explanation,
      isActive: r.is_active
    }));
  },

  async adminSaveQuestion(q: BankQuestion): Promise<void> {
    const chap = INITIAL_CHAPTERS.find(c => c.chapterId === q.chapterId);
    if (!chap || chap.subjectId !== q.subjectId) throw new Error('This chapter does not belong to this subject.');
    if (q.options.length !== 4 || q.options.some(o => !o.trim())) throw new Error('Please give all 4 options.');
    const sb = getSupabaseClient();
    if (!sb) throw new Error('No server connection');
    const { error } = await sb.from('exam_questions').upsert({
      question_id: q.questionId,
      subject_id: q.subjectId,
      chapter_id: q.chapterId,
      question_text: q.questionText.trim(),
      options: q.options.map(o => o.trim()),
      correct_option: q.correctOption,
      explanation: q.explanation.trim(),
      is_active: true
    });
    if (error) throw new Error(error.message);
  },

  async adminDeleteQuestion(questionId: string): Promise<void> {
    const sb = getSupabaseClient();
    if (!sb) throw new Error('No server connection');
    const { error } = await sb.from('exam_questions').delete().eq('question_id', questionId);
    if (error) throw new Error(error.message);
  }
};

// -------- Backwards-compatible helpers used by other pages --------
export async function getExams(): Promise<Exam[]> {
  const catalog = await examService.getCatalog();
  return catalog.map(m => ({
    examId: m.examId,
    id: m.examId,
    subjectId: m.subjectId,
    chapterId: m.chapterId,
    title: m.title,
    description: '',
    examType: m.kind === 'model' ? 'model_test' : 'chapter',
    durationMinutes: m.durationMinutes,
    totalMarks: m.questionCount,
    passMarks: Math.ceil(m.questionCount * 0.4),
    negativeMark: m.negativeMark,
    questionCount: m.questionCount,
    isPublished: true,
    createdAt: ''
  }));
}
export const getExamAttempts = () => examService.getStudentAttempts();
export const getStudentAttempts = getExamAttempts;
export const getLeaderboard = () => examService.getLeaderboard();
