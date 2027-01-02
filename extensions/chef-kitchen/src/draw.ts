import type { Cook, Dish } from "./cooks.ts";
import { lookOf, widthAt } from "./looks.ts";
import { type Block, type Point, type Room, tile } from "./room.ts";

type Canvas = CanvasRenderingContext2D;

const ink = "#2c2230";
const scarf = "#c2413a";
const wood = { light: "#e0a868", top: "#cd9152", side: "#99602f", dark: "#6e4122" } as const;
const steel = { light: "#dfe6ea", top: "#b8c4cc", side: "#87949f", dark: "#54606b" } as const;

const box = (c: Canvas, x: number, y: number, width: number, height: number, color: string) => {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), width, height);
};

const framed = (c: Canvas, x: number, y: number, width: number, height: number, color: string) => {
  box(c, x, y, width, height, ink);
  box(c, x + 1, y + 1, width - 2, height - 2, color);
};

function shade(color: string, by: number): string {
  const parts = [1, 3, 5].map((from) => {
    const value = Number.parseInt(color.slice(from, from + 2), 16);
    const target = by > 0 ? 255 : 20;

    return Math.round(value + (target - value) * Math.abs(by));
  });

  return `rgb(${parts.join(" ")})`;
}

const surface = (width: number, height: number): Canvas => {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  return canvas.getContext("2d")!;
};

const cookWidth = 26;
const cookHeight = 36;

type Pose = "stand" | "breathe" | "left" | "right" | "work" | "work-up" | "call";

const cookSprites = new Map<string, HTMLCanvasElement>();

function outlined(source: Canvas): HTMLCanvasElement {
  const { width, height } = source.canvas;
  const result = surface(width, height);
  const silhouette = surface(width, height);

  silhouette.drawImage(source.canvas, 0, 0);
  silhouette.globalCompositeOperation = "source-in";
  box(silhouette, 0, 0, width, height, ink);

  for (const [x, y] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const)
    result.drawImage(silhouette.canvas, x, y);
  result.drawImage(source.canvas, 0, 0);

  return result.canvas;
}

