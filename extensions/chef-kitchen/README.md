# Kitchen

A plug-in for [Chef](https://github.com/suiramdev/chef) that adds a **Kitchen** page: a pixel-art kitchen where each agent with an active mission is a cook at a station.

| Station | The mission |
| --- | --- |
| The cook gathers ingredients | is preparing |
| The cook works at the stove | is running |
| The cook rings the bell | waits for your approval |
| A finished plate | finished, and you haven't opened it since |
| The pan is burning | failed, and you haven't opened it since |

Select a station to open its mission. With nothing to show, the kitchen is closed for the night. The scene is still when your system asks for reduced motion.

## Install

In Chef, open **Marketplace › Plug-ins › Add plug-in** and enter `npm:chef-kitchen`. It needs a version of Chef with plug-in SDK 0.1.3 or later.

## How it works

It reads your missions and agents with `useMissions` and `useAgents`, the calls that stay the same between Chef releases. Two things aren't in them yet, so it takes them from Chef's own format, which can change:

- whether a mission is still preparing, and its number, from `useSnapshots`;
- how its last run ended, when it stopped and you haven't opened it since, from `request`.

It sends nothing elsewhere, and has no part in the daemon.

The art is drawn in code, in [`src/art.tsx`](src/art.tsx), for this plug-in. The cooks' heads are your agents' avatars.

## Work on it

```bash
npm ci
npm run build --workspace chef-kitchen
```

In Chef, use **Add plug-in** with the full path to this folder. After a change, build again: Chef loads the new version by itself.

`types/chef.d.ts` declares the parts of Chef's plug-in SDK this plug-in uses, until the SDK is on npm.

## Publish

Raise `version` in `package.json`, then run this from this folder, signed in to npm. It builds `dist` first:

```bash
npm publish
```

## License

[MIT](LICENSE)
