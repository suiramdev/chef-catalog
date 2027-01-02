# Decision log

An **example plug-in** for [Chef](https://github.com/suiramdev/chef). Agents record what you decide, and look it up in later missions, so you don't have to say it twice. A page lists the decisions, and lets you add, search and delete them.

It shows how to:

- give agents tools, with `chef.tool` ([`src/daemon.ts`](src/daemon.ts))
- tell agents when to use them, with `chef.skills` and a [skill](skills/decision-log/SKILL.md)
- save data and tell open pages when it changes, with `chef.storage` and `chef.emit` ([`src/daemon.ts`](src/daemon.ts))
- draw a tool's calls in the conversation, with `chef.toolCard` ([`src/app.tsx`](src/app.tsx))

## Try it

It needs Chef 0.4.0 or later. Install it from **Marketplace › Plug-ins**, or run it from this repository to change it:

```bash
npm ci
npm run build --workspace chef-decision-log
```

In Chef, open **Marketplace › Plug-ins › Add plug-in** and enter the full path to this folder. While it is on, Chef loads each new build by itself: run `npm run dev --workspace chef-decision-log` and edit `src`.

Then start a **new** mission: agents get new tools and skills only in new conversations. Try "We use pnpm in this project, because of the workspaces. Remember it."

The log stays on the server that runs the mission. The page shows this computer's.

## Make it yours

Create a plug-in with `npx @usechef/plugin-sdk new`, then copy `src` and `skills` into it. [Chef's plug-in guide](https://github.com/suiramdev/chef/blob/dev/docs/plugins.md) explains every call used here.

## License

[MIT](LICENSE)
