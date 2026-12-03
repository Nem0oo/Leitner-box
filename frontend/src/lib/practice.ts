/**
 * Free practice queue: every card of a deck in random order, outside the
 * schedule. Answers are never recorded: a known card leaves the session, a
 * missed one goes back to its end.
 */

export interface PracticeQueue<T> {
  /** Cards left, the first one is on screen. */
  cards: T[];
  /** Number of showings so far, to tell apart two showings of the same card. */
  shown: number;
}

export function createPractice<T>(cards: T[], random: () => number = Math.random): PracticeQueue<T> {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return { cards: shuffled, shown: 1 };
}

export function answerPractice<T>(q: PracticeQueue<T>, knew: boolean): PracticeQueue<T> {
  const [current, ...rest] = q.cards;
  if (current === undefined) return q;
  return { cards: knew ? rest : [...rest, current], shown: q.shown + 1 };
}
