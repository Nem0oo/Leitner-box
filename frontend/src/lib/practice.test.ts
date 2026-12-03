import { describe, expect, it } from "vitest";
import { answerPractice, createPractice } from "./practice";

const a = { id: 1 };
const b = { id: 2 };
const c = { id: 3 };

describe("free practice queue", () => {
  it("serves every card once, then ends", () => {
    let q = createPractice([a, b], () => 0.99);
    expect(q.cards).toEqual([a, b]);
    q = answerPractice(q, true);
    expect(q.cards).toEqual([b]);
    q = answerPractice(q, true);
    expect(q.cards).toEqual([]);
  });

  it("sends a missed card to the end of the session", () => {
    let q = createPractice([a, b, c], () => 0.99);
    q = answerPractice(q, false);
    expect(q.cards).toEqual([b, c, a]);
  });

  it("shows a missed card again when it is the last one left", () => {
    let q = createPractice([a], () => 0.99);
    q = answerPractice(q, false);
    expect(q.cards).toEqual([a]);
    expect(q.shown).toBe(2);
  });

  it("shuffles the cards", () => {
    expect(createPractice([a, b, c], () => 0).cards).toEqual([b, c, a]);
  });
});
