import type { Api, Model } from "@earendil-works/pi-ai";
import { getModels } from "@earendil-works/pi-ai/compat";
import type { ProviderModelConfig } from "@earendil-works/pi-coding-agent";

import { listedModels } from "./listing";

const standardContext = 200_000;

const shippedModels = (): ReadonlyArray<Model<Api>> =>
  getModels("anthropic").filter((model) => !/-20\d{6}$/.test(model.id));

interface Revision {
  readonly id: string;
  readonly family: string;
  readonly version: number;
  readonly name: string;
}

function revisionOf(listed: string): Revision | undefined {
  const match = /^(claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?)(?:-20\d{6})?(?:\[1m\])?$/.exec(listed);
  const [, id, family, major, minor] = match ?? [];

  if (!id || !family || !major) return undefined;

  return {
    id,
    family,
    version: Number(major) * 100 + Number(minor ?? 0),
    name: `Claude ${family.charAt(0).toUpperCase()}${family.slice(1)} ${major}${minor ? `.${minor}` : ""}`,
  };
}

// Claude Code lists a model before Pi ships it. Its limits, thinking and price come from the closest earlier model of the same family until Pi has its own. A family Pi doesn't know is left out.
function inherited(
  { id, family, version, name }: Revision,
  shipped: ReadonlyArray<Model<Api>>,
): Model<Api> | undefined {
  const sibling = shipped
    .flatMap((model) => {
      const known = revisionOf(model.id);

      return known?.family === family && known.version < version
        ? [{ model, version: known.version }]
        : [];
    })
    .sort((left, right) => right.version - left.version)[0]?.model;

  return sibling && { ...sibling, id, name };
}

function anthropicModels(): ReadonlyArray<Model<Api>> {
  const shipped = shippedModels();
  const models = new Map(shipped.map((model) => [model.id, model]));

  for (const listed of listedModels()) {
    const revision = revisionOf(listed);
    const model =
      revision && !models.has(revision.id) ? inherited(revision, shipped) : undefined;

    if (model) models.set(model.id, model);
  }

  return [...models.values()];
}

export function bridgeModels(): ProviderModelConfig[] {
  return anthropicModels().map((model) => ({
    id: model.id,
    name: model.name.replace(/ \(latest\)$/, ""),
    reasoning: model.reasoning,
    thinkingLevelMap: model.thinkingLevelMap,
    input: model.input,
    contextWindow: Math.min(model.contextWindow, standardContext),
    maxTokens: model.maxTokens,
    cost: model.cost,
  }));
}

export function anthropicModel(model: Model<Api>): Model<Api> {
  const catalog = anthropicModels().find((candidate) => candidate.id === model.id);

  return {
    ...catalog,
    ...model,
    api: "anthropic-messages",
    baseUrl: "https://api.anthropic.com",
    compat: {
      ...catalog?.compat,
      ...model.compat,
      supportsMidConvoSystemMessages: false,
      supportsMidConvoToolChanges: false,
      supportsMidConvoEffort: false,
    },
  };
}
