import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../", import.meta.url));

export const sourceFile = path.join(root, "connectors.json");

export const readSource = () => JSON.parse(readFileSync(sourceFile, "utf8"));

export const writeSource = (source) =>
  writeFileSync(sourceFile, `${JSON.stringify(source, null, 2)}\n`);

export const logoOf = (slug) => `logos/${slug}.svg`;

const slugPattern = /^[a-z0-9][a-z0-9-]{0,63}$/;
const registryPattern = /^[A-Za-z0-9.-]+\/[A-Za-z0-9._-]+$/;
const logoLimit = 64 * 1024;
const fields = new Set([
  "slug",
  "name",
  "summary",
  "description",
  "category",
  "author",
  "url",
  "signIn",
  "setup",
  "registry",
]);

export function addressProblem(value) {
  if (typeof value !== "string" || value.length > 2048 || !URL.canParse(value))
    return "isn't a URL";

  const url = new URL(value);

  if (url.username || url.password || url.hash || /[\s{}]/.test(value))
    return "has a user name, a password, a fragment or a placeholder";

  if (url.protocol === "https:") return null;

  return url.protocol === "http:" && url.hostname === "127.0.0.1"
    ? null
    : "must use https, or http on 127.0.0.1";
}

export function problemsOf(source, directory = root) {
  const problems = [];
  const categories = new Set();
  const slugs = new Set();
  const text = (value, limit) =>
    typeof value === "string" && value.trim() !== "" && value.length <= limit;

  for (const { slug, label } of source.categories ?? []) {
    if (!slugPattern.test(slug) || !text(label, 64)) problems.push(`Category ${slug} is invalid.`);
    categories.add(slug);
  }

  if (!Array.isArray(source.connectors) || source.connectors.length === 0)
    return [...problems, "The catalog lists no connectors."];

  for (const connector of source.connectors) {
    const { slug } = connector;
    const say = (problem) => problems.push(`${slug}: ${problem}`);

    if (typeof slug !== "string" || !slugPattern.test(slug)) say("the slug is invalid.");
    if (slugs.has(slug)) say("the slug is used twice.");
    slugs.add(slug);

    for (const field of ["name", "summary", "description", "author"])
      if (!text(connector[field], 512)) say(`${field} is missing or longer than 512 characters.`);

    if (!categories.has(connector.category)) say(`the category ${connector.category} isn't listed.`);
    if (typeof connector.signIn !== "boolean") say("signIn must be true or false.");
    if (connector.setup !== undefined && !text(connector.setup, 512)) say("setup is invalid.");
    if (connector.registry !== undefined && !registryPattern.test(connector.registry))
      say("registry isn't a server name such as com.notion/mcp.");

    const address = addressProblem(connector.url);

    if (address) say(`the address ${address}.`);

    for (const field of Object.keys(connector))
      if (!fields.has(field)) say(`${field} isn't a known field.`);

    const logo = path.join(directory, logoOf(slug));

    if (!existsSync(logo)) say(`${logoOf(slug)} is missing.`);
    else if (statSync(logo).size > logoLimit) say("the logo is larger than 64 KB.");
    else if (/<script|\son\w+=|<foreignObject|(?:href|src)\s*=\s*["'](?!#)/i.test(readFileSync(logo, "utf8")))
      say("the logo runs a script or loads another file.");
  }

  return problems;
}
