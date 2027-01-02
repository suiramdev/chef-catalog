type Shape =
  | "circle"
  | "halfCircle"
  | "triangle"
  | "square"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "pill";

export interface Look {
  readonly shape: Shape;
  readonly color: string;
}

/** The shape and color of Chef's own avatars, so a cook looks like its agent. */
const presets: Readonly<Record<string, Look>> = {
  chef: { shape: "square", color: "#878fa1" },
  fox: { shape: "diamond", color: "#fba634" },
  pup: { shape: "halfCircle", color: "#3fa768" },
  alien: { shape: "circle", color: "#568afb" },
  spider: { shape: "triangle", color: "#fb6939" },
  turtle: { shape: "pentagon", color: "#36a3a3" },
  cat: { shape: "hexagon", color: "#edbe32" },
  moth: { shape: "square", color: "#af8164" },
  squid: { shape: "diamond", color: "#868d97" },
  imp: { shape: "triangle", color: "#ee5da1" },
  chick: { shape: "pill", color: "#eb5161" },
  rabbit: { shape: "pentagon", color: "#8969fa" },
  snail: { shape: "circle", color: "#c98944" },
  crab: { shape: "halfCircle", color: "#f66b54" },
  whale: { shape: "pill", color: "#499ce4" },
  hedgehog: { shape: "hexagon", color: "#a88771" },
  snake: { shape: "diamond", color: "#7dba36" },
  elephant: { shape: "pentagon", color: "#889bc1" },
  bull: { shape: "halfCircle", color: "#c4616f" },
  bat: { shape: "triangle", color: "#a572dd" },
  dino: { shape: "hexagon", color: "#34b88f" },
  caterpillar: { shape: "pill", color: "#a6bc2f" },
  sheep: { shape: "square", color: "#b1a69a" },
  octopus: { shape: "circle", color: "#e16fce" },
};

/** How wide each shape is, from 0 to 1, at a height from 0 (top) to 1 (bottom). */
const widths: Readonly<Record<Shape, (y: number) => number>> = {
  circle: (y) => Math.sqrt(1 - (2 * y - 1) ** 2),
  halfCircle: (y) => Math.sqrt(1 - (1 - y) ** 2),
  triangle: (y) => 0.35 + 0.65 * y,
  square: () => 0.92,
  diamond: (y) => 1.12 - Math.abs(2 * y - 1),
  pentagon: (y) => (y < 0.45 ? 0.45 + 1.2 * y : 1.2 - 0.45 * y),
  hexagon: (y) => 1 - 0.5 * Math.abs(2 * y - 1),
  pill: (y) => 0.74 * Math.min(1, 0.6 + 2 * Math.min(y, 1 - y)),
};

export const widthAt = (shape: Shape, y: number): number => Math.min(1, widths[shape](y));

const names = Object.keys(presets).filter((name) => name !== "chef");

/** An agent without an avatar is given one by its id, as Chef does. */
export function lookOf(avatar: string): Look {
  const preset = presets[avatar];

  if (preset) return preset;
  const [shape = "", color = ""] = avatar.split("-");

  if (/^[0-9a-f]{6}$/.test(color))
    return { shape: shape in widths ? (shape as Shape) : "circle", color: `#${color}` };
  let hash = 0;

  for (const character of avatar) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;

  return presets[names[hash % names.length]!]!;
}
