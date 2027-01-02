import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { discoverAndLoadExtensions, ModelRuntime } from "@earendil-works/pi-coding-agent";

const bridge = fileURLToPath(new URL("../extensions/chef-claude-bridge", import.meta.url));

test("the Claude bridge offers the models Claude Code lists before Pi ships them", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "chef-claude-bridge-"));
  const agentDirectory = process.env.PI_CODING_AGENT_DIR;

  process.env.PI_CODING_AGENT_DIR = directory;
  context.after(async () => {
    if (agentDirectory === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = agentDirectory;

    await rm(directory, { recursive: true, force: true });
  });

  await writeFile(
    join(directory, "claude-bridge-models.json"),
    JSON.stringify({
      checkedAt: Date.now(),
      models: ["claude-opus-5-99", "claude-haiku-4-5-20251001", "claude-unknown-1", "opusplan"],
    }),
  );

  const { errors, runtime } = await discoverAndLoadExtensions([bridge], directory, directory);

  assert.deepEqual(errors, []);

  const models = await ModelRuntime.create({
    authPath: join(directory, "auth.json"),
    modelsPath: null,
    allowModelNetwork: false,
  });

  for (const { provider } of runtime.pendingNativeProviderRegistrations)
    models.registerNativeProvider(provider);

  await models.refresh({ allowNetwork: true, providers: ["claude-bridge"] });

  const available = await models.getAvailable("claude-bridge");
  const byId = new Map(available.map((model) => [model.id, model]));
  const added = byId.get("claude-opus-5-99");
  const sibling = byId.get("claude-opus-5-6");

  assert.ok(added && sibling);
  assert.equal(added.name, "Claude Opus 5.99");
  assert.deepEqual(added.thinkingLevelMap, sibling.thinkingLevelMap);
  assert.deepEqual(added.cost, sibling.cost);
  assert.equal(available.filter((model) => model.id.startsWith("claude-haiku-4-5")).length, 1);
  assert.equal(byId.has("claude-unknown-1"), false);
  assert.equal(byId.has("opusplan"), false);
});
