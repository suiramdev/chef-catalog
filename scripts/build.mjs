import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { logoOf, problemsOf, readSource, root } from "../lib/catalog.mjs";
import { buildBundle, marketplaceProblems, readMarketplace } from "../lib/marketplace.mjs";

const source = readSource();
const problems = [...problemsOf(source), ...marketplaceProblems(readMarketplace())];

if (problems.length > 0) throw new Error(problems.join("\n"));

const committed = (...paths) => {
  const date = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...paths], {
    cwd: root,
    encoding: "utf8",
  }).trim();

  if (date === "") throw new Error(`Commit ${paths.join(", ")} before building.`);

  return new Date(date).toISOString();
};

const output = path.join(root, "dist", "v1");

rmSync(path.join(root, "dist"), { recursive: true, force: true });
mkdirSync(path.join(output, "logos"), { recursive: true });

const connectors = source.connectors.map((connector) => {
  const logo = logoOf(connector.slug);

  cpSync(path.join(root, logo), path.join(output, logo));

  return {
    ...connector,
    logo: {
      path: logo,
      sha256: createHash("sha256").update(readFileSync(path.join(root, logo))).digest("hex"),
    },
  };
});

const catalog = {
  schemaVersion: 1,
  updatedAt: committed("connectors.json", "logos"),
  categories: source.categories,
  connectors,
};

writeFileSync(path.join(output, "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);
const bundle = buildBundle();
const bundlePath = `marketplace/${bundle.sha256}.json.gz`;

const marketplace = {
  schemaVersion: 1,
  updatedAt: committed("marketplace"),
  bundle: { path: bundlePath, sha256: bundle.sha256, size: bundle.content.length },
};

mkdirSync(path.join(output, "marketplace"));
writeFileSync(path.join(output, bundlePath), bundle.content);
writeFileSync(path.join(output, "marketplace.json"), `${JSON.stringify(marketplace, null, 2)}\n`);

writeFileSync(
  path.join(root, "dist", "index.html"),
  '<!doctype html><meta charset="utf-8"><title>Chef catalog</title><p>What Chef lists: <a href="v1/marketplace.json">v1/marketplace.json</a> and <a href="v1/catalog.json">v1/catalog.json</a>.</p>\n',
);
console.log(`Built ${connectors.length} connectors, updated ${catalog.updatedAt}.`);
console.log(
  `Built the marketplace: ${bundle.files} files, ${Math.ceil(bundle.content.length / 1024)} KB, updated ${marketplace.updatedAt}.`,
);