function cookSprite(avatar: string, helper: boolean, face: Cook["face"], pose: Pose) {
  const key = [avatar, helper, face, pose].join(" ");
  const known = cookSprites.get(key);

  if (known) return known;
  const c = surface(cookWidth, cookHeight);
  const { shape, color } = lookOf(avatar);
  const side = face === "right" ? 1 : face === "left" ? -1 : 0;
  const middle = 13;
  const feet = 34;
  const bodyHeight = helper ? 7 : 9;
  const lift = pose === "breathe" ? 1 : 0;
  const waist = feet - 4;
  const neck = waist - bodyHeight + lift;
  const headHeight = helper ? 10 : 11;
  const chin = neck + 1;
  const headTop = chin - headHeight;
  const half = helper ? 6 : 7;

  const legs = helper ? "#5b6b86" : "#4a4458";
  box(c, middle - 4, waist, 3, pose === "left" ? 2 : 4, legs);
  box(c, middle + 1, waist, 3, pose === "right" ? 2 : 4, legs);

  const jacket = helper ? "#cfe0ea" : "#faf6ee";
  const fold = helper ? "#a5bccb" : "#dcd3c6";
  const wide = side === 0 ? 6 : 5;
  box(c, middle - wide, neck, wide * 2, waist - neck, jacket);
  box(c, middle - wide, waist - 1, wide * 2, 1, fold);
  box(c, middle + wide - 2, neck, 2, waist - neck, fold);

  if (face === "up") {
    box(c, middle - 1, neck + 3, 2, waist - neck - 3, fold);
    box(c, middle - wide, waist - 3, wide * 2, 1, shade(color, -0.25));
  } else {
    const front = middle + side * 2;

    if (!helper)
      for (let y = neck + 3; y < waist - 1; y += 2) {
        box(c, front - 2, y, 1, 1, "#6d6275");
        box(c, front + 1, y, 1, 1, "#6d6275");
      }

    box(c, front - 3, neck, 6, 2, scarf);
    box(c, front - 1, neck + 2, 2, 1, scarf);
  }

  const hand = shade(color, 0.12);
  const arm = (x: number, y: number, height: number, handAt: "top" | "bottom") => {
    box(c, x, y, 3, height, jacket);
    box(c, x, handAt === "top" ? y - 1 : y + height - 1, 3, 2, hand);
  };

  if (pose === "work" || pose === "work-up") {
    const up = pose === "work-up" ? -2 : 0;

    if (face === "up") {
      arm(middle - 8, neck - 3 + up, 6, "top");
      arm(middle + 5, neck - 3 - up, 6, "top");
    } else {
      arm(middle - 6, neck + 2, 5 + up / 2, "bottom");
      arm(middle + 3, neck + 2 + up, 5, "bottom");
    }
  } else if (pose === "call") {
    arm(middle - 8, neck + 1, 5, "bottom");
    arm(middle + 6, neck - 5, 7, "top");
  } else if (side !== 0) {
    arm(middle - 1 + (pose === "left" ? 2 : pose === "right" ? -2 : 0), neck + 2, 5, "bottom");
  } else {
    arm(middle - 8, neck + 1 + (pose === "left" ? 1 : 0), 5, "bottom");
    arm(middle + 5, neck + 1 + (pose === "right" ? 1 : 0), 5, "bottom");
  }

  for (let y = 0; y < headHeight; y++) {
    const reach = Math.max(2, Math.round(widthAt(shape, (y + 0.5) / headHeight) * half));

    box(c, middle - reach, headTop + y, reach * 2, 1, color);
    box(c, middle + reach - 2, headTop + y, 2, 1, shade(color, -0.18));

    if (y === headHeight - 1) box(c, middle - reach, headTop + y, reach * 2, 1, shade(color, -0.18));
    if (y > 1 && y < 5) box(c, middle - reach + 1, headTop + y, 1, 1, shade(color, 0.35));
  }

  if (face !== "up") {
    const look = middle + side * 3;
    const eye = headTop + Math.round(headHeight * 0.45);

    box(c, look - 3, eye, 2, pose === "breathe" ? 2 : 3, "#1c1917");
    box(c, look + 1, eye, 2, pose === "breathe" ? 2 : 3, "#1c1917");
  }

  if (helper) {
    box(c, middle - 5, headTop - 2, 10, 4, "#f1ece2");
    box(c, middle - 5, headTop + 1, 10, 1, shade(color, -0.25));
    box(c, middle - 3, headTop - 3, 6, 1, "#f1ece2");
  } else {
    box(c, middle - 5, headTop - 2, 10, 4, "#e6dfd3");
    box(c, middle - 7, headTop - 8, 14, 5, "#fffdf8");
    box(c, middle - 5, headTop - 10, 10, 8, "#fffdf8");
    box(c, middle + 4, headTop - 8, 3, 5, "#e6dfd3");
    box(c, middle - 2, headTop - 6, 1, 4, "#e6dfd3");
    box(c, middle + 2, headTop - 5, 1, 3, "#e6dfd3");
    box(c, middle - 5, headTop - 2, 10, 1, "#cfc6b8");
  }

  const sprite = outlined(c);
  cookSprites.set(key, sprite);

  return sprite;
}

function poseOf(cook: Cook, time: number): Pose {
  const beat = time + cook.key.length * 0.13 + cook.x * 0.01;

  if (cook.path.length > 0) return Math.floor(beat * 7) % 2 === 0 ? "left" : "right";
  if (cook.figure.state === "waiting" && !cook.figure.helper)
    return beat % 1.6 < 0.9 ? "call" : "stand";
  if (cook.figure.short === "Thinking") return beat % 1.4 < 0.7 ? "stand" : "breathe";

  return Math.floor(beat * (cook.place === "prep" ? 6 : 3)) % 2 === 0 ? "work" : "work-up";
}

function drawCook(c: Canvas, cook: Cook, time: number) {
  const x = Math.round(cook.x);
  const y = Math.round(cook.y);

  c.fillStyle = "rgb(44 34 48 / 0.22)";
  c.fillRect(x - 7, y - 1, 14, 3);
  c.fillRect(x - 5, y - 2, 10, 5);
  c.drawImage(
    cookSprite(cook.figure.avatar, cook.figure.helper, cook.face, poseOf(cook, time)),
    x - cookWidth / 2,
    y - cookHeight + 2,
  );
}

const vegetables = ["#e2523f", "#6cab3c", "#f0962e", "#a35bb0", "#f2cf4a"] as const;

