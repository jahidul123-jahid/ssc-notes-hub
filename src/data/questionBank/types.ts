// Compact MCQ row: [chapterId, question, optionA, optionB, optionC, optionD, correctIndex(0-3), explanation]
export type QRow = [string, string, string, string, string, string, number, string];

export interface BankQuestion {
  questionId: string;
  subjectId: string;
  chapterId: string;
  questionText: string;
  options: [string, string, string, string];
  correctOption: number;
  explanation: string;
}

export function expandRows(subjectId: string, rows: QRow[]): BankQuestion[] {
  const counters: Record<string, number> = {};
  return rows.map(([chapterId, q, a, b, c, d, ans, exp]) => {
    counters[chapterId] = (counters[chapterId] || 0) + 1;
    return {
      questionId: `${chapterId}-q${String(counters[chapterId]).padStart(2, '0')}`,
      subjectId,
      chapterId,
      questionText: q,
      options: [a, b, c, d],
      correctOption: ans,
      explanation: exp
    };
  });
}
