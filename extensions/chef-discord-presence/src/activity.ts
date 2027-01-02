import type { Mission, Project } from "@usechef/plugin-sdk/daemon";

export interface Activity {
  readonly details: string;
  readonly state?: string;
  readonly timestamps?: { readonly start: number };
  readonly buttons: ReadonlyArray<{ readonly label: string; readonly url: string }>;
}

/** Leads to Chef itself, never to the user's own work. */
const buttons = [{ label: "Chef on GitHub", url: "https://github.com/suiramdev/chef" }];

export type Starts = ReadonlyMap<string, number>;

const open = ({ archived, status }: Mission) => !archived && status !== "idle";

/** When each mission at work was first seen. One that waits for the user keeps its start. */
export const startsOf = (missions: ReadonlyArray<Mission>, before: Starts, now: number): Starts =>
  new Map(missions.filter(open).map(({ id }) => [id, before.get(id) ?? now]));

/** The project of the working missions, or null unless they all share one. */
const sharedProject = (working: ReadonlyArray<Mission>, projects: ReadonlyArray<Project>) => {
  const [id, ...others] = new Set(working.map(({ projectId }) => projectId));

  return others.length === 0 ? (projects.find((project) => project.id === id) ?? null) : null;
};

/** What Discord shows, or null for nothing. Pass projects only when their name may be shown. */
export function activityOf(
  missions: ReadonlyArray<Mission>,
  starts: Starts,
  projects: ReadonlyArray<Project>,
): Activity | null {
  const active = missions.filter(open);
  const working = active.filter(({ status }) => status === "working");

  if (active.length === 0) return null;
  if (working.length === 0) return { details: "Waiting for the chef", buttons };

  const project = sharedProject(working, projects);

  return {
    details: `Cooking ${working.length} ${working.length === 1 ? "mission" : "missions"}`,
    // Discord refuses a longer text.
    ...(project && { state: `Project: ${project.name}`.slice(0, 128) }),
    timestamps: { start: Math.min(...working.flatMap(({ id }) => starts.get(id) ?? [])) },
    buttons,
  };
}
