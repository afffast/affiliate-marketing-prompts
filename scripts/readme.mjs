// Write the list of the prompts into README.md, between the markers. Run: npm run readme
// With --check, change nothing and fail when README.md is not current (the CI runs this).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readContent } from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readmePath = join(root, "README.md");
const START = "<!-- prompts:start -->";
const END = "<!-- prompts:end -->";
const UTM = "utm_source=github&utm_medium=readme&utm_campaign=affiliate-marketing-prompts";
const SITE = (path) => `https://afffast.com${path}?${UTM}`;

const { categories, prompts, errors } = readContent(join(root, "prompts"));
if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const cell = (text) => text.replace(/\|/g, "\\|");
function section(category, level) {
  const list = prompts.filter((p) => p.category === category.id);
  const lines = [`${"#".repeat(level)} ${category.title}`, "", category.text, ""];
  lines.push(
    category.works_with === "any" ? "| Prompt | What it does |" : "| Prompt | Tools it uses |",
  );
  lines.push("| --- | --- |");
  for (const p of list) {
    const link = `[${cell(p.title)}](prompts/${p.path})`;
    lines.push(
      `| ${link} | ${cell(category.works_with === "any" ? (p.description ?? "") : p.tools.map((t) => `\`${t}\``).join(", "))} |`,
    );
  }
  lines.push("");
  if (category.callout) {
    lines.push(`> **Use your real data.** ${category.callout} [Try AffFast](${SITE("/ai")})`, "");
  }
  lines.push(`More on the website: [${category.title}](${SITE(`/ai/prompts/${category.id}`)})`, "");
  return lines;
}

const any = categories.filter((c) => c.works_with === "any");
const data = categories.filter((c) => c.works_with === "afffast");
const anyCount = prompts.filter((p) => any.some((c) => c.id === p.category)).length;
const body = [
  `**${prompts.length} prompts in ${categories.length} categories.** ${anyCount} work in any AI app. The others read your own data with AffFast.`,
  "",
  "## Prompts for any AI app",
  "",
  "They need no account and no setup. Open a file, copy the text, paste it into ChatGPT, Claude or Gemini.",
  "",
  ...any.flatMap((c) => section(c, 3)),
  "## Prompts for your own affiliate data",
  "",
  `These prompts ask your AI app about your sales, clicks, programs and payouts. They need [AffFast](${SITE("/ai")}) connected to the app (a hosted MCP server, sign in with OAuth). Each prompt names the tools that it uses.`,
  "",
  ...data.flatMap((c) => section(c, 3)),
].join("\n");

const current = readFileSync(readmePath, "utf8");
const from = current.indexOf(START);
const to = current.indexOf(END);
if (from === -1 || to === -1 || to < from) {
  console.error(`README.md must have the markers ${START} and ${END}.`);
  process.exit(1);
}
const next = `${current.slice(0, from + START.length)}\n\n${body}\n${current.slice(to)}`;
if (process.argv.includes("--check")) {
  if (next !== current) {
    console.error("README.md is not current. Run: npm run readme");
    process.exit(1);
  }
  console.log("README.md is current.");
} else {
  writeFileSync(readmePath, next);
  console.log("README.md written.");
}
