import assert from "node:assert/strict";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";

import { buildBundle, marketplaceProblems, readMarketplace } from "../lib/marketplace.mjs";

test("the marketplace is valid", () => {
  assert.deepEqual(marketplaceProblems(readMarketplace()), []);
});

test("problems name the entry", () => {
  const manifest = structuredClone(readMarketplace());

  manifest.agents[0].requires = ["missing-skill"];
  manifest.skills[0].slug = "not-a-folder";

  const problems = marketplaceProblems(manifest).join("\n");

  assert.match(problems, /agents\/dr-eggbot: it requires missing-skill/);
  assert.match(problems, /skills\/not-a-folder: SKILL\.md is missing/);
});

test("the bundle holds every file and keeps scripts executable", () => {
  const { files } = JSON.parse(gunzipSync(buildBundle().content));
  const paths = new Set(files.map((file) => file.path));

  for (const { slug } of readMarketplace().agents) assert.ok(paths.has(`agents/${slug}.md`));

  assert.ok(paths.has("catalog.json"));
  assert.ok(
    files.find((file) => file.path === "skills/webapp-testing/scripts/with_server.py").executable,
  );
});
