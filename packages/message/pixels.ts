import type { Point } from "@snk/types/point";

/** 7px high letters, as tall as a week */
const letters: Record<string, string> = {
  A: "0110 1001 1001 1111 1001 1001 1001",
  E: "1111 1000 1000 1110 1000 1000 1111",
  H: "1001 1001 1001 1111 1001 1001 1001",
  I: "1 1 1 1 1 1 1",
  K: "1001 1010 1100 1000 1100 1010 1001",
  M: "10001 11011 10101 10001 10001 10001 10001",
  N: "1001 1101 1101 1011 1011 1001 1001",
  O: "0110 1001 1001 1001 1001 1001 0110",
  R: "1110 1001 1001 1110 1010 1001 1001",
  S: "0111 1000 1000 0110 0001 0001 1110",
  U: "1001 1001 1001 1001 1001 1001 0110",
  Y: "10001 10001 01010 00100 00100 00100 00100",
};

/** list the pixels of a text written with the 7px high letters */
export const textToPixels = (text: string) => {
  const pixels: Point[] = [];
  let x0 = 0;
  for (const char of text) {
    if (char === " ") {
      x0 += 2;
      continue;
    }
    const rows = letters[char]?.split(" ");
    if (!rows) throw new Error(`no glyph for "${char}"`);
    rows.forEach((row, y) =>
      Array.from(row).forEach((bit, x) => {
        if (bit === "1") pixels.push({ x: x0 + x, y });
      }),
    );
    x0 += rows[0].length + 1;
  }
  return { width: x0 - 1, pixels };
};

/** list the pixels of a drawing where # is a filled pixel */
export const drawingToPixels = (rows: string[]) => ({
  width: rows[0].length,
  pixels: rows.flatMap((row, y) =>
    Array.from(row).flatMap((c, x) => (c === "#" ? [{ x, y }] : [])),
  ),
});
