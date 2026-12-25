export interface Sprite {
  readonly width: number;
  readonly height: number;
  readonly url: string;
}

export type Paint = (x: number, y: number, width: number, height: number, color: string) => void;

export function sprite(width: number, height: number, draw: (paint: Paint) => void): Sprite {
  const cells: string[] = [];

  draw((x, y, w, h, color) => {
    cells.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`);
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${cells.join("")}</svg>`;

  return { width, height, url: `data:image/svg+xml,${encodeURIComponent(svg)}` };
}

/** Draws one pixel per character; a space is transparent. */
export const grid = (palette: Readonly<Record<string, string>>, ...rows: ReadonlyArray<string>) =>
  sprite(Math.max(...rows.map((row) => row.length)), rows.length, (paint) => {
    for (const [y, row] of rows.entries())
      for (const run of row.matchAll(/(\S)\1*/g)) {
        const color = palette[run[0][0]!];

        if (color) paint(run.index, y, run[0].length, 1, color);
      }
  });
