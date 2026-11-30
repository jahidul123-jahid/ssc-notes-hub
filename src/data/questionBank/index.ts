import { BankQuestion, expandRows } from './types';
import { PHYSICS_ROWS } from './physics';
import { PHYSICS_MORE_A } from './physics_more_a';
import { PHYSICS_MORE_B } from './physics_more_b';
import { PHYSICS_MORE_C } from './physics_more_c';
import { CHEMISTRY_ROWS } from './chemistry';
import { CHEMISTRY_MORE_A } from './chemistry_more_a';
import { CHEMISTRY_MORE_B } from './chemistry_more_b';
import { BIOLOGY_ROWS } from './biology';
import { BIOLOGY_MORE_A } from './biology_more_a';
import { BIOLOGY_MORE_B } from './biology_more_b';
import { BGS_ROWS } from './bgs';
import { GENERAL_MATH_ROWS, ICT_ROWS } from './math_ict';

export type { BankQuestion } from './types';

// Verified, chapter-specific MCQ bank. Every question belongs to exactly
// one subject and one chapter. No auto-generated filler questions.
export const QUESTION_BANK: BankQuestion[] = [
  ...expandRows('physics', [...PHYSICS_ROWS, ...PHYSICS_MORE_A, ...PHYSICS_MORE_B, ...PHYSICS_MORE_C]),
  ...expandRows('chemistry', [...CHEMISTRY_ROWS, ...CHEMISTRY_MORE_A, ...CHEMISTRY_MORE_B]),
  ...expandRows('biology', [...BIOLOGY_ROWS, ...BIOLOGY_MORE_A, ...BIOLOGY_MORE_B]),
  ...expandRows('bgs', BGS_ROWS),
  ...expandRows('general-math', GENERAL_MATH_ROWS),
  ...expandRows('ict', ICT_ROWS)
];
