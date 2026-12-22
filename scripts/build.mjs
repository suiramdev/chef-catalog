import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { logoOf, problemsOf, readSource, root } from "../lib/catalog.mjs";

const source = readSource();
const problems = problemsOf(source);

if (problems.length > 0) throw new Error(problems.join("\n"));

const committed = execFileSync(
  "git",
  ["log", "-1", "--format=%cI", "--", "connectors.json", "logos"],
  { cwd: root, encoding: "utf8" },
).trim();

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
  updatedAt: new Date(committed).toISOString(),
  categories: source.categories,
  connectors,
};

writeFileSync(path.join(output, "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);
writeFileSync(
  path.join(root, "dist", "index.html"),
  '<!doctype html><meta charset="utf-8"><title>Chef catalog</title><p>The connectors Chef lists: <a href="v1/catalog.json">v1/catalog.json</a>.</p>\n',
);
console.log(`Built ${connectors.length} connectors, updated ${catalog.updatedAt}.`);
