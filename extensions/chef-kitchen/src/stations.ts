import type { Mission, Snapshot, ThreadEvent } from "@chef/plugin-sdk/app";

export type Ending = "completed" | "failed";

export type StationState = Snapshot["activity"][number]["status"] | Ending;

export interface Station {
  readonly missionId: string;
  readonly mission: string;
  readonly agentId: string | null;
  readonly agent: string;
  readonly state: StationState;
}

export const stateLabels: Record<StationState, string> = {
  preparing: "Preparing",
  running: "Cooking",
  "awaiting-approval": "Waiting for your approval",
  completed: "Finished",
  failed: "Failed",
};

const rank = { preparing: 0, running: 1, "awaiting-approval": 2 } as const;

export function activeStates({ activity }: Snapshot) {
  const states = new Map<string, keyof typeof rank>();

  for (const { missionId, status } of activity) {
    const known = states.get(missionId);

    if (known === undefined || rank[status] > rank[known]) states.set(missionId, status);
  }

  return states;
}

const unread = (item: Pick<Mission, "lastActivityAt" | "lastReadAt">) =>
  item.lastReadAt === null || item.lastReadAt < item.lastActivityAt;

/** The missions that aren't running and hold something the user hasn't opened yet. */
export function unopened(snapshot: Snapshot): ReadonlyArray<Mission> {
  const active = activeStates(snapshot);

  return snapshot.missions.filter((mission) => {
    if (mission.archivedAt !== null || mission.harnessId === null || active.has(mission.id))
      return false;

    const threads = snapshot.threads.filter((thread) => thread.missionId === mission.id);

    return threads.length === 0 ? unread(mission) : threads.some(unread);
  });
}

/** How the last run ended, or null when it didn't end by itself. */
export function endingOf(events: ReadonlyArray<ThreadEvent>): Ending | null {
  const last = events.findLast((event) => event.type === "run-status");

  return last?.type === "run-status" && (last.status === "completed" || last.status === "failed")
    ? last.status
    : null;
}

export function stationsOf(
  snapshots: ReadonlyArray<Snapshot>,
  endings: ReadonlyMap<string, Ending | null>,
): ReadonlyArray<Station> {
  return snapshots.flatMap((snapshot) => {
    const active = activeStates(snapshot);
    const waiting = new Set(unopened(snapshot).map((mission) => mission.id));

    return snapshot.missions
      .filter((mission) => mission.archivedAt === null)
      .toSorted(
        (left, right) =>
          (left.number ?? Infinity) - (right.number ?? Infinity) || left.id.localeCompare(right.id),
      )
      .flatMap((mission): ReadonlyArray<Station> => {
        const ending = waiting.has(mission.id) ? endings.get(mission.id) : undefined;
        const state = active.get(mission.id) ?? ending;

        if (!state) return [];

        const agent = snapshot.bots.find(
          (bot) => bot.id === mission.ownerBotId && bot.archivedAt === null,
        );

        return [
          {
            missionId: mission.id,
            mission: mission.name,
            agentId: agent?.id ?? null,
            agent: agent?.name ?? "Pi",
            state,
          },
        ];
      });
  });
}

const summaryWords: ReadonlyArray<readonly [StationState, string]> = [
  ["awaiting-approval", "waiting for you"],
  ["running", "cooking"],
  ["preparing", "preparing"],
  ["completed", "finished"],
  ["failed", "failed"],
];

export const summaryOf = (stations: ReadonlyArray<Station>): string =>
  summaryWords
    .flatMap(([state, words]) => {
      const count = stations.filter((station) => station.state === state).length;

      return count > 0 ? [`${count} ${words}`] : [];
    })
    .join(" · ");