const jar = (c: Canvas, x: number, y: number, index: number) => {
  const color = vegetables[index % vegetables.length]!;

  if (index % 4 === 3) {
    framed(c, x, y - 7, 8, 7, "#d7b98a");
    box(c, x + 3, y - 6, 2, 5, "#b8925c");

    return;
  }

  framed(c, x + 1, y - 8, 6, 8, color);
  box(c, x + 2, y - 7, 1, 5, shade(color, 0.5));
  box(c, x + 2, y - 9, 4, 1, ink);
};

function drawPantry(c: Canvas, { column, width }: Block) {
  const x = column * tile;
  const right = x + width * tile;

  framed(c, x, 3, 30, 44, "#cfe3e6");
  box(c, x + 1, 4, 28, 2, "#f0fafa");
  box(c, x + 25, 6, 4, 40, "#a9c5ca");
  box(c, x + 1, 19, 28, 1, ink);
  box(c, x + 4, 10, 2, 6, ink);
  box(c, x + 4, 23, 2, 9, ink);
  box(c, x + 13, 25, 5, 5, "#f2cf4a");
  box(c, x + 19, 32, 4, 4, "#e2795f");

  framed(c, x + 32, 2, right - x - 32, 45, wood.side);
  box(c, x + 34, 5, right - x - 36, 40, "#4a2c1b");

  for (const [shelf, y] of [16, 29, 43].entries()) {
    for (let at = x + 35, index = shelf * 2; at < right - 10; at += 9, index++)
      if ((index * 7 + shelf) % 6 !== 0) jar(c, at, y, index);
    box(c, x + 33, y, right - x - 34, 2, wood.top);
    box(c, x + 33, y + 2, right - x - 34, 1, ink);
  }
}

function drawBoard(c: Canvas, { column, width }: Block) {
  const x = column * tile;
  const wide = width * tile;

  framed(c, x, 3, wide, 28, wood.top);
  framed(c, x + 2, 5, wide - 4, 24, "#2f5148");
  box(c, x + 6, 9, 22, 1, "#e9f1e7");

  for (const [index, length] of [17, 24, 13, 20].entries()) {
    box(c, x + 6, 13 + index * 4, 2, 2, index < 2 ? "#f2cf4a" : "#9fbfae");
    box(c, x + 10, 13 + index * 4, length, 1, "#9fbfae");
  }

  framed(c, x + wide - 23, 10, 16, 12, "#2f5148");
  box(c, x + wide - 18, 13, 6, 4, "#e9f1e7");
  box(c, x + wide - 20, 18, 10, 1, "#e9f1e7");

  framed(c, x + 4, 36, wide - 8, 11, wood.side);
  box(c, x + 5, 37, wide - 10, 4, wood.top);

  for (const [index, color] of ["#c4616f", "#499ce4", "#edbe32"].entries())
    framed(c, x + 9 + index * 6, 30, 6, 9, color);
  framed(c, x + wide - 26, 34, 16, 5, "#fffdf6");
  box(c, x + wide - 18, 35, 1, 3, "#b9ae9c");
}

function drawSink(c: Canvas, { column, width }: Block, night: boolean) {
  const x = column * tile;
  const wide = width * tile;

  framed(c, x + 2, 2, wide - 4, 21, wood.light);
  framed(c, x + 4, 4, wide - 8, 17, night ? "#232c55" : "#9ed8ee");

  if (night) {
    box(c, x + wide - 12, 7, 4, 4, "#f7eebb");
    box(c, x + 8, 8, 1, 1, "#ffffff");
    box(c, x + 13, 14, 1, 1, "#ffffff");
  } else {
    box(c, x + 7, 9, 8, 3, "#ffffff");
    box(c, x + 5, 16, wide - 10, 4, "#79b85c");
  }

  box(c, x + wide / 2 - 1, 4, 2, 17, wood.light);
  framed(c, x, 30, wide, 17, steel.side);
  box(c, x + 1, 31, wide - 2, 7, steel.light);
  framed(c, x + 6, 32, wide - 12, 6, steel.dark);
  box(c, x + wide / 2 - 1, 25, 2, 8, steel.dark);
  box(c, x + wide / 2 - 1, 25, 5, 2, steel.dark);
}

