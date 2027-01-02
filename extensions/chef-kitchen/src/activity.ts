import type { Mission, Snapshot, ThreadEvent } from "@usechef/plugin-sdk/app";

export type Place = "pantry" | "prep" | "stove" | "board" | "door" | "sink" | "pass";

export interface Doing {
  readonly place: Place;
  /** What fits above a cook's head. */
  readonly short: string;
  readonly text: string;
}

export interface Helper extends Doing {
  readonly runId: string;
}

interface Run {
  readonly child: boolean;
  readonly doing: Doing | null;
}

export type Runs = ReadonlyMap<string, Run>;

type ToolEvent = Extract<ThreadEvent, { type: "tool-activity" }>;

const places: Readonly<Record<string, Place>> = {
  read: "pantry",
  view: "pantry",
  grep: "pantry",
  find: "pantry",
  glob: "pantry",
  search: "pantry",
  ls: "pantry",
  list: "pantry",
  edit: "prep",
  multiedit: "prep",
  apply_patch: "prep",
  write: "prep",
  create: "prep",
  bash: "stove",
  shell: "stove",
  powershell: "stove",
  exec: "stove",
  websearch: "door",
  web_search: "door",
  webfetch: "door",
  web_fetch: "door",
  fetch: "door",
};

const atTheBoard: Readonly<Record<string, Pick<Doing, "short" | "text">>> = {
  todowrite: { short: "Planning", text: "Updating the plan" },
  todo_write: { short: "Planning", text: "Updating the plan" },
  update_plan: { short: "Planning", text: "Updating the plan" },
  update_tasks: { short: "Planning", text: "Updating the plan" },
  run_subagents: { short: "Delegating", text: "Waiting for helpers" },
  delegate: { short: "Delegating", text: "Waiting for helpers" },
  task: { short: "Delegating", text: "Waiting for helpers" },
};

const baseName = (path: string) => path.split(/[\\/]/).filter(Boolean).at(-1) ?? path;

export function doingOf({ toolName, operation }: Pick<ToolEvent, "toolName" | "operation">): Doing {
  const name = toolName.toLowerCase();
  const place = places[name] ?? "board";
  const file = operation.path ? baseName(operation.path) : null;
  const command = operation.command?.replace(/\s+/g, " ").trim();

  if (place === "pantry") {
    if (operation.pattern)
      return { place, short: operation.pattern, text: `Searching for ${operation.pattern}` };

    return { place, short: file ?? "Reading", text: `Reading ${file ?? "files"}` };
  }

  if (place === "prep")
    return { place, short: file ?? "Editing", text: `Editing ${file ?? "files"}` };

  if (place === "stove")
    return { place, short: command || "Running", text: `Running ${command || "a command"}` };

  if (place === "door") return { place, short: "Web", text: "Looking on the web" };

  return { place, ...(atTheBoard[name] ?? { short: toolName, text: `Using ${toolName}` }) };
}

const over = new Set(["completed", "failed", "cancelled", "interrupted"]);
const begun = new Set(["pending", "running"]);

/** Follows each run of a conversation: the agent's own, and those of the helpers it calls. */
export function follow(runs: Runs, events: ReadonlyArray<ThreadEvent>): Runs {
  const next = new Map(runs);

  for (const event of events) {
    const run = next.get(event.runId) ?? { child: false, doing: null };

    if (event.type === "run-started") next.set(event.runId, { ...run, child: true });
    else if (event.type === "run-status" && over.has(event.status)) next.delete(event.runId);
    else if (event.type === "tool-activity" && begun.has(event.status))
      next.set(event.runId, { ...run, doing: doingOf(event) });
  }

  return next;
}

const thinking: Doing = { place: "board", short: "Thinking", text: "Thinking" };

export const ownWork = (runs: Runs): Doing =>
  [...runs.values()].findLast(({ child }) => !child)?.doing ?? thinking;

export const helpersOf = (runs: Runs): ReadonlyArray<Helper> =>
  [...runs].flatMap(([runId, { child, doing }]) =>
    child ? [{ runId, ...(doing ?? thinking) }] : [],
  );

export type OrderState = "waiting" | "working" | "ready" | "burnt";

export interface Order extends Doing {
  readonly missionId: string;
  readonly mission: string;
  readonly agentId: string | null;
  readonly agent: string;
  readonly avatar: string;
  readonly state: OrderState;
  readonly helpers: ReadonlyArray<Helper>;
}

const stateRank: Readonly<Record<OrderState, number>> = {
  waiting: 0,
  working: 1,
  burnt: 2,
  ready: 3,
};

export function stateOf({ status, lastRun, unread }: Mission): OrderState | null {
  if (status !== "idle") return status;
  if (!unread) return null;

  return lastRun?.result === "completed" ? "ready" : lastRun?.result === "failed" ? "burnt" : null;
}

const fixed: Readonly<Record<Exclude<OrderState, "working">, Doing>> = {
  waiting: { place: "pass", short: "Needs you", text: "Needs you" },
  ready: { place: "pass", short: "Ready", text: "Ready to review" },
  burnt: { place: "pass", short: "Failed", text: "Failed" },
};

const preparing: Doing = { place: "sink", short: "Getting ready", text: "Getting ready" };

export function ordersOf(
  missions: ReadonlyArray<Mission>,
  snapshots: ReadonlyArray<Snapshot>,
  watched: ReadonlyMap<string, Runs>,
): ReadonlyArray<Order> {
  const agents = new Map(snapshots.flatMap(({ bots }) => bots.map((bot) => [bot.id, bot])));

  return missions
    .flatMap((mission): ReadonlyArray<Order & { at: string }> => {
      const state = mission.archived ? null : stateOf(mission);

      if (!state) return [];

      const agent = mission.agentId === null ? undefined : agents.get(mission.agentId);
      const runs = watched.get(mission.id) ?? new Map();
      const doing =
        state !== "working" ? fixed[state] : mission.preparing ? preparing : ownWork(runs);

      return [
        {
          ...doing,
          missionId: mission.id,
          mission: mission.name,
          agentId: agent?.id ?? null,
          agent: agent?.name ?? "Pi",
          avatar: agent ? (agent.avatar ?? agent.id) : "chef",
          state,
          helpers: state === "waiting" || state === "working" ? helpersOf(runs) : [],
          at: mission.lastActivityAt,
        },
      ];
    })
    .toSorted(
      (left, right) =>
        stateRank[left.state] - stateRank[right.state] ||
        (left.state === "working"
          ? left.missionId.localeCompare(right.missionId)
          : right.at.localeCompare(left.at)),
    );
}
