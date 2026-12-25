// The parts of Chef's plug-in SDK this plug-in uses. Replace this file with the
// @chef/plugin-sdk package once it is on npm.
declare module "@chef/plugin-sdk/app" {
  import type { ComponentType } from "react";

  export interface Mission {
    readonly id: string;
    readonly number?: number;
    readonly name: string;
    readonly harnessId: string | null;
    readonly ownerBotId: string | null;
    readonly lastActivityAt: string;
    readonly lastReadAt: string | null;
    readonly archivedAt: string | null;
  }

  export interface Snapshot {
    readonly missions: ReadonlyArray<Mission>;
    readonly threads: ReadonlyArray<{
      readonly id: string;
      readonly missionId: string | null;
      readonly lastActivityAt: string;
      readonly lastReadAt: string | null;
    }>;
    readonly bots: ReadonlyArray<{
      readonly id: string;
      readonly name: string;
      readonly archivedAt: string | null;
    }>;
    readonly activity: ReadonlyArray<{
      readonly missionId: string;
      readonly status: "preparing" | "running" | "awaiting-approval";
    }>;
  }

  export type ThreadEvent =
    | { readonly type: "run-status"; readonly status: string }
    | { readonly type: "message" };

  export interface ChefApp {
    readonly AgentAvatar: ComponentType<{ readonly agentId: string | null; className?: string }>;
    page(page: {
      readonly id: string;
      readonly title: string;
      readonly icon?: ComponentType<{ className?: string }>;
      readonly sidebar?: boolean;
      readonly component: ComponentType<{ readonly path: string }>;
    }): void;
    styles(css: string): void;
    useSnapshots(): ReadonlyArray<Snapshot>;
    request(command: {
      readonly type: "thread";
      readonly missionId: string;
      readonly threadId: string;
      readonly after: number;
    }): Promise<
      | {
          readonly type: "thread-state";
          readonly events: ReadonlyArray<ThreadEvent>;
          readonly watermark: number;
        }
      | { readonly type: "ack" }
    >;
    open(
      destination:
        | { readonly type: "mission"; readonly missionId: string }
        | { readonly type: "new-mission" },
    ): void;
  }

  export function definePlugin(
    setup: (chef: ChefApp) => void | Promise<void>,
  ): (chef: ChefApp) => void | Promise<void>;
}

declare module "@chef/ui/components/button" {
  import type { ComponentProps, JSX } from "react";

  export function Button(props: ComponentProps<"button">): JSX.Element;
}
