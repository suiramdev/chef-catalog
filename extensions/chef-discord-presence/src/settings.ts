import type { PluginApi } from "@usechef/plugin-sdk/daemon";

export interface Settings {
  readonly showProject: boolean;
  readonly connected: boolean;
}

export interface PresenceApi extends PluginApi {
  methods: { settings: () => Settings; showProject: (show: boolean) => Settings };
  events: { changed: Settings };
}
