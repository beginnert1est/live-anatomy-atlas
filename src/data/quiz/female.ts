import type { QuizQuestion } from '../../types/anatomy';

type Edit = Partial<
  Pick<QuizQuestion, 'prompt' | 'clinicalContext' | 'explanation' | 'choices' | 'markedIds' | 'targetIds' | 'highlightIds'>
>;

/**
 * Wording for the female body. Each tests the same point as the male question. An approval covers only the wording that was
 * approved, so these count as drafts until they are reviewed.
 */
export const FEMALE_EDITS: Record<string, Edit> = {
  'abd-f-genitofemoral': {
    prompt:
      'Tap the nerve (L1, L2) that emerges on the anterior surface of psoas and whose genital branch runs with the round ligament of the uterus.',
    explanation:
      'The genitofemoral nerve pierces psoas and runs down on its front. Its genital branch enters the deep inguinal ring and runs with the round ligament to the skin of the mons pubis and labium majus; its femoral branch supplies skin over the femoral triangle.',
  },
  'abd-l-inguinal-nodes-anal': {
    choices: [
      { id: 'anal-canal', label: 'Anal canal below the pectinate line', correct: true },
      { id: 'bladder', label: 'Bladder', correct: false },
      { id: 'ovary', label: 'Ovary', correct: false },
      { id: 'rectum', label: 'Rectum', correct: false },
    ],
    highlightIds: ['inguinal-nodes', 'anal-canal', 'rectum'],
    explanation:
      'Superficial inguinal nodes drain the lower limb, the skin of the lower abdominal wall, the perineum and the anal canal below the pectinate line. The ovary drains to para-aortic nodes at about L1 to L2, the rectum mainly along the superior rectal vessels to inferior mesenteric nodes, and the bladder mainly to external and internal iliac nodes.',
  },
  'clin-lichtenstein-nerve': {
    clinicalContext:
      'Three months after an open Lichtenstein inguinal hernia repair, a 45-year-old woman reports persistent burning pain and numbness radiating to the front of the labium majus and upper medial thigh. At re-exploration the trapped nerve lies in front of the round ligament, and it entered the canal through internal oblique rather than the deep ring.',
    explanation:
      'The ilioinguinal nerve (L1) runs with the round ligament of the uterus through the superficial inguinal ring and supplies the mons pubis, the front of the labium majus and the upper medial thigh. It is often injured in open inguinal hernia repair. The iliohypogastric nerve supplies suprapubic skin, the genital branch of the genitofemoral nerve enters through the deep ring, and the lateral cutaneous nerve of thigh supplies the lateral thigh. The skin areas of the ilioinguinal and genitofemoral nerves overlap and vary, so the course of the nerve settles it.',
  },
  'pp-n-levator-ani': {
    highlightIds: ['levator-ani', 'levator-ani-arch'],
    explanation:
      'Levator ani. With coccygeus it forms the pelvic diaphragm, which supports the pelvic viscera. In this model the part labelled levator ani shows the pubovisceral muscle and iliococcygeus. Puborectalis, its third part, is labelled separately.',
  },
  'pp-l-sacrospinous-coccygeus': {
    targetIds: ['sacrospinous-ligament'],
    highlightIds: ['sacrospinous-ligament', 'coccygeus'],
    explanation:
      'Coccygeus runs from the ischial spine to the sacrum and coccyx on the pelvic face of the sacrospinous ligament, which is thought to be its degenerate part.',
  },
  'pp-l-vas-ureter': {
    prompt: 'Which artery crosses above and in front of the highlighted ureter, beside the cervix?',
    markedIds: ['ureter'],
    targetIds: ['ureter'],
    choices: [
      { id: 'obturator', label: 'Obturator artery', correct: false },
      { id: 'ovarian', label: 'Ovarian artery', correct: false },
      { id: 'superior-rectal', label: 'Superior rectal artery', correct: false },
      { id: 'uterine', label: 'Uterine artery', correct: true },
    ],
    highlightIds: ['ureter', 'urinary-bladder'],
    explanation:
      'The uterine artery crosses above and in front of the ureter beside the cervix, so the ureter passes under it and can be injured when the artery is tied during hysterectomy. The ovarian vessels cross the ureter higher up, near the pelvic brim.',
  },
  'pp-l-detrusor': {
    highlightIds: ['urinary-bladder', 'pudendal-nerve'],
    explanation:
      'Parasympathetic fibres in the pelvic splanchnic nerves contract the detrusor. Sympathetic fibres relax it, and the pudendal nerve supplies the external urethral sphincter.',
  },
};

/** The questions that suit the female body. `isShown` says whether a structure has any part in it. */
export function forFemaleBody(questions: QuizQuestion[], isShown: (id: string) => boolean): QuizQuestion[] {
  return questions
    .map((q) => {
      const edit = FEMALE_EDITS[q.id];
      // Its own id, so that reviewing her wording leaves the review of the male wording alone
      return edit ? { ...q, ...edit, id: `${q.id}-female` } : q;
    })
    .filter((q) => [...q.targetIds, ...(q.markedIds ?? [])].every(isShown));
}
