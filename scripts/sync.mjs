import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";

import { problemsOf, readSource, writeSource } from "../lib/catalog.mjs";
import { applyChange, decide, readRegistry } from "../lib/registry.mjs";

const dryRun = process.argv.includes("--dry-run");
const run = (command, ...args) =>
  execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim();

const note = (line) => {
  console.log(line);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${line}\n`);
};

const valid = (source) => {
  const problems = problemsOf(source);

  if (problems.length > 0) throw new Error(problems.join("\n"));

  return source;
};

const registry = process.env.REGISTRY_URL;
let source = readSource();
const reviews = [];
const attention = [];
const settled = [];
const failed = [];
const published = [];

for (const connector of source.connectors.filter((item) => item.registry)) {
  try {
    const decision = await decide(connector, await readRegistry(connector.registry, registry));

    if (decision.type === "publish") {
      source = valid(applyChange(source, connector.slug, decision.change));
      published.push(`${connector.name}: ${connector.url} → ${decision.change.url}`);
    }

    if (decision.type === "review") reviews.push({ connector, ...decision });
    else settled.push(connector.slug);

    if (decision.type === "attention") attention.push(decision);
    note(`${connector.name}: ${{ none: "up to date", publish: "new address published", review: "needs a review", attention: "needs a look" }[decision.type]}`);
  } catch (cause) {
    failed.push(connector.name);
    note(`${connector.name}: couldn't be checked. ${cause instanceof Error ? cause.message : cause}`);
  }
}

if (!dryRun) {
  if (published.length > 0) {
    writeSource(source);
    run("git", "add", "connectors.json");
    run("git", "commit", "-m", `Follow the MCP Registry\n\n${published.join("\n")}`);
    run("git", "push", "origin", "HEAD:main");
    appendFileSync(process.env.GITHUB_OUTPUT, "published=true\n");
  }

  const pulls = JSON.parse(
    run("gh", "pr", "list", "--state", "all", "--limit", "500", "--json", "number,state,headRefName,body"),
  );

  const branchOf = (slug) => `registry/${slug}`;

  for (const slug of settled)
    for (const pull of pulls.filter((item) => item.headRefName === branchOf(slug) && item.state === "OPEN"))
      run("gh", "pr", "close", String(pull.number), "--delete-branch", "--comment", "The MCP Registry no longer proposes this change.");

  for (const { connector, change, reasons } of reviews) {
    const branch = branchOf(connector.slug);
    const marker = `<!-- proposal: ${JSON.stringify(change)} -->`;
    const earlier = pulls.filter((pull) => pull.headRefName === branch);

    if (earlier.some((pull) => pull.state !== "MERGED" && pull.body.includes(marker))) continue;

    const title = change === null ? `Remove ${connector.name}: it now needs a key` : `Update how Chef connects to ${connector.name}`;

    run("git", "checkout", "-B", branch, "main");
    writeSource(valid(applyChange(source, connector.slug, change)));
    run("git", "commit", "-am", title);
    run("git", "push", "--force", "origin", branch);
    run("git", "checkout", "main");

    const body = [
      `The MCP Registry entry \`${connector.registry}\` changed. Nothing is published until you merge this.`,
      "",
      ...reasons.map((reason) => `- ${reason}`),
      "",
      "Before merging, connect it in Chef and try a real sign-in: the job can't check that the vendor accepts Chef. If you close this without merging, the job won't propose the same change again.",
      "",
      marker,
    ].join("\n");

    const open = earlier.find((pull) => pull.state === "OPEN");

    if (open) run("gh", "pr", "edit", String(open.number), "--title", title, "--body", body);
    else run("gh", "pr", "create", "--base", "main", "--head", branch, "--title", title, "--body", body);

    run("gh", "workflow", "run", "check.yml", "--ref", branch);
  }

  const titles = new Set(
    JSON.parse(run("gh", "issue", "list", "--state", "all", "--limit", "500", "--json", "title")).map(
      (issue) => issue.title,
    ),
  );

  for (const { title, detail } of attention)
    if (!titles.has(title)) run("gh", "issue", "create", "--title", title, "--body", detail);
}

if (failed.length > 0) process.exit(1);
