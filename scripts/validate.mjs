// Check the files in prompts/ and the skills. Run: npm run validate
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { readContent } from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { errors, prompts, categories } = readContent(join(root, "prompts"));

// Each skill is a folder in skills/ with a SKILL.md. Its front matter has a name that equals the folder name.
const skillsDir = join(root, "skills");
for (const entry of readdirSync(skillsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const file = join(skillsDir, entry.name, "SKILL.md");
  if (!existsSync(file)) {
    errors.push(`skills/${entry.name}: SKILL.md is missing`);
    continue;
  }
  const match = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(file, "utf8"));
  const meta = match ? parse(match[1]) : undefined;
  if (!meta || meta.name !== entry.name)
    errors.push(`skills/${entry.name}/SKILL.md: name must be "${entry.name}"`);
  else if (
    typeof meta.description !== "string" ||
    meta.description.length < 40 ||
    meta.description.length > 1024
  ) {
    errors.push(`skills/${entry.name}/SKILL.md: description must have 40 to 1024 characters`);
  }
}

if (errors.length > 0) {
  console.error(`${errors.length} problem(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`OK: ${prompts.length} prompts in ${categories.length} categories.`);
