import type { Agent, Mission, Snapshot, ThreadEvent } from "@chef/plugin-sdk/app";

export type Ending = "completed" | "failed";

export type StationState = "preparing" | "running" | "awaiting-approval" | Ending;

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

/** The missions that stopped and hold something the user hasn't opened yet. */
export const unopened = (missions: ReadonlyArray<Mission>): ReadonlyArray<Mission> =>
  missions.filter(({ archived, status, unread }) => !archived && status === "idle" && unread);

/** What only Chef's own format says: a mission's number, and whether it is still preparing. */
export function detailsOf(snapshots: ReadonlyArray<Snapshot>) {
  const running = new Set<string>();
  const preparing = new Set<string>();
  const numbers = new Map<string, number>();

  for (const { missions, activity } of snapshots) {
    for (const { id, number } of missions) if (number !== undefined) numbers.set(id, number);

    for (const { missionId, status } of activity)
      (status === "preparing" ? preparing : running).add(missionId);
  }

  return { numbers, preparing: new Set([...preparing].filter((id) => !running.has(id))) };
}

/** How the last run ended, or null when it didn't end by itself. */
export function endingOf(events: ReadonlyArray<ThreadEvent>): Ending | null {
  const last = events.findLast((event) => event.type === "run-status");

  return last?.type === "run-status" && (last.status === "completed" || last.status === "failed")
    ? last.status
    : null;
}

export function stationsOf(
  missions: ReadonlyArray<Mission>,
  agents: ReadonlyArray<Agent>,
  { numbers, preparing }: ReturnType<typeof detailsOf>,
  endings: ReadonlyMap<string, Ending | null>,
): ReadonlyArray<Station> {
  const numberOf = ({ id }: Mission) => numbers.get(id) ?? Number.MAX_SAFE_INTEGER;
  const finished = new Set(unopened(missions));

  const stateOf = (mission: Mission): StationState | null | undefined => {
    if (mission.status === "waiting") return "awaiting-approval";

    if (mission.status === "working") return preparing.has(mission.id) ? "preparing" : "running";

    return finished.has(mission) ? endings.get(mission.id) : null;
  };

  return missions
    .filter(({ archived }) => !archived)
    .toSorted(
      (left, right) =>
        Number(right.serverId === "local") - Number(left.serverId === "local") ||
        left.serverId.localeCompare(right.serverId) ||
        numberOf(left) - numberOf(right),
    )
    .flatMap((mission): ReadonlyArray<Station> => {
      const state = stateOf(mission);

      if (!state) return [];

      const agent = agents.find(({ id, archived }) => id === mission.agentId && !archived);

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
