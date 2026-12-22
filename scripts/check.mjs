import { problemsOf, readSource } from "../lib/catalog.mjs";

const source = readSource();
const problems = problemsOf(source);

for (const problem of problems) console.error(problem);

if (problems.length > 0) process.exit(1);

console.log(`${source.connectors.length} connectors are valid.`);
