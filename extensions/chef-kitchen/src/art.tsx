import { grid, type Sprite, sprite } from "./pixels.ts";

const ink = "#3b3342";

const palette = {
  k: ink,
  w: "#fbf8f1",
  W: "#dcd5c9",
  g: "#b9c2cb",
  G: "#7d8996",
  l: "#e6ebef",
  r: "#e5484d",
  R: "#a92c35",
  o: "#f5a03a",
  O: "#d9731f",
  y: "#ffd95e",
  Y: "#e0a82e",
  n: "#6bbf59",
  N: "#3c8a45",
  b: "#9a6238",
  B: "#6e4326",
  p: "#f3b3a6",
  c: "#2f2b36",
  s: "#8d8794",
  S: "#5d5866",
};

const paint = (...rows: ReadonlyArray<string>) => grid(palette, ...rows);

export const body = paint(
  "     kkkkkkkkkk     ",
  "   kkwwwrrrrwwwkk   ",
  "  kwwwwwwrrwwwwwwk  ",
  " kwwwwwwwwwwwwwwwwk ",
  " kwwwwwwwwwwwwwwwwk ",
  "kwwwwwkwwwwkwwwwwwwk",
  "kwwwwwwwwwwwwwwwwwwk",
  "kWwwwwwwwwwwwwwwwwWk",
  "kWwwwwkwwwwkwwwwwwWk",
  "kWwwwwwwwwwwwwwwwwWk",
  "kWWwwwwwwwwwwwwwwWWk",
  " kWWwwkwwwwkwwwwWWk ",
  " kWWWWwwwwwwwwWWWWk ",
  " kkWWWWWWWWWWWWWWkk ",
  " kkkkkkkkkkkkkkkkkk ",
);

export const armForward = paint(
  "kkkk       ",
  "kwwwkkk    ",
  "kWwwwwwkkk ",
  " kWWwwwwwpk",
  "  kkWWWWppk",
  "    kkkkkk ",
);

export const armUp = paint(
  "  kkk  ",
  " kpppk ",
  " kpppk ",
  " kwwwk ",
  " kwwwk ",
  "kwwwk  ",
  "kwwwk  ",
  "kwwWk  ",
  "kwWk   ",
  "kkk    ",
);

export const carrot = paint(
  "n n n    ",
  " nNn     ",
  "  nkkkk  ",
  "  kooook ",
  "  koooOok",
  "   kooook",
  "    kkkk ",
);

export const tomato = paint(
  "  nNn  ",
  " kkNkk ",
  "krrrrrk",
  "krwrrrk",
  "krrrrRk",
  "kRrrRRk",
  " kkkkk ",
);

export const leek = paint(
  "n  N  ",
  "nn N n",
  " nnNnn",
  "  nNn ",
  "  knk ",
  "  kwk ",
  "  kwk ",
  "  kwk ",
  "  kkk ",
);

export const board = paint(
  " kkkkkkkkkkkkkkkkkkkkkkkk ",
  "kbbbbbbbbbbbbbbbbbbbbbbbbk",
  "kBBBBBBBBBBBBBBBBBBBBBBBBk",
  " kkkkkkkkkkkkkkkkkkkkkkkk ",
);

export const pan = paint(
  "                 kkkkkk",
  "kkkkkkkkkkkkkkkkkkSSSSk",
  "kSssssssssssssssSkkkkk ",
  "kcSSSSSSSSSSSSSSck     ",
  " kccccccccccccccck     ",
  "  kkkkkkkkkkkkkkk      ",
);

export const food = paint(
  "  oo   nn   rr  ",
  " ooOo nnNn rrRr ",
  "  oOo  nN   Rr  ",
);

export const flameA = paint(
  "  y     y     y   ",
  " yoy   yoy   yoy  ",
  "yoooy yoooy yoooy ",
  "ooOoo ooOoo ooOoo ",
);

export const flameB = paint(
  "   y   y     y    ",
  "  yoy yoy   yoy y ",
  " yoooyyoooy yoooy ",
  " ooOoo ooOoo ooOoo",
);

