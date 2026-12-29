import type { Cell } from "@snk/github-user-contribution";
import { getBestRoute } from "@snk/solver/getBestRoute";
import { createEmptyGrid, setColor } from "@snk/types/grid";
import type { Color } from "@snk/types/grid";
import type { Point } from "@snk/types/point";
import { createSnakeFromCells, getHeadX, getHeadY } from "@snk/types/snake";
import type { Message } from "./messages";
import { textToPixels } from "./pixels";

const SIZE_CELL = 16;
const STEP_MS = 27;
const HOLD_MS = 5500;
const HEIGHT = 7;
/** how far the snake goes once out of the picture, the longer the more the words stay alone */
const AWAY_STEPS = 14;

const toKey = ({ x, y }: Point) => `${x},${y}`;
const lerp = (k: number, a: number, b: number) => (1 - k) * a + k * b;
const round = (x: number, precision = 1) => +x.toFixed(precision);

/** from the oldest day to the most recent one */
const gradient = [
  [92, 60, 245],
  [226, 45, 140],
  [255, 122, 24],
];
const getColor = (u: number) => {
  const i = u < 0.5 ? 0 : 1;
  const rgb = gradient[i].map((a, n) =>
    Math.round(lerp(u * 2 - i, a, gradient[i + 1][n])),
  );
  return "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
};

/** deterministic, the same contributions always give the same image */
const createRandom = (seed: number) => () =>
  (seed = (seed * 16807) % 2147483647) / 2147483647;

const byDate = (a: Point, b: Point) => a.x - b.x || a.y - b.y;

/**
 * Compute the route of the head, and when each cell is eaten.
 * The words are eaten last, once the snake has left and come back.
 */
export const createRoute = (cells: Point[], words: string) => {
  const width = Math.max(...cells.map((c) => c.x)) + 1;
  const { width: wordsWidth, pixels } = textToPixels(words);
  const x0 = Math.floor((width - 1 - wordsWidth) / 2);
  const wordsKeys = new Set(pixels.map((p) => toKey({ x: p.x + x0, y: p.y })));

  const cellKeys = new Set(cells.map(toKey));
  if (Array.from(wordsKeys).some((key) => !cellKeys.has(key)))
    throw new Error("the words do not fit in the grid");

  const eatAll = (toEat: Point[], snake: Point[]) => {
    const grid = createEmptyGrid(width, HEIGHT);
    for (const { x, y } of toEat) setColor(grid, x, y, 1 as Color);
    return getBestRoute(grid, createSnakeFromCells(snake)).map((s) => ({
      x: getHeadX(s),
      y: getHeadY(s),
    }));
  };

  const route: Point[] = Array.from({ length: 8 }, (_, i) => ({
    x: i - 5,
    y: -1,
  }));
  const goTo = (x: number, y: number) => {
    let p = route[route.length - 1];
    while (p.x !== x || p.y !== y) {
      p =
        p.x !== x
          ? { x: p.x + Math.sign(x - p.x), y: p.y }
          : { x: p.x, y: p.y + Math.sign(y - p.y) };
      route.push(p);
    }
  };
  const getSnake = () => route.slice(-4).reverse();

  route.push(
    ...eatAll(
      cells.filter((c) => !wordsKeys.has(toKey(c))),
      getSnake(),
    ).slice(1),
  );
  const wordsAloneStep = route.length - 1;

  // leave the picture, so the words are left alone, and come back from the other side
  {
    const { x, y } = route[route.length - 1];
    const leftward = x < width / 2;
    const direction = leftward ? 1 : -1;
    const exit = leftward ? -4 : width + 3;
    const entrance = leftward ? width + 3 : -4;
    const hidden = entrance + direction * AWAY_STEPS;

    goTo(x, y > 3 ? HEIGHT : -1);
    goTo(exit, route[route.length - 1].y);
    goTo(exit, HEIGHT + 5);
    goTo(hidden, HEIGHT + 5);
    goTo(hidden, -1);
    goTo(leftward ? width - 3 : 2, -1);
  }
  const wordsEatenStep = route.length;

  route.push(
    ...eatAll(
      cells.filter((c) => wordsKeys.has(toKey(c))),
      getSnake(),
    ).slice(1),
  );

  const eatenAt = new Map<string, number>();
  route.forEach((p, i) => {
    const key = toKey(p);
    if (!cellKeys.has(key) || eatenAt.has(key)) return;
    if (!wordsKeys.has(key) || i >= wordsEatenStep) eatenAt.set(key, i);
  });

  const lastStep = Math.max(...Array.from(eatenAt.values()));

  return {
    route: route.slice(0, lastStep + 1),
    eatenAt,
    wordsKeys,
    wordsAloneStep,
    wordsEatenStep,
  };
};

