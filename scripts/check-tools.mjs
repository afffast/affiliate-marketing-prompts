// Check that each tool that a prompt names exists in the OpenAPI file of AffFast (the MCP server has one tool for each
// operation). Needs the network. Run: npm run check:tools
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { readContent } from "./lib.mjs";

const URL_OPENAPI = "https://raw.githubusercontent.com/afffast/openapi/main/openapi/openapi.yaml";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const snake = (id) => id.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();

const response = await fetch(URL_OPENAPI);
if (!response.ok) {
  console.error(`Cannot read ${URL_OPENAPI}: HTTP ${response.status}`);
  process.exit(1);
}
const spec = parse(await response.text());
const tools = new Set(["search_docs", "read_doc"]);
for (const ops of Object.values(spec.paths)) {
  for (const op of Object.values(ops)) if (op?.operationId) tools.add(snake(op.operationId));
}
const problems = readContent(join(root, "prompts")).prompts.flatMap((p) =>
  p.tools.filter((t) => !tools.has(t)).map((t) => `${p.path}: the tool "${t}" does not exist`),
);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`OK: each tool exists (${tools.size} tools).`);
