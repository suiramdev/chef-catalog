import { problemsOf, readSource } from "../lib/catalog.mjs";
import { marketplaceProblems, readMarketplace } from "../lib/marketplace.mjs";

const source = readSource();
const marketplace = readMarketplace();
const problems = [...problemsOf(source), ...marketplaceProblems(marketplace)];

for (const problem of problems) console.error(problem);

if (problems.length > 0) process.exit(1);

console.log(
  `${source.connectors.length} connectors, ${marketplace.agents.length} agents, ${marketplace.skills.length} skills, ${marketplace.packs.length} packs and ${marketplace.plugins.length} plug-ins are valid.`,
);