function drawDoor(c: Canvas, { column, width }: Block) {
  const x = column * tile;
  const wide = width * tile;
  const half = wide / 2 - 2;

  framed(c, x, 1, wide, 41, wood.dark);

  for (const at of [x + 2, x + 2 + half]) {
    framed(c, at, 4, half, 37, "#4f9a94");
    box(c, at + 1, 5, half - 2, 2, "#7cc2ba");
    framed(c, at + 3, 11, half - 6, 9, "#fbe6a4");
    box(c, at + 2, 32, half - 4, 6, steel.top);
  }

  box(c, x + 2, 42, wide - 4, 5, "#b9574b");
  box(c, x + 4, 43, wide - 8, 3, "#cf7263");
}

function drawIsland(c: Canvas, block: Block, busy: ReadonlySet<number>, time: number) {
  const { kind, column, row, width } = block;
  const x = column * tile;
  const y = row * tile - 6;
  const wide = width * tile;
  const stove = kind === "stove";
  const colors = stove ? steel : wood;

  c.fillStyle = "rgb(44 34 48 / 0.2)";
  c.fillRect(x + 1, y + 34, wide - 2, 4);
  framed(c, x, y, wide, 36, colors.side);
  box(c, x + 1, y + 1, wide - 2, 18, stove ? "#59636e" : wood.top);
  box(c, x + 1, y + 1, wide - 2, 1, stove ? steel.side : wood.light);
  box(c, x + 1, y + 18, wide - 2, 1, stove ? steel.light : wood.light);
  box(c, x + 1, y + 19, wide - 2, 1, ink);

  for (let index = 0; index < width / 2; index++) {
    const at = x + index * 32;
    const middle = at + 16;
    const used = busy.has(middle);
    const beat = time * 1.3 + index * 0.4 + column;

    if (stove) {
      framed(c, at + 5, y + 23, 22, 10, used ? "#ff9d3c" : "#3a3038");
      box(c, at + 7, y + 25, 18, 1, used ? "#ffd873" : "#5c5060");
      box(c, at + 8, y + 21, 2, 1, "#e2523f");
      box(c, at + 22, y + 21, 2, 1, "#e2523f");
      framed(c, middle - 9, y + 5, 18, 10, "#2f2a35");

      if (used) {
        const tall = Math.floor(time * 9 + index) % 2;

        for (let flame = -7; flame < 7; flame += 3) {
          box(c, middle + flame, y + 12 - ((flame + 7 + tall) % 2), 2, 4, "#ff8b2c");
          box(c, middle + flame, y + 14, 1, 2, "#ffe27a");
        }
      }

      const tossed = used ? Math.max(0, Math.sin(beat * 5)) : 0;
      const pan = y + 4 - Math.round(tossed * 2);

      if (used)
        for (const [bit, color] of vegetables.slice(0, 4).entries())
          box(c, middle - 6 + bit * 3, pan - 1 - tossed * (5 + (bit % 2) * 3), 3, 2, color);
      framed(c, middle - 8, pan, 16, 7, "#4c4655");
      box(c, middle - 6, pan + 1, 12, 2, used ? "#d98b3e" : "#312b38");
      framed(c, middle + 7, pan + 1, 9, 3, wood.dark);

      if (used)
        for (const puff of [0, 1, 2]) {
          const rise = (time * 0.7 + puff / 3 + index * 0.2) % 1;

          c.fillStyle = `rgb(255 255 255 / ${0.55 * (1 - rise)})`;
          c.fillRect(
            Math.round(middle + 9 + Math.sin(rise * 6 + puff) * 2),
            Math.round(pan - 2 - rise * 20),
            3,
            3,
          );
        }
    } else {
      framed(c, at + 3, y + 23, 26, 10, wood.top);
      box(c, middle - 3, y + 27, 6, 2, wood.dark);
      framed(c, middle - 11, y + 4, 22, 12, "#f0dcb4");
      box(c, middle - 10, y + 14, 20, 1, "#cbb083");

      const color = vegetables[(index + row) % vegetables.length]!;

      if (used) {
        const chop = Math.floor(time * 6 + index) % 2;

        for (let bit = 0; bit < 4; bit++) box(c, middle - 9 + bit * 3, y + 9 + (bit % 2), 2, 3, color);
        framed(c, middle + 3, y + 5 - chop * 4, 4, 9, steel.light);
        box(c, middle + 3, y + 1 - chop * 4, 4, 4, wood.dark);
      } else {
        framed(c, middle - 6, y + 7, 7, 6, color);
        box(c, middle - 3, y + 6, 2, 2, "#4b8b35");
        box(c, middle + 4, y + 7, 2, 7, steel.side);
      }
    }
  }
}

