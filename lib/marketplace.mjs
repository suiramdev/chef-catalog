import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

import { root } from "./catalog.mjs";

export const marketplaceRoot = path.join(root, "marketplace");

export const readMarketplace = (directory = marketplaceRoot) =>
  JSON.parse(readFileSync(path.join(directory, "catalog.json"), "utf8"));

const slugPattern = /^[a-z0-9][a-z0-9-]{0,63}$/;

const pluginParts = ["app", "daemon"];

export const bundleLimit = 16 * 1024 * 1024;

const nameOf = (file) =>
  /^---\n[\s\S]*?^name:\s*["']?([^"'\n]+?)["']?\s*$[\s\S]*?^---$/m.exec(
    readFileSync(file, "utf8"),
  )?.[1];

export function marketplaceProblems(manifest, directory = marketplaceRoot) {
  const problems = [];
  const text = (value, limit = 512) =>
    typeof value === "string" && value.trim() !== "" && value.length <= limit;

  if (manifest.schemaVersion !== 1) problems.push("schemaVersion must be 1.");
  if (!text(manifest.catalogVersion, 64)) problems.push("catalogVersion is missing.");

  const categories = new Set((manifest.categories ?? []).map(({ slug }) => slug));
  const skills = new Set([...manifest.skills, ...manifest.packs].map(({ slug }) => slug));

  // Versions of Chef without Chef plug-ins read `plugins` and can't run one, so
  // these have a list of their own, which those versions ignore.
  for (const { slug, source } of manifest.chefPlugins ?? [])
    if (manifest.plugins.some((plugin) => plugin.slug === slug || plugin.source === source))
      problems.push(`chefPlugins/${slug}: it is also in plugins, which older versions offer.`);

  for (const kind of ["agents", "skills", "packs", "plugins", "chefPlugins"]) {
    const slugs = new Set();

    for (const entry of manifest[kind] ?? []) {
      const { slug } = entry;
      const say = (problem) => problems.push(`${kind}/${slug}: ${problem}`);

      if (typeof slug !== "string" || !slugPattern.test(slug)) say("the slug is invalid.");
      if (slugs.has(slug)) say("the slug is used twice.");
      slugs.add(slug);

      for (const field of ["summary", "description", "author", "license"])
        if (!text(entry[field])) say(`${field} is missing or longer than 512 characters.`);

      if (kind === "chefPlugins") {
        if (!text(entry.name, 64)) say("name is missing or longer than 64 characters.");
        if (!text(entry.sdk, 64)) say("sdk is missing: copy it from the plug-in's package.json.");
        if (
          !Array.isArray(entry.parts) ||
          entry.parts.length === 0 ||
          !entry.parts.every((part) => pluginParts.includes(part))
        )
          say(`parts must list one or more of ${pluginParts.join(", ")}.`);
        if (entry.example !== undefined && typeof entry.example !== "boolean")
          say("example must be true or false.");
      }

      if (kind === "plugins" || kind === "chefPlugins") {
        if (!text(entry.source)) say("source is missing.");
        continue;
      }

      if (!text(entry.version, 64)) say("version is missing.");
      if (!categories.has(entry.category)) say(`the category ${entry.category} isn't listed.`);
    }
  }

  for (const { slug } of manifest.packs)
    if (manifest.skills.some((skill) => skill.slug === slug))
      problems.push(`packs/${slug}: a skill has the same slug.`);

  for (const { slug, requires } of manifest.agents) {
    if (!existsSync(path.join(directory, "agents", `${slug}.md`)))
      problems.push(`agents/${slug}: agents/${slug}.md is missing.`);

    for (const required of requires)
      if (!skills.has(required))
        problems.push(`agents/${slug}: it requires ${required}, which isn't listed.`);
  }

  const checkSkill = (folder, name) => {
    const file = path.join(directory, folder, "SKILL.md");

    if (!existsSync(file)) problems.push(`${folder}: SKILL.md is missing.`);
    else if (nameOf(file) !== name) problems.push(`${folder}: SKILL.md must be named ${name}.`);
  };

  for (const { slug } of manifest.skills) checkSkill(`skills/${slug}`, slug);

  for (const { slug } of manifest.packs) {
    const folder = path.join(directory, "packs", slug, "skills");
    const names = existsSync(folder) ? readdirSync(folder) : [];

    if (names.length === 0) problems.push(`packs/${slug}: it has no skills.`);

    for (const name of names) checkSkill(`packs/${slug}/skills/${name}`, `${slug}-${name}`);
  }

  return problems;
}

const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: bundleLimit });

export function buildBundle() {
  const files = git("ls-files", "-s", "-z", "--", "marketplace")
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const [, mode, name] = /^(\d+) \S+ \d\t(.+)$/s.exec(line);

      if (mode !== "100644" && mode !== "100755") throw new Error(`${name} isn't a plain file.`);

      return {
        path: name.slice("marketplace/".length),
        executable: mode === "100755",
        content: readFileSync(path.join(root, name)).toString("base64"),
      };
    });

  const content = gzipSync(JSON.stringify({ schemaVersion: 1, files }), { level: 9 });

  if (content.length > bundleLimit) throw new Error("The bundle is larger than Chef accepts.");

  return { content, files: files.length, sha256: createHash("sha256").update(content).digest("hex") };
}
