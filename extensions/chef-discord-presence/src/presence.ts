import type { Mission, Project } from "@usechef/plugin-sdk/daemon";

import { activityOf, type Starts, startsOf } from "./activity.ts";
import { connectToDiscord, type Discord } from "./discord.ts";

export interface PresenceOptions {
  readonly applicationId: string;
  readonly paths: ReadonlyArray<string>;
  readonly missions: () => Promise<ReadonlyArray<Mission>>;
  /** The projects whose name may be shown: none unless the user allows it. */
  readonly projects: () => Promise<ReadonlyArray<Project>>;
  readonly onConnection: (connected: boolean) => void;
}

export function createPresence(options: PresenceOptions) {
  let discord: Discord | null = null;
  let starts: Starts = new Map();
  let shown = "null";

  const connection = async (signal: AbortSignal) => {
    if (discord) return discord;

    let closed = false;
    const opened = await connectToDiscord({
      ...options,
      signal,
      onClose: () => {
        closed = true;
        discord = null;
        options.onConnection(false);
      },
    });

    if (!opened || closed) return null;

    discord = opened;
    shown = "null";
    options.onConnection(true);

    return discord;
  };

  return {
    connected: () => discord !== null,
    /** Shows what changed. The time between two calls is the time between two updates. */
    async update(signal: AbortSignal) {
      const missions = await options.missions();

      starts = startsOf(missions, starts, Date.now());

      const activity = activityOf(missions, starts, await options.projects());
      const next = JSON.stringify(activity);
      const current = await connection(signal);

      if (!current || next === shown) return;

      current.show(activity);
      shown = next;
    },
    close: async () => discord?.close(),
  };
}
