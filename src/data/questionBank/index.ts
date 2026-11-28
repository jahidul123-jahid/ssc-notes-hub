import { BankQuestion, expandRows } from './types';
import { PHYSICS_ROWS } from './physics';
import { CHEMISTRY_ROWS } from './chemistry';
import { BIOLOGY_ROWS } from './biology';
import { BGS_ROWS } from './bgs';
import { GENERAL_MATH_ROWS, ICT_ROWS } from './math_ict';

export type { BankQuestion } from './types';

// Verified, chapter-specific MCQ bank. Every question belongs to exactly
// one subject and one chapter. No auto-generated filler questions.
export const QUESTION_BANK: BankQuestion[] = [
  ...expandRows('physics', PHYSICS_ROWS),
  ...expandRows('chemistry', CHEMISTRY_ROWS),
  ...expandRows('biology', BIOLOGY_ROWS),
  ...expandRows('bgs', BGS_ROWS),
  ...expandRows('general-math', GENERAL_MATH_ROWS),
  ...expandRows('ict', ICT_ROWS)
];