export const createMessageSvg = (
  cells: Pick<Cell, "x" | "y" | "level">[],
  message: Message,
) => {
  const { route, eatenAt } = createRoute(cells, message.words);
  const width = Math.max(...cells.map((c) => c.x)) + 1;

  const routeMs = (route.length - 1) * STEP_MS;
  const burstMs = routeMs + 350;
  const duration = burstMs + 2600 + HOLD_MS;

  const percent = (ms: number) => round((ms / duration) * 100, 3) + "%";
  const toPx = (x: number) => round((x + 0.5) * SIZE_CELL);
  const translate = (x: number, y: number) => `translate(${x}px,${y}px)`;
  const at = (p: Point) => `transform:${translate(toPx(p.x), toPx(p.y))}`;

  const styles = [
    // same level scale as github. The empty cell is a bit brighter than the background in dark mode, so it can be seen
    ":root{--c0:#ebedf0;--c1:#9be9a8;--c2:#40c463;--c3:#30a14e;--c4:#216e39}",
    "@media(prefers-color-scheme:dark){:root{--c0:#262c36;--c1:#0e4429;--c2:#006d32;--c3:#26a641;--c4:#39d353}}",
    `.a{animation:none ${duration}ms linear infinite}`,
    ".c{width:12px;height:12px;rx:2px}",
    ".r{animation-name:r}",
    ".g{animation-name:g}@keyframes g{0%{opacity:0}2%,100%{opacity:1}}",
    `.h{animation-name:h}@keyframes h{0%,${percent(burstMs)}{opacity:1}${percent(burstMs + 60)},100%{opacity:0}}`,
  ];

  // route, shared by every part of the snake
  {
    const corners = route.flatMap((p, i) => {
      const a = route[i - 1];
      const b = route[i + 1];
      if (!a || !b) return [];
      if (b.x - p.x === p.x - a.x && b.y - p.y === p.y - a.y) return [];
      return [`${percent(i * STEP_MS)}{${at(p)}}`];
    });
    styles.push(
      `@keyframes r{0%{${at(route[0])}}${corners.join("")}${percent(routeMs)},100%{${at(route[route.length - 1])}}}`,
    );
  }

  const grid = cells.map((c, i) => {
    const t = eatenAt.get(toKey(c))! * STEP_MS;
    styles.push(
      `.c${i}{fill:var(--c${c.level});animation-name:c${i}}`,
      `@keyframes c${i}{0%,${percent(t - 15)}{opacity:1}${percent(t)},100%{opacity:0}}`,
    );
    return `<rect class="a c c${i}" x="${c.x * SIZE_CELL + 2}" y="${c.y * SIZE_CELL + 2}"/>`;
  });

  // the body is made of one part for each day with contributions
  const days = cells.filter((c) => c.level > 0).sort(byDate);
  if (days.length === 0) days.push(cells[0]);
  const body = days
    .map((day, i) => ({ i, eatenAt: eatenAt.get(toKey(day))! }))
    .sort((a, b) => a.eatenAt - b.eatenAt);
  const gap = Math.min(0.62, 80 / days.length);
  const getLag = (order: number) => (order + 1.3) * gap * STEP_MS;

  const bodyParts = body.map((part, order) => {
    const birth = Math.min(
      part.eatenAt * STEP_MS + 60 + order * 4,
      burstMs - 90,
    );
    styles.push(
      `.o${order}{animation-name:o${order}}`,
      `@keyframes o${order}{0%,${percent(birth)}{opacity:0}${percent(birth + 40)},${percent(burstMs)}{opacity:1}${percent(burstMs + 1)},100%{opacity:0}}`,
      `.r${order}{animation-delay:-${Math.round(duration - getLag(order))}ms}`,
    );
    const color = getColor(part.i / Math.max(1, days.length - 1));
    return `<g class="a o${order}"><rect class="a r r${order}" x="-6.5" y="-6.5" width="13" height="13" rx="4.5" fill="${color}"/></g>`;
  });

  // then it bursts, and is sorted by date to write the ending
  const { pixelSize, ending } = message;
  const lineHeight = pixelSize * 9.5;
  const y0 =
    (HEIGHT * SIZE_CELL - lineHeight * (ending.length - 1) - 7 * pixelSize) / 2;
  const targets = ending
    .flatMap((line, i) =>
      line.pixels.map(({ x, y }) => ({
        x: (width * SIZE_CELL - line.width * pixelSize) / 2 + x * pixelSize,
        y: y0 + i * lineHeight + y * pixelSize,
      })),
    )
    .map(({ x, y }) => ({ x: x + pixelSize / 2, y: y + pixelSize / 2 }))
    .sort(byDate);

  const getRoutePosition = (step: number) => {
    const s = Math.max(0, Math.min(route.length - 1, step));
    const a = route[Math.floor(s)];
    const b = route[Math.ceil(s)];
    return { x: lerp(s % 1, a.x, b.x), y: lerp(s % 1, a.y, b.y) };
  };
  const orders = new Map(body.map((part, order) => [part.i, order]));
  const random = createRandom(7);
  const count = Math.max(targets.length, days.length);
  const pieceSize = round(pixelSize * 0.84);

  const pieces = Array.from({ length: count }, (_, i) => {
    const u = i / (count - 1);
    const target = targets[Math.floor((i * targets.length) / count)];
    const order = orders.get(Math.floor((i * days.length) / count))!;

    const from = getRoutePosition((burstMs - getLag(order)) / STEP_MS);
    const angle = random() * Math.PI * 2;
    const radius = 25 + random() * 60;
    const rotation = Math.round(random() * 540 - 270);
    const away = translate(
      round(toPx(from.x) + Math.cos(angle) * radius * 1.6),
      round(
        Math.max(-34, Math.min(146, toPx(from.y) + Math.sin(angle) * radius)),
      ),
    );
    const end = `transform:${translate(round(target.x), round(target.y))}`;

    const awayMs = burstMs + 520;
    const leaveMs = awayMs + 200 + u * 1100;

    styles.push(
      `.f${i}{animation-name:f${i}}`,
      `@keyframes f${i}{` +
        `0%,${percent(burstMs)}{opacity:0;${at(from)}}` +
        `${percent(burstMs + 1)}{opacity:1;${at(from)};animation-timing-function:cubic-bezier(.1,.8,.3,1)}` +
        `${percent(awayMs)}{opacity:1;transform:${away} rotate(${rotation}deg)}` +
        `${percent(leaveMs)}{opacity:1;transform:${away} rotate(${rotation + 20}deg);animation-timing-function:cubic-bezier(.5,0,.2,1.2)}` +
        `${percent(leaveMs + 620)},${percent(duration - 500)}{opacity:1;${end}}` +
        `100%{opacity:0;${end}}}`,
    );
    return `<rect class="a f${i}" x="${-pieceSize / 2}" y="${-pieceSize / 2}" width="${pieceSize}" height="${pieceSize}" rx="${round(pieceSize / 4.5)}" fill="${getColor(u)}"/>`;
  });

  const viewWidth = (width + 3) * SIZE_CELL;

  return [
    `<svg viewBox="-24 -44 ${viewWidth} 200" width="${viewWidth}" height="200" xmlns="http://www.w3.org/2000/svg">`,
    "<desc>Generated with https://github.com/Platane/snk</desc>",
    `<style>${styles.join("")}</style>`,
    `<g class="a g">${grid.join("")}</g>`,
    ...bodyParts.reverse(),
    `<g class="a h"><rect class="a r" x="-8.5" y="-8.5" width="17" height="17" rx="5.5" fill="${getColor(0)}"/></g>`,
    ...pieces,
    "</svg>",
  ].join("");
};
