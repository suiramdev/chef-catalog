# Kitchen

A plug-in for [Chef](https://github.com/suiramdev/chef) that shows your agents at work in one live pixel-art kitchen. Each mission has a cook in the shape and color of its agent, who walks to the station of what the agent is doing.

| The agent | The cook |
| --- | --- |
| Is getting ready | Washes their hands at the sink |
| Reads or searches files | Looks through the pantry |
| Edits files | Chops at the wooden counter |
| Runs a command | Cooks at the stove |
| Looks on the web | Goes to the door |
| Thinks, plans, or uses another tool | Stands at the board |
| Needs you | Rings the bell at the pass |
| Has finished, and you haven't opened the mission since | Leaves a dish on the pass |
| Failed, and you haven't opened the mission since | Leaves a burnt dish on the pass |

Sub-agents are helpers in a blue jacket and a paper hat, each at their own station. A run that someone stopped leaves nothing.

The tickets above the kitchen say the same in words. Select a ticket, a cook or a dish to open its mission. At night, meaning in Chef's dark theme, the kitchen is lit by its lamps. With reduced motion, cooks appear at their station and nothing moves.

It only shows: it can't start, approve or stop anything, and nothing leaves your computer.

## Try it

It needs Chef 0.4.0 or later. It isn't on npm yet, so run it from this repository:

```bash
npm ci
npm run build --workspace chef-kitchen
```

In Chef, open **Marketplace › Plug-ins › Add plug-in** and enter the full path to this folder. While it is on, Chef loads each new build by itself: run `npm run dev --workspace chef-kitchen` and edit `src`.

## How it works

- [`src/watch.ts`](src/watch.ts) reads the end of each active mission's conversation, once a second, while the kitchen is on screen. This is Chef's own format, which can change in any release. If Chef stops answering, cooks still show who works, waits, finished or failed: that comes from the plug-in SDK's stable data.
- [`src/activity.ts`](src/activity.ts) turns tools into stations. Add a tool there.
- [`src/room.ts`](src/room.ts) lays the room out for the size of the page, and finds the way between stations.
- [`src/cooks.ts`](src/cooks.ts) moves the cooks, and [`src/draw.ts`](src/draw.ts) draws everything in code.

## License

[MIT](LICENSE)
