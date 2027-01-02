import type { PluginApi } from "@usechef/plugin-sdk/daemon";

export interface Decision {
  readonly id: string;
  readonly text: string;
  readonly reason: string;
  /** Null when it holds for every project. */
  readonly projectId: string | null;
  /** The mission it was made in, or null when the user wrote it. */
  readonly missionId: string | null;
  readonly at: string;
}

export interface NewDecision {
  readonly text: string;
  readonly reason: string;
}

export interface DecisionsApi extends PluginApi {
  methods: {
    list: () => ReadonlyArray<Decision>;
    add: (decision: NewDecision & { readonly projectId: string | null }) => Decision;
    remove: (id: string) => boolean;
  };
  events: { changed: number };
}

const textLimit = 500;

/** Chef doesn't check what a method or a tool receives, so check it here. */
export function decisionFrom({ text, reason }: NewDecision): NewDecision {
  if (typeof text !== "string" || text.trim() === "")
    throw new Error("Say what was decided, in one sentence.");

  const cleaned = { text: text.trim(), reason: typeof reason === "string" ? reason.trim() : "" };

  if (cleaned.text.length > textLimit || cleaned.reason.length > textLimit)
    throw new Error(`Keep the decision and its reason under ${textLimit} characters each.`);

  return cleaned;
}

/** What applies to a project: its own decisions, and the ones for every project. */
export const appliesTo = (decisions: ReadonlyArray<Decision>, projectId: string | null) =>
  projectId === null
    ? decisions
    : decisions.filter((decision) => [null, projectId].includes(decision.projectId));

export const asText = (decisions: ReadonlyArray<Decision>): string =>
  decisions.map(({ text, reason }) => `- ${text}${reason && ` Why: ${reason}`}`).join("\n") ||
  "No decisions yet.";

export const matches = (words: string) => {
  const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);

  return ({ text, reason }: Decision) => {
    const found = `${text} ${reason}`.toLowerCase();

    return wanted.every((word) => found.includes(word));
  };
};