export const stove = sprite(30, 8, (at) => {
  at(0, 0, 30, 8, ink);
  at(1, 1, 28, 2, palette.S);
  at(1, 3, 28, 4, palette.g);
  at(1, 6, 28, 1, palette.G);
  for (const x of [5, 11, 17, 23]) at(x, 4, 2, 2, palette.c);
});

export const steam = paint(
  "  l  ",
  " l   ",
  " l   ",
  "  l  ",
  "   l ",
  "   l ",
  "  l  ",
  " l   ",
);

export const bell = paint(
  "      kk      ",
  "     kyyk     ",
  "   kkkkkkkk   ",
  "  kyyyyyyyYk  ",
  " kywyyyyyyyYk ",
  " kywyyyyyyyYk ",
  "kyyyyyyyyyyyYk",
  "kYYYYYYYYYYYYk",
  "kkkkkkkkkkkkkk",
  " kBBBBBBBBBBk ",
  " kkkkkkkkkkkk ",
);

export const ringing = paint(
  "O      O",
  " O    O ",
  "O      O",
  " O    O ",
);

export const plate = paint(
  "        kkkk        ",
  "     kknnNnokk      ",
  "    koonNnooOrk     ",
  "   kbbooooOOrrRk    ",
  "   kbBbooOObrRRk    ",
  "kkkkkkkkkkkkkkkkkkkk",
  "kwwwwwwwwwwwwwwwwwwk",
  " kWWWWWWWWWWWWWWWWk ",
  "  kkkkkkkkkkkkkkkk  ",
);

export const sparkle = paint("  y  ", "  y  ", "yywyy", "  y  ", "  y  ");

export const blazeA = paint(
  "      r         ",
  "     rr    r    ",
  "  r  ror  rr    ",
  " rr roor  ror r ",
  " ror rooor oorrr",
  "roorroyooroyoror",
  "royooyyyoooyyoor",
  "royyyywyyyywyyor",
  " oyywwwyywwwyyo ",
);

export const blazeB = paint(
  "         r      ",
  "   r    rr      ",
  "   rr  ror   r  ",
  " r ror roor rr  ",
  "rrrooroooor ror ",
  "roroyorooyorroor",
  "rooyyoooyyyooyor",
  "royywyyyywyyyyor",
  " oyywwwyywwwyyo ",
);

export const smoke = paint(
  "    SSSS     ",
  "  SSssssSS   ",
  " SssssssssSS ",
  "SsssSSsssssS ",
  "SssSssssSssS ",
  " SSssssSssSS ",
  "   SSSSSSS   ",
);

export const lamp = sprite(18, 12, (at) => {
  at(8, 0, 2, 5, ink);
  at(5, 4, 8, 2, ink);
  at(3, 6, 12, 2, palette.R);
  at(1, 8, 16, 2, palette.r);
  at(1, 10, 16, 1, ink);
  at(5, 11, 8, 1, palette.y);
});

export const shelf = sprite(26, 13, (at) => {
  at(0, 10, 26, 2, palette.b);
  at(0, 12, 26, 1, palette.B);
  for (const [x, color, light] of [
    [2, palette.N, palette.n],
    [9, palette.O, palette.o],
    [17, palette.R, palette.r],
  ] as const) {
    at(x, 3, 6, 7, ink);
    at(x + 1, 4, 4, 5, light);
    at(x + 1, 7, 4, 2, color);
    at(x + 1, 1, 4, 2, palette.B);
  }
});

export const rail = sprite(24, 15, (at) => {
  at(0, 0, 24, 1, palette.G);
  at(3, 1, 1, 5, palette.G);
  at(1, 6, 5, 6, palette.S);
  at(2, 7, 3, 4, palette.s);
  at(11, 1, 1, 7, palette.G);
  at(10, 8, 3, 6, palette.g);
  at(19, 1, 1, 4, palette.G);
  at(16, 5, 7, 7, palette.S);
  at(17, 6, 5, 5, palette.s);
});

export const nightWindow = sprite(40, 34, (at) => {
  at(0, 0, 40, 34, palette.B);
  at(2, 2, 36, 30, "#1d2347");
  for (const [x, y, width] of [[27, 4, 4], [29, 5, 3], [30, 6, 3], [30, 7, 3], [30, 8, 3], [29, 9, 4], [25, 10, 7], [26, 11, 5]] as const)
    at(x, y, width, 1, "#f7edc4");
  for (const [x, y] of [[6, 7], [13, 12], [9, 20], [17, 6], [31, 21], [21, 24], [35, 16]] as const)
    at(x, y, 1, 1, "#ffffff");
  at(19, 2, 2, 30, palette.B);
  at(2, 16, 36, 2, palette.B);
});