function drawDish(c: Canvas, { x, y, state, avatar }: Dish, time: number) {
  box(c, x - 10, y + 2, 20, 4, ink);
  box(c, x - 9, y + 1, 18, 4, "#ffffff");
  box(c, x - 7, y + 4, 14, 1, "#cfd6da");

  if (state === "ready") {
    box(c, x - 6, y - 3, 12, 5, ink);
    box(c, x - 5, y - 4, 10, 5, "#c9763a");
    box(c, x - 4, y - 5, 5, 2, "#e39a55");
    box(c, x - 5, y, 3, 2, "#6cab3c");
    box(c, x + 2, y - 1, 3, 3, "#e2523f");

    if (time % 1.8 < 0.9) {
      box(c, x - 10, y - 8, 1, 5, "#fff3b0");
      box(c, x - 12, y - 6, 5, 1, "#fff3b0");
    }
  } else {
    box(c, x - 6, y - 3, 12, 5, "#191319");
    box(c, x - 4, y - 5, 7, 3, "#352a33");
    box(c, x - 2, y - 2, 2, 1, "#e2523f");

    for (const puff of [0, 1, 2]) {
      const rise = (time * 0.5 + puff / 3) % 1;

      c.fillStyle = `rgb(70 62 74 / ${0.8 * (1 - rise)})`;
      c.fillRect(Math.round(x - 3 + Math.sin(rise * 5 + puff * 2) * 3), Math.round(y - 8 - rise * 18), 5, 4);
    }
  }

  box(c, x + 6, y - 11, 1, 12, ink);
  framed(c, x + 6, y - 12, 8, 6, lookOf(avatar).color);
}

function drawPass(
  c: Canvas,
  block: Block,
  height: number,
  bells: ReadonlyArray<Cook>,
  dishes: ReadonlyArray<Dish>,
  time: number,
) {
  const x = block.column * tile;
  const y = block.row * tile - 6;
  const wide = block.width * tile;

  framed(c, x, y, wide, height - y + 1, "#a8453d");
  box(c, x + 1, y + 1, wide - 2, 18, "#e9dcc4");
  box(c, x + 1, y + 1, wide - 2, 1, "#fff8e8");
  box(c, x + 1, y + 17, wide - 2, 2, "#c7b494");
  box(c, x + 1, y + 19, wide - 2, 1, ink);

  for (let at = x + 6; at < x + wide - 10; at += 16) {
    box(c, at, y + 23, 10, height, "#bb5549");
    box(c, at + 9, y + 23, 1, height, "#873530");
  }

  for (const cook of bells) {
    const ringing = time % 1.6 < 0.9;
    const swing = ringing ? (Math.floor(time * 16) % 2) * 2 - 1 : 0;
    const at = Math.round(cook.x) + swing + 9;

    box(c, at - 5, y + 13, 11, 3, ink);
    framed(c, at - 4, y + 7, 9, 7, "#f2c53d");
    box(c, at - 2, y + 8, 2, 3, "#fff0a8");
    box(c, at, y + 5, 1, 2, ink);

    if (ringing) {
      box(c, at - 8, y + 5, 2, 1, "#f2c53d");
      box(c, at + 8, y + 5, 2, 1, "#f2c53d");
      box(c, at - 7, y + 2, 1, 2, "#f2c53d");
      box(c, at + 8, y + 2, 1, 2, "#f2c53d");
    }
  }

  for (const dish of dishes) drawDish(c, { ...dish, y: y + 9 }, time);
}

