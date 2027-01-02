export const styles = `
.kitchen { position: relative; display: flex; height: 100%; min-height: 0; flex-direction: column; overflow: hidden; background: #2c2230; font-size: 12px; line-height: 16px; }
.unseen { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.rail { display: flex; height: 88px; flex: none; gap: 10px; padding: 0 12px 10px; overflow-x: auto; background: linear-gradient(#87949f 0 2px, #dfe6ea 2px 6px, #54606b 6px 8px, transparent 8px); scrollbar-width: thin; scrollbar-color: #87949f transparent; }
.rail li { flex: none; width: 212px; }
.ticket { display: flex; height: 100%; gap: 8px; padding: 12px 10px 8px; border-top: 3px solid var(--mark); background: #fffdf6; color: #2c2230; outline: none; }
.ticket.pointed { background: #fff0c4; }
.ticket:focus-visible { box-shadow: inset 0 0 0 2px var(--mark); }
.avatar { width: 28px; height: 28px; flex: none; }
.lines { display: grid; min-width: 0; flex: 1; }
.lines > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mission { font-weight: 600; }
.agent { color: #6a5f6f; }
.is-waiting { --mark: #2563eb; }
.is-working { --mark: #d97706; }
.is-ready { --mark: #15803d; }
.is-burnt { --mark: #b91c1c; }
.is-waiting .doing, .is-ready .doing, .is-burnt .doing { color: var(--mark); font-weight: 600; }

.floor { position: relative; min-height: 0; flex: 1; overflow: hidden; }
.floor.tight { overflow: auto; }
.floor canvas { display: block; max-width: none; image-rendering: pixelated; }
.cook, .dish { position: absolute; top: 0; left: 0; width: 0; height: 0; cursor: pointer; }
.cook::before { content: ""; position: absolute; left: calc(-9 * var(--px)); bottom: 0; width: calc(18 * var(--px)); height: calc(34 * var(--px)); }
.dish::before { content: ""; position: absolute; left: calc(-12 * var(--px)); top: calc(-13 * var(--px)); width: calc(26 * var(--px)); height: calc(20 * var(--px)); }
.bubble { position: absolute; bottom: calc(35 * var(--px)); left: 0; max-width: calc(31 * var(--px)); overflow: hidden; padding: 1px 6px; border: 1px solid #2c2230; background: #fffdf6; color: #2c2230; font-size: 11px; line-height: 14px; text-overflow: ellipsis; transform: translateX(-50%); white-space: nowrap; }
.helper .bubble { bottom: calc(27 * var(--px)); }
.dish .bubble { bottom: calc(14 * var(--px)); visibility: hidden; }
.cook.is-waiting:not(.helper) .bubble { max-width: none; border-color: #1d4ed8; background: #2563eb; color: #ffffff; font-weight: 600; }
.walking .bubble { visibility: hidden; }
.pointed { z-index: 1; }
.pointed .bubble, .dish.pointed .bubble { visibility: visible; max-width: 260px; }
.cook.pointed:not(.is-waiting) .bubble, .dish.pointed .bubble { background: #fff0c4; }

.closed { position: absolute; inset: 88px 0 0; display: grid; place-content: center; padding: 24px; }
.sign { display: grid; justify-items: center; gap: 4px; padding: 20px 28px 24px; border: 3px solid #2c2230; background: #fffdf6; color: #2c2230; font-size: 14px; line-height: 20px; text-align: center; }
.sign h2 { font-size: 18px; font-weight: 600; line-height: 26px; }
.sign p { margin-bottom: 10px; color: #6a5f6f; }
`;