const letters: Readonly<Record<string, ReadonlyArray<string>>> = {
  C: ["###", "#  ", "#  ", "#  ", "###"],
  L: ["#  ", "#  ", "#  ", "#  ", "###"],
  O: ["###", "# #", "# #", "# #", "###"],
  S: ["###", "#  ", "###", "  #", "###"],
  E: ["###", "#  ", "## ", "#  ", "###"],
  D: ["## ", "# #", "# #", "# #", "## "],
};

export const closedSign = sprite(36, 22, (at) => {
  at(17, 0, 2, 2, palette.G);
  for (let step = 0; step < 5; step++) {
    at(15 - step * 2, 2 + step, 2, 1, palette.G);
    at(19 + step * 2, 2 + step, 2, 1, palette.G);
  }
  at(0, 7, 36, 15, palette.B);
  at(1, 8, 34, 13, palette.b);
  at(3, 10, 30, 9, "#f6ead2");
  for (const [index, letter] of [..."CLOSED"].entries())
    for (const [y, row] of letters[letter]!.entries())
      for (const [x, cell] of [...row].entries())
        if (cell === "#") at(6 + index * 4 + x, 12 + y, 1, 1, palette.R);
});

export const pot = paint(
  "       kk       ",
  "  kkkkkkkkkkkk  ",
  " kllgggggggggGk ",
  "kkkkkkkkkkkkkkkk",
  "k kggggggggggk k",
  "kkklggggggggGkkk",
  "  klggggggggGk  ",
  "  klggggggggGk  ",
  "  kgGGGGGGGGGk  ",
  "  kkkkkkkkkkkk  ",
);

const wallColors = {
  light: { tile: "#f7f1e6", grout: "#e7ddcc", band: "#cfe3dc", top: "#efe7d8" },
  dark: { tile: "#2f3444", grout: "#272b39", band: "#3b4b56", top: "#272b39" },
};

const counterColors = {
  light: { top: "#d8a873", edge: "#a97445", front: "#8a5a3a", line: "#73492e", floor: "#d9c7ae", check: "#cdb899" },
  dark: { top: "#a9794f", edge: "#7b5233", front: "#4b3328", line: "#3b2820", floor: "#262a36", check: "#20232e" },
};

export const sceneHeight = 56;

export const bayWidth = 72;

/** One repeat of the wall and its counter, as tall as a row of stations. */
export const row = (theme: "light" | "dark", front: number): Sprite =>
  sprite(24, sceneHeight + front, (at) => {
    const wall = wallColors[theme];
    const counter = counterColors[theme];

    at(0, 0, 24, 42, wall.tile);
    for (let y = 7; y < 42; y += 8) at(0, y, 24, 1, wall.grout);
    for (let y = 0; y < 42; y += 8)
      for (let x = (y / 8) % 2 === 0 ? 5 : 11; x < 24; x += 12) at(x, y, 1, 7, wall.grout);
    at(0, 0, 24, 2, wall.top);
    at(0, 32, 24, 3, wall.band);
    at(0, 42, 24, 1, ink);
    at(0, 43, 24, 4, counter.top);
    at(0, 47, 24, 2, counter.edge);
    at(0, 49, 24, sceneHeight + front - 49, counter.front);
    at(0, sceneHeight + front - 3, 24, 3, counter.line);
  });

export const floor = (theme: "light" | "dark"): Sprite =>
  sprite(24, 24, (at) => {
    const { floor: base, check } = counterColors[theme];

    at(0, 0, 24, 24, base);
    at(0, 0, 12, 12, check);
    at(12, 12, 12, 12, check);
  });

export function KitchenIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4.5 9.2A2.9 2.9 0 1 1 5.3 3.6a3 3 0 0 1 5.4 0 2.9 2.9 0 1 1 .8 5.6v4.3h-7z" />
      <path d="M4.5 11.4h7" />
    </svg>
  );
}
