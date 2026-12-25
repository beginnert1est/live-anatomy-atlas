import maleLevels from './spineLevels.json';
import femaleLevels from './spineLevels-female.json';
import { IS_FEMALE } from '../data/body';

/** Name, lower and upper edge in metres of each vertebral body on the model, feet first. */
const LEVELS = (IS_FEMALE ? femaleLevels : maleLevels) as Array<[string, number, number]>;

/** Vertebra, or disc between two, that an axial slice of the model passes through. */
export function getSpineLevel(position: number): string {
  const next = LEVELS.findIndex(([, , top]) => position <= top);
  if (next < 0) return '';
  const [name, bottom] = LEVELS[next];
  if (position >= bottom) return name;
  if (next === 0) return '';
  const below = LEVELS[next - 1][0];
  return `${name}/${below === 'sacrum' ? 'S1' : below}`;
}

/** Level as written above a picture. */
export function levelCaption(level: string): string {
  if (!level) return '';
  return level === 'sacrum' ? ', sacrum' : `, about ${level}`;
}

/**
 * Levels a structure covers, from the top down, such as T12–L3. Empty when an end has no level, or
 * when the slice being looked at is at one of those levels, as then the range would not explain why
 * the structure is missing from it.
 */
export function levelRange(top: string, bottom: string, current: string): string {
  const order = LEVELS.map(([name]) => name).reverse();
  const at = (level: string, part: number) =>
    order.indexOf((level.split('/')[part] ?? level).replace('S1', 'sacrum'));
  // A structure starting at a disc begins with the vertebra below it, and one ending there with the one above
  const from = at(top, 1);
  const to = at(bottom, 0);
  if (from < 0 || to < 0) return '';
  if (from > to) return top === current ? '' : top;
  const here = [at(current, 0), at(current, 1)];
  if (here.some((i) => i >= from && i <= to)) return '';
  return from === to ? order[from] : `${order[from]}\u2013${order[to]}`;
}
