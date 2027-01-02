import type { Place } from "./activity.ts";

export const tile = 16;

export const smallest = { columns: 18, rows: 11 } as const;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Spot extends Point {
  readonly face: "up" | "down";
}

export interface Block {
  readonly kind: "pantry" | "board" | "sink" | "door" | "stove" | "prep" | "pass";
  readonly column: number;
  readonly row: number;
  readonly width: number;
  readonly height: number;
}

export interface Room {
  readonly columns: number;
  readonly rows: number;
  readonly blocks: ReadonlyArray<Block>;
  readonly spots: Readonly<Record<Place, ReadonlyArray<Spot>>>;
  /** Where finished dishes wait, from the right. */
  readonly dishes: ReadonlyArray<Point>;
  readonly entrance: Spot;
}

const spotsAlong = ({ column, width }: Block, row: number, face: Spot["face"]): Spot[] =>
  Array.from({ length: Math.floor(width / 2) }, (_, index) => ({
    x: (column + 1 + index * 2) * tile,
    y: (row + 1) * tile - 2,
    face,
  }));

/** The kitchen fills the space it gets: a larger page has more stoves, not larger empty floors. */
export function roomOf(columns: number, rows: number): Room {
  const extra = Math.floor((columns - smallest.columns) / 2);
  const wall = (kind: Block["kind"], column: number, width: number): Block => ({
    kind,
    column,
    row: 0,
    width,
    height: 3,
  });

  const pantryWidth = 6 + Math.floor(extra / 2) * 2;
  const boardAt = 1 + pantryWidth + Math.ceil(extra / 4) + 0.5;
  const pantry = wall("pantry", 1, pantryWidth);
  const board = wall("board", boardAt, 4);
  const door = wall("door", columns - 3, 2);
  const sink = wall("sink", Math.round((boardAt + 4 + columns - 3) / 2) - 1, 2);

  const lines = Math.max(1, Math.floor((rows - 8) / 4));
  const spare = rows - 7 - lines * 4;
  const middle = columns / 2;
  const islandWidth = Math.floor((middle - 3) / 2) * 2;

  const islands = Array.from({ length: lines }, (_, line) => {
    const row = 5 + Math.ceil(spare / 2) + line * 4;
    const island = (kind: "stove" | "prep", column: number): Block => ({
      kind,
      column,
      row,
      width: islandWidth,
      height: 2,
    });

    return [
      island("stove", Math.floor(middle - 1 - islandWidth)),
      island("prep", Math.ceil(middle + 1)),
    ];
  }).flat();

  const pass: Block = { kind: "pass", column: 1, row: rows - 2, width: columns - 2, height: 2 };
  const along = spotsAlong(pass, rows - 3, "down");
  const waiting = Math.ceil(along.length / 2);
  const standing = (kind: Block["kind"]) =>
    islands
      .filter((block) => block.kind === kind)
      .flatMap((block) => spotsAlong(block, block.row - 1, "down"));

  return {
    columns,
    rows,
    blocks: [pantry, board, sink, door, ...islands, pass],
    spots: {
      pantry: spotsAlong(pantry, 3, "up"),
      board: spotsAlong(board, 3, "up"),
      sink: spotsAlong(sink, 3, "up"),
      door: spotsAlong(door, 3, "up"),
      stove: standing("stove"),
      prep: standing("prep"),
      pass: along.slice(0, waiting),
    },
    dishes: along
      .slice(waiting)
      .reverse()
      .map(({ x }) => ({ x, y: (rows - 2) * tile + 10 })),
    entrance: { x: (columns - 2) * tile, y: 3 * tile + 6, face: "down" },
  };
}

const cellOf = (at: number) => Math.floor(at / tile);

/** The shortest way between two points around the furniture, without the starting point. */
export function pathBetween(room: Room, from: Point, to: Point): ReadonlyArray<Point> {
  const { columns, rows, blocks } = room;
  const blocked = new Set(
    blocks.flatMap(({ column, row, width, height }) =>
      Array.from({ length: Math.ceil(column + width) - Math.floor(column) }, (_, x) =>
        Array.from({ length: height }, (_, y) => (row + y) * columns + Math.floor(column) + x),
      ).flat(),
    ),
  );
  const start = Math.max(3, cellOf(from.y)) * columns + cellOf(from.x);
  const goal = cellOf(to.y) * columns + cellOf(to.x);
  const cameFrom = new Map([[start, start]]);
  const queue = [start];

  for (const cell of queue) {
    if (cell === goal) break;
    const column = cell % columns;

    for (const next of [
      column > 0 ? cell - 1 : -1,
      column < columns - 1 ? cell + 1 : -1,
      cell - columns,
      cell + columns,
    ]) {
      if (next < 3 * columns || next >= rows * columns) continue;
      if (blocked.has(next) || cameFrom.has(next)) continue;
      cameFrom.set(next, cell);
      queue.push(next);
    }
  }

  const path: Point[] = [{ x: to.x, y: to.y }];

  if (!cameFrom.has(goal)) return path;

  for (let cell = cameFrom.get(goal)!; cell !== start; cell = cameFrom.get(cell)!)
    path.unshift({
      x: ((cell % columns) + 0.5) * tile,
      y: (Math.floor(cell / columns) + 1) * tile - 2,
    });

  return path;
}
