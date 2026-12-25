import { bayWidth, floor, row, sceneHeight } from "./art.tsx";

/** Pixels per drawn pixel, and the height of the cupboard fronts that hold the tickets. */
const sizes = { small: [3, 32], medium: [4, 24], large: [5, 20] } as const;

const url = ({ url }: { readonly url: string }) => `url("${url}")`;

const sized = Object.entries(sizes)
  .map(
    ([name, [pixel, front]]) => `
.kitchen.${name} { --px: ${pixel}px; --row: ${sceneHeight + front}; --front: ${front}; --wall: ${url(row("light", front))}; }
.dark .kitchen.${name}, .kitchen.${name}.closed { --wall: ${url(row("dark", front))}; }`,
  )
  .join("");

export const styles = `
.opening { margin: auto; color: var(--muted-foreground); font-size: 0.875rem; }

.kitchen {
  --floor: ${url(floor("light"))};
  --ticket: #fffdf6;
  --ticket-ink: #2e2734;
  --ticket-soft: #6a5f6f;
  display: flex;
  min-height: 100%;
  flex-direction: column;
}
.dark .kitchen, .kitchen.closed { --floor: ${url(floor("dark"))}; }
.dark .kitchen { --ticket: #ece4d6; }
${sized}

header { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.25rem 0.75rem; padding: 0.75rem 1rem; }
h1 { font-size: 0.875rem; font-variation-settings: "wght" 550; }
header p { color: var(--muted-foreground); font-size: 0.875rem; }

.line {
  display: grid;
  grid-template-columns: repeat(auto-fit, calc(${bayWidth} * var(--px)));
  grid-auto-rows: calc(var(--row) * var(--px));
  justify-content: center;
  background-image: var(--wall);
  background-position: top center;
  background-size: calc(24 * var(--px)) calc(var(--row) * var(--px));
  image-rendering: pixelated;
}
.closed .line { grid-template-columns: calc(132 * var(--px)); }

.floor {
  flex: 1;
  min-height: 3rem;
  background-image: var(--floor);
  background-position: top center;
  background-size: calc(24 * var(--px)) calc(24 * var(--px));
}

.station { position: relative; display: block; width: 100%; height: 100%; text-align: center; outline: none; }
button.station { cursor: pointer; }

.scene { position: absolute; inset: 0 0 auto; display: block; height: calc(${sceneHeight} * var(--px)); overflow: hidden; }
.placed {
  position: absolute;
  top: calc(var(--y) * var(--px));
  left: calc(var(--x) * var(--px));
  display: block;
  width: calc(var(--w) * var(--px));
}
.placed img { display: block; width: 100%; max-width: none; image-rendering: pixelated; }
.flipped { transform: scaleX(-1); }
.avatar { display: block; width: 100%; height: auto; }
.cook { position: absolute; inset: 0; display: block; }
.counter {
  position: absolute;
  inset: calc(42 * var(--px)) 0 0;
  display: block;
  background-image: var(--wall);
  background-position: center calc(-42 * var(--px));
  background-size: calc(24 * var(--px)) calc(var(--row) * var(--px));
}

.ticket {
  position: absolute;
  inset: auto 0.5rem calc(5 * var(--px));
  display: grid;
  justify-items: center;
  gap: 0.0625rem;
  padding: 0.375rem 0.5rem;
  border: 2px solid var(--ticket-ink);
  background: var(--ticket);
  color: var(--ticket-ink);
  font-size: 0.75rem;
  line-height: 1rem;
}
.ticket > * { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mission { font-size: 0.8125rem; font-variation-settings: "wght" 550; }
.agent { color: var(--ticket-soft); }
.state::before { content: ""; display: inline-block; width: 0.5rem; height: 0.5rem; margin-inline-end: 0.375rem; background: var(--mark); }
.state.is-preparing { --mark: #6bbf59; }
.state.is-running { --mark: #f5a03a; }
.state.is-awaiting-approval { --mark: #3b82f6; font-variation-settings: "wght" 550; }
.state.is-completed { --mark: #2f8f5b; }
.state.is-failed { --mark: #d1343c; font-variation-settings: "wght" 550; }

button.station:hover .ticket { translate: 0 calc(-1 * var(--px)); }
button.station:focus-visible .ticket { outline: 3px solid var(--ring); outline-offset: 2px; }

.invitation { position: absolute; inset: auto 1rem calc(4 * var(--px)); display: grid; justify-items: center; gap: 0.5rem; }
.invitation p { color: #f6ead2; font-size: 0.875rem; }

.late { opacity: 0; }

@media (prefers-reduced-motion: no-preference) {
  .cook.is-running { animation: bob 0.6s steps(1) infinite; }
  .cook.is-preparing { animation: step 2.4s steps(1) infinite; }
  .drop { animation: drop 3.6s steps(6) infinite; }
  .drop.second { animation-delay: 0.6s; }
  .drop.third { animation-delay: 1.2s; }
  .flicker { animation: flicker 0.4s steps(1) infinite; }
  .flicker.late { animation-delay: -0.2s; }
  .toss { animation: toss 1.2s steps(6) infinite; }
  .shake { animation: shake 1.2s steps(1) infinite; }
  .rise { animation: rise 2.4s steps(8) infinite; }
  .rise.late { animation-delay: -1.2s; }
  .ding { animation: ding 1.6s steps(1) infinite; }
  .blink { animation: blink 1.6s steps(1) infinite; }
  .wave { animation: wave 0.8s steps(1) infinite; }
  .twinkle { animation: blink 2s steps(1) infinite; }
  .twinkle.late { animation-delay: -1s; }
  .billow { animation: rise 3.2s steps(8) infinite; }
  .billow.late { animation-delay: -1.6s; }
  .sway { transform-origin: top center; animation: sway 4s steps(1) infinite; }
}
.still * { animation: none; }

@keyframes bob { 50% { transform: translateY(var(--px)); } }
@keyframes step { 25% { transform: translateX(calc(-1 * var(--px))); } 50% { transform: translateX(calc(-2 * var(--px))); } 75% { transform: translateX(calc(-1 * var(--px))); } }
@keyframes drop { 0% { transform: translateY(calc(-14 * var(--px))); opacity: 0; } 4% { opacity: 1; } 12%, 94% { transform: none; opacity: 1; } 100% { transform: none; opacity: 0; } }
@keyframes flicker { 0% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes toss { 0%, 40% { transform: none; } 65% { transform: translateY(calc(-8 * var(--px))); } 90%, 100% { transform: none; } }
@keyframes shake { 40% { transform: translateY(var(--px)); } 55% { transform: translateY(calc(-1 * var(--px))); } 70%, 100% { transform: none; } }
@keyframes rise { 0% { transform: translateY(calc(8 * var(--px))); opacity: 0; } 25% { opacity: 0.9; } 100% { transform: translateY(calc(-6 * var(--px))); opacity: 0; } }
@keyframes ding { 0%, 20%, 40% { transform: translateX(var(--px)); } 10%, 30%, 50% { transform: translateX(calc(-1 * var(--px))); } 60%, 100% { transform: none; } }
@keyframes blink { 0% { opacity: 1; } 60%, 100% { opacity: 0; } }
@keyframes wave { 50% { transform: translateY(calc(-2 * var(--px))); } }
@keyframes sway { 25% { transform: translateX(var(--px)); } 50% { transform: none; } 75% { transform: translateX(calc(-1 * var(--px))); } }
`;
