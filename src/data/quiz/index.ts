import type { QuizQuestion } from '../../types/anatomy';
import upperLimb from './upper-limb.json';
import leftHand from './left-hand.json';
import lowerLimbs from './lower-limbs.json';
import leftKnee from './left-knee.json';
import leftFoot from './left-foot.json';
import headNeck from './head-neck.json';
import brain from './brain.json';
import thorax from './thorax.json';
import abdomenPelvis from './abdomen-pelvis.json';
import pelvisPerineum from './pelvis-perineum.json';
import backSpine from './back-spine.json';

/** Questions written as data, one file per region, after the ones built in quizEngine.ts */
export const QUIZ_DATA_FILES: Record<string, unknown[]> = {
  'upper-limb': upperLimb,
  'left-hand': leftHand,
  'lower-limbs': lowerLimbs,
  'left-knee': leftKnee,
  'left-foot': leftFoot,
  'head-neck': headNeck,
  brain,
  thorax,
  'abdomen-pelvis': abdomenPelvis,
  'pelvis-perineum': pelvisPerineum,
  'back-spine': backSpine,
};

export const DATA_QUIZ_QUESTIONS: QuizQuestion[] = Object.values(QUIZ_DATA_FILES).flat() as QuizQuestion[];
