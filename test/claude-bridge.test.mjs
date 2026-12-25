import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { discoverAndLoadExtensions, ModelRuntime } from "@earendil-works/pi-coding-agent";

const bridge = fileURLToPath(new URL("../extensions/chef-claude-bridge", import.meta.url));

test("the Claude bridge is ready to use and never asks for an API key", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "chef-claude-bridge-"));

  context.after(() => rm(directory, { recursive: true, force: true }));

  const { extensions, errors, runtime } = await discoverAndLoadExtensions(
    [bridge],
    directory,
    directory,
  );

  assert.deepEqual(errors, []);
  assert.equal(extensions.length, 1);

  const models = await ModelRuntime.create({
    authPath: join(directory, "auth.json"),
    modelsPath: null,
    allowModelNetwork: false,
  });

  for (const { name, config } of runtime.pendingProviderRegistrations)
    models.registerProvider(name, config);
  for (const { provider } of runtime.pendingNativeProviderRegistrations ?? [])
    models.registerNativeProvider(provider);

  await models.refresh({ allowNetwork: false });

  const provider = models.getProvider("claude-bridge");

  assert.ok(provider);
  assert.equal(provider.auth.apiKey?.login, undefined);
  assert.equal(provider.auth.oauth, undefined);
  assert.equal(models.getProviderAuthStatus("claude-bridge").configured, true);

  const available = (await models.getAvailable()).filter(
    (model) => model.provider === "claude-bridge",
  );

  assert.ok(available.some((model) => model.id === "claude-opus-5-6"));
});
