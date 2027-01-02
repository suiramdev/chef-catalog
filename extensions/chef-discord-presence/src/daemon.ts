import { definePlugin } from "@usechef/plugin-sdk/daemon";

import { discordPaths } from "./discord.ts";
import { createPresence } from "./presence.ts";
import type { PresenceApi } from "./settings.ts";

/** Chef's application on https://discord.com/developers/applications. It is public. */
const applicationId = "1588211009032822918";

export default definePlugin<PresenceApi>((chef) => {
  const showsProject = async () => (await chef.storage.get<boolean>("showProject")) === true;
  const settings = async () => ({
    showProject: await showsProject(),
    connected: presence.connected(),
  });
  const presence = createPresence({
    applicationId,
    paths: discordPaths(),
    missions: () => chef.missions(),
    projects: async () => ((await showsProject()) ? chef.projects() : []),
    onConnection: () => void settings().then((now) => chef.emit("changed", now), () => undefined),
  });

  chef.background((signal) => presence.update(signal), { everyMs: 15_000 });
  chef.onDispose(() => presence.close());

  chef.method("settings", settings, { access: "read" });

  // Keeps the default access, "admin": a paired device with less can't make a name public.
  chef.method("showProject", async (show) => {
    if (typeof show !== "boolean") throw new Error("Show project name is either on or off.");

    await chef.storage.set("showProject", show);

    const now = await settings();

    chef.emit("changed", now);

    return now;
  });
});
