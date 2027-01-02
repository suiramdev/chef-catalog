# Discord presence

A plug-in for [Chef](https://github.com/suiramdev/chef) that shows on your Discord profile that your agents are at work.

| Missions on this computer | Discord activity |
| --- | --- |
| At least one is working | "Cooking 2 missions", and the time since the first one started |
| None is working, at least one waits for you | "Waiting for the chef" |
| None of these | Nothing |

It needs Chef 0.4.0 or later and the Discord app on the same computer. In Discord, sharing your activity must be on in the activity privacy settings. The profile follows Chef within about 15 seconds, also with Chef's window closed.

## What others see

Only the number of missions, the time, and a **Chef on GitHub** button that opens [Chef's repository](https://github.com/suiramdev/chef). **Show project name**, in the plug-in's settings, adds the project when all the working missions belong to it. It is off by default: anyone who can see your profile will read the name. The names of missions and agents, prompts, branches and paths are never shown.

The plug-in talks to the Discord app through its local socket. It never asks for a Discord token, password or sign-in.

## Where it does nothing

- Discord isn't installed or isn't open. The plug-in tries again every 15 seconds, without an error.
- Discord runs in a browser: it has no local socket.
- Discord comes from **Flatpak** or **Snap** on Linux: these packages put the socket in a folder of their own. Use the `.deb` or `.tar.gz` from Discord.
- Chef runs on a remote server. Missions of other servers aren't counted.

## Change it

```bash
npm ci
npm run build --workspace chef-discord-presence
```

In Chef, open **Marketplace › Plug-ins › Add plug-in** and enter the full path to this folder.

`applicationId` in [`src/daemon.ts`](src/daemon.ts) is the public ID of Chef's application on the [Discord Developer Portal](https://discord.com/developers/applications). Discord shows that application's name and icon.

To publish: raise `version`, run `npx chef-plugin check --chef latest`, then `npm publish` in this folder.

## License

[MIT](LICENSE)
