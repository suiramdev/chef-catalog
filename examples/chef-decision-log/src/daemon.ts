import { randomUUID } from "node:crypto";
import { realpath } from "node:fs/promises";
import path from "node:path";

import { definePlugin } from "@usechef/plugin-sdk/daemon";

import {
  appliesTo,
  asText,
  type Decision,
  type DecisionsApi,
  decisionFrom,
  type NewDecision,
} from "./decisions.ts";

const inside = (folder: string, parent: string) => {
  const relative = path.relative(parent, folder);

  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
};

const real = (folder: string) => realpath(folder).catch(() => folder);

export default definePlugin<DecisionsApi>((chef) => {
  const saved = async () => (await chef.storage.get<ReadonlyArray<Decision>>("decisions")) ?? [];

  // One change at a time, so two agents that record together don't lose a decision.
  let last: Promise<unknown> = Promise.resolve();

  const change = (edit: (decisions: ReadonlyArray<Decision>) => ReadonlyArray<Decision>) => {
    const changed = last.then(async () => {
      const decisions = edit(await saved());

      await chef.storage.set("decisions", decisions);
      chef.emit("changed", decisions.length);
    });

    last = changed.catch(() => undefined);

    return changed;
  };

  const add = async (decision: Omit<Decision, "id" | "at">) => {
    const added = { ...decision, id: randomUUID(), at: new Date().toISOString() };

    await change((decisions) => [...decisions, added]);

    return added;
  };

  /** The mission an agent works in, from the folder it runs in. A chat with an agent has none. */
  const missionAt = async (folder: string) => {
    const here = await real(folder);

    for (const mission of await chef.missions())
      for (const workspace of mission.workspaces)
        if (inside(here, await real(workspace.path))) return mission;

    return undefined;
  };

  chef.method("list", saved, { access: "read" });

  chef.method(
    "add",
    (decision) =>
      add({
        ...decisionFrom(decision),
        projectId: typeof decision.projectId === "string" ? decision.projectId : null,
        missionId: null,
      }),
    { access: "operate" },
  );

  chef.method(
    "remove",
    async (id) => {
      let found = false;

      await change((decisions) =>
        decisions.filter((decision) => {
          const kept = decision.id !== id;

          found ||= !kept;

          return kept;
        }),
      );

      return found;
    },
    { access: "operate" },
  );

  const folder = {
    type: "string",
    description: "The full path of the folder you work in. It says which project this is for.",
  };

  const missionFrom = async (input: unknown) =>
    typeof input === "string" && path.isAbsolute(input) ? missionAt(input) : undefined;

  chef.tool<NewDecision & { readonly folder?: unknown; readonly everywhere?: unknown }>({
    name: "record_decision",
    label: "Record a decision",
    description:
      "Record a decision the user made, so that later missions in this project follow it.",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string", description: "What was decided, in one sentence" },
        reason: { type: "string", description: "The reason the user gave, or an empty string" },
        folder,
        everywhere: {
          type: "boolean",
          description: "True when the user said it holds for all their projects",
        },
      },
      required: ["text", "reason", "folder"],
    },
    async run({ folder, everywhere, ...input }) {
      const checked = decisionFrom(input);
      const mission = await missionFrom(folder);
      const decision = await add({
        ...checked,
        projectId: everywhere === true ? null : (mission?.projectId ?? null),
        missionId: mission?.id ?? null,
      });

      return `Recorded for ${decision.projectId === null ? "every project" : "this project"}: ${decision.text}`;
    },
  });

  chef.tool<{ readonly folder?: unknown }>({
    name: "list_decisions",
    label: "List decisions",
    description: "List the decisions the user made that apply to this project.",
    parameters: { type: "object", properties: { folder }, required: ["folder"] },
    run: async ({ folder }) =>
      asText(appliesTo(await saved(), (await missionFrom(folder))?.projectId ?? null)),
  });

  chef.skills("../skills");
});