function backdrop(room: Room, width: number, height: number, offset: number, night: boolean) {
  const c = surface(width, height);

  for (let row = 0; row * tile < height; row++)
    for (let column = -1; column <= room.columns; column++) {
      const [x, y] = [offset + column * tile, row * tile];

      box(c, x, y, tile, tile, (row + column) % 2 === 0 ? "#e8cfa6" : "#dabb8b");
      box(c, x, y, tile, 1, (row + column) % 2 === 0 ? "#f1dcb9" : "#e3c89c");
    }

  box(c, 0, 0, width, 42, "#f4ecdc");

  for (let row = 0; row * 7 < 42; row++) {
    box(c, 0, row * 7, width, 1, "#e2d6c0");
    for (let x = (row % 2) * 7; x < width; x += 14) box(c, x, row * 7, 1, 7, "#e2d6c0");
  }

  box(c, 0, 28, width, 3, "#67aaa3");
  box(c, 0, 40, width, 2, ink);
  c.fillStyle = "rgb(44 34 48 / 0.16)";
  c.fillRect(0, 42, width, 5);
  c.translate(offset, 0);

  for (const block of room.blocks) {
    if (block.kind === "pantry") drawPantry(c, block);
    if (block.kind === "board") drawBoard(c, block);
    if (block.kind === "sink") drawSink(c, block, night);
    if (block.kind === "door") drawDoor(c, block);
  }

  return c.canvas;
}

function glow(c: Canvas, { x, y }: Point, radius: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);

  light.addColorStop(0, color);
  light.addColorStop(1, "rgb(0 0 0 / 0)");
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export interface Scene {
  readonly room: Room;
  readonly offset: number;
  readonly night: boolean;
  readonly closed: boolean;
  readonly cooks: ReadonlyArray<Cook>;
  readonly dishes: ReadonlyArray<Dish>;
}

export class Painter {
  private readonly c: Canvas;
  private back: { key: string; canvas: HTMLCanvasElement } | undefined;

  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas.getContext("2d", { alpha: false })!;
  }

  paint({ room, offset, night, closed, cooks, dishes }: Scene, time: number) {
    const { c } = this;
    const { width, height } = c.canvas;
    const dark = night || closed;
    const key = [width, height, dark].join(" ");

    if (this.back?.key !== key)
      this.back = { key, canvas: backdrop(room, width, height, offset, dark) };
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.back.canvas, 0, 0);
    c.translate(offset, 0);

    const settled = cooks.filter((cook) => cook.path.length === 0 && !cook.leaving);
    const islands = room.blocks.filter(({ kind }) => kind === "stove" || kind === "prep");
    const busyAt = (block: Block) =>
      new Set(
        settled
          .filter(({ place, spot }) => place === block.kind && spot.y < block.row * tile && spot.y > (block.row - 1) * tile)
          .map(({ spot }) => nearestSlot(block, spot.x)),
      );

    const things = [
      ...cooks.map((cook) => ({ y: cook.y, draw: () => drawCook(c, cook, time) })),
      ...islands.map((block) => ({
        y: block.row * tile + 8,
        draw: () => drawIsland(c, block, busyAt(block), time),
      })),
    ].toSorted((left, right) => left.y - right.y);

    for (const { draw } of things) draw();

    const pass = room.blocks.find(({ kind }) => kind === "pass")!;
    const bells = settled.filter(({ place, figure }) => place === "pass" && !figure.helper);

    drawPass(c, pass, height, bells, dishes, time);

    if (!dark) return;
    c.save();
    c.globalCompositeOperation = "multiply";
    c.setTransform(1, 0, 0, 1, 0, 0);
    box(c, 0, 0, width, height, closed ? "#4d5288" : "#a9a9d2");
    c.restore();

    if (closed) return;
    c.save();
    c.globalCompositeOperation = "lighter";

    for (const block of islands)
      glow(c, { x: (block.column + block.width / 2) * tile, y: block.row * tile }, block.width * 11, "rgb(120 78 30 / 0.42)");
    for (const dish of dishes) glow(c, dish, 26, "rgb(150 90 30 / 0.5)");
    glow(c, { x: 5 * tile, y: 26 }, 70, "rgb(110 74 30 / 0.4)");
    glow(c, { x: (room.columns / 2) * tile, y: 26 }, 60, "rgb(110 74 30 / 0.4)");
    c.restore();
  }
}

const nearestSlot = ({ column, width }: Block, x: number): number => {
  const first = column * tile + 16;
  const index = Math.min(width / 2 - 1, Math.max(0, Math.round((x - first) / 32)));

  return first + index * 32;
};
