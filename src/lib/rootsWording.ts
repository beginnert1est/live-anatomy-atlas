import type { AnatomyStructureRecord } from '../types/anatomy';

/**
 * How a muscle's nerve roots are written next to its nerve.
 *
 * A muscle often takes only some of its nerve's roots: biceps gets C5 and C6 from the
 * musculocutaneous nerve, which as a whole is C5–C7. Writing "(C5, C6)" straight after the
 * nerve's name reads as the nerve's own roots, and then disagrees with the nerve map. So both
 * are shown: "Musculocutaneous nerve (C5–C7), C5, C6 to this muscle".
 */

const SEGMENTS = [
  ...Array.from({ length: 8 }, (_, i) => `C${i + 1}`),
  ...Array.from({ length: 12 }, (_, i) => `T${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `L${i + 1}`),
  ...Array.from({ length: 5 }, (_, i) => `S${i + 1}`),
];
const order = (s: string) => SEGMENTS.indexOf(s);

/** "C5–C7" for three or more in a row, otherwise "C5, C6". */
export function formatRoots(roots: readonly string[]): string {
  const known = roots.filter((r) => order(r) >= 0);
  if (known.length !== roots.length || known.length < 3) return roots.join(', ');
  const contiguous = known.every((r, i) => i === 0 || order(r) === order(known[i - 1]) + 1);
  return contiguous ? `${known[0]}–${known[known.length - 1]}` : roots.join(', ');
}

/**
 * The nerve's own roots, read from the start of its "roots" detail
 * ("C5, C6, C7 — terminal branch…", "C5–T1 — …", "L2, L3, L4 (posterior divisions…)").
 */
export function nerveRoots(nerve: Pick<AnatomyStructureRecord, 'details'> | null | undefined): string[] | null {
  const text = nerve?.details?.find((d) => d.field === 'roots')?.text;
  if (!text) return null;
  const lead = text.split(/\s[—(;]|;|\(/)[0];
  if (/[a-z]{3,}/.test(lead)) return null; // a sentence, not a list of roots
  const range = lead.match(/\b([CTLS]\d{1,2})\s*[–-]\s*([CTLS]\d{1,2})\b/);
  if (range) {
    const a = order(range[1]);
    const b = order(range[2]);
    return a >= 0 && b > a ? SEGMENTS.slice(a, b + 1) : null;
  }
  const list = lead.match(/\b[CTLS]\d{1,2}\b/g);
  return list && list.every((r) => order(r) >= 0) ? list : null;
}

const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((r, i) => r === b[i]);

/**
 * The two parts: the nerve's own roots ("C5–C7"), and the muscle's when they are fewer
 * ("C5, C6"). Either may be null.
 */
export function rootsParts(
  nerve: Pick<AnatomyStructureRecord, 'details'> | null | undefined,
  muscleRoots: readonly string[] | undefined,
): { nerve: string | null; muscle: string | null } {
  const whole = nerveRoots(nerve);
  const mine = muscleRoots && muscleRoots.length > 0 ? muscleRoots : null;
  return {
    nerve: whole ? formatRoots(whole) : null,
    muscle: mine && !(whole && same(whole, mine)) ? mine.join(', ') : null,
  };
}

/**
 * The words after the nerve's name: " (C5–C7), C5, C6 to this muscle", " (C5, C6)" when the
 * muscle takes all of them, ", C5, C6 to this muscle" when the nerve's roots are not known,
 * or "" when neither is.
 */
export function rootsAfterNerve(
  nerve: Pick<AnatomyStructureRecord, 'details'> | null | undefined,
  muscleRoots: readonly string[] | undefined,
): string {
  const p = rootsParts(nerve, muscleRoots);
  return (p.nerve ? ` (${p.nerve})` : '') + (p.muscle ? `, ${p.muscle} to this muscle` : '');
}
