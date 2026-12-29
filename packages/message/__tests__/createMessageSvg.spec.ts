import { describe, expect, it } from "bun:test";
import { createMessageSvg, createRoute } from "../createMessageSvg";
import { messages } from "../messages";

/** calendar as github gives it: the first and last weeks can be incomplete */
const createCells = (width: number, firstDay: number, lastDay: number) =>
  Array.from({ length: width * 7 }, (_, i) => ({
    x: Math.floor(i / 7),
    y: i % 7,
    level: (i * 7919) % 5,
  })).filter(
    ({ x, y }) => (x > 0 || y >= firstDay) && (x < width - 1 || y <= lastDay),
  );

const days = [0, 1, 2, 3, 4, 5, 6];

for (const [name, message] of Object.entries(messages))
  describe(name, () => {
    for (const lastDay of days)
      it(`should leave the words alone, then eat them (last day ${lastDay})`, () => {
        for (const [width, firstDay] of [
          [53, 0],
          [53, lastDay],
          [54, 6],
        ]) {
          const cells = createCells(width, firstDay, lastDay);
          const r = createRoute(cells, message.words);

          expect(r.eatenAt.size).toBe(cells.length);

          for (const [key, step] of Array.from(r.eatenAt))
            if (r.wordsKeys.has(key))
              expect(step).toBeGreaterThanOrEqual(r.wordsEatenStep);
            else expect(step).toBeLessThanOrEqual(r.wordsAloneStep);

          for (let i = 1; i < r.route.length; i++) {
            const [a, b] = [r.route[i - 1], r.route[i]];
            expect(Math.abs(a.x - b.x) + Math.abs(a.y - b.y)).toBe(1);
          }
        }
      });

    it("should create a svg whatever the activity", () => {
      for (const level of [
        () => 0,
        (i: number) => (i === 100 ? 1 : 0),
        () => 4,
      ]) {
        const cells = createCells(53, 0, 2).map((c, i) => ({
          ...c,
          level: level(i),
        }));
        const svg = createMessageSvg(cells, message);
        expect(svg).toStartWith("<svg ");
        expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
  });
