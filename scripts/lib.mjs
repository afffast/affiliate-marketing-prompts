// The shared code of the prompt library: read the files of `content/`, check them, and make a hash of them.
//
// The master copy of the prompts is the public repo afffast/affiliate-marketing-prompts (folder `prompts/`). This
// repo keeps a copy in `content/`. The public repo uses this same file to check a pull request, so the rules are in
// one place. The file has no import from this repo.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** A prompt works as it is. A character like these shows a value that the reader must fill in. */
export const PLACEHOLDER = /[<>[\]{}]/;
export const WORKS_WITH = ["any", "afffast"];

const PROMPT_KEYS = new Set(["title", "description", "tools", "built_in", "write", "order"]);
/** A prompt without `order` comes after the prompts that have one. */
const LAST = 1000;
const CATEGORY_KEYS = new Set(["id", "title", "mark", "text", "works_with", "callout"]);
const LIMITS = { title: 70, description: 160, text: 1200, categoryText: 160 };

/**
 * Read `dir` (the folder with `categories.json` and one folder for each category) and check it.
 * Returns the categories, the prompts and a list of problems. A problem is a short sentence with a path.
 */
export function readContent(dir) {
  const errors = [];
  const fail = (path, message) => errors.push(`${path}: ${message}`);
  const categories = readCategories(dir, fail);
  const prompts = [];
  const slugs = new Map();
  const entries = readdirSync(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith("."));
  for (const entry of entries) {
    if (entry.name === "categories.json") continue;
    const category = categories.find((c) => c.id === entry.name);
    if (!entry.isDirectory())
      fail(entry.name, "unexpected file. Prompts are in a folder with the id of a category");
    else if (!category) fail(entry.name, "this folder is not a category of categories.json");
    else prompts.push(...readFolder(dir, category, slugs, fail));
  }
  for (const category of categories) {
    if (!prompts.some((p) => p.category === category.id))
      fail(category.id, "this category has no prompt");
  }
  // The order of the categories, then `order`, then the name.
  const rank = (p) => categories.findIndex((c) => c.id === p.category);
  prompts.sort(
    (a, b) =>
      rank(a) - rank(b) || (a.order ?? LAST) - (b.order ?? LAST) || a.path.localeCompare(b.path),
  );
  return { categories, prompts, errors };
}

function readCategories(dir, fail) {
  let raw = [];
  try {
    raw = JSON.parse(readFileSync(join(dir, "categories.json"), "utf8"));
  } catch (error) {
    fail("categories.json", `cannot read the file (${error.message})`);
  }
  if (!Array.isArray(raw)) {
    fail("categories.json", "must be a list");
    return [];
  }
  const ids = new Set();
  for (const category of raw) {
    checkCategory(category, ids, (message) =>
      fail(`categories.json (${category?.id ?? "?"})`, message),
    );
  }
  return raw;
}

function checkCategory(category, ids, fail) {
  for (const key of Object.keys(category))
    if (!CATEGORY_KEYS.has(key)) fail(`unknown key "${key}"`);
  if (typeof category.id !== "string" || !SLUG.test(category.id)) fail("id must be a slug");
  if (ids.has(category.id)) fail("duplicate id");
  ids.add(category.id);
  if (!WORKS_WITH.includes(category.works_with)) fail('works_with must be "any" or "afffast"');
  for (const key of ["title", "mark", "text"]) {
    if (typeof category[key] !== "string" || category[key].trim() === "") fail(`${key} is missing`);
  }
  if (typeof category.title === "string" && !category.title.includes(category.mark)) {
    fail("mark must be a part of title");
  }
  if (typeof category.text === "string" && category.text.length > LIMITS.categoryText)
    fail("text is too long");
  if (category.works_with === "any" && typeof category.callout !== "string") {
    fail("a category for any AI app needs a callout");
  }
}

function readFolder(dir, category, slugs, fail) {
  const prompts = [];
  const files = readdirSync(join(dir, category.id), { withFileTypes: true }).filter(
    (e) => !e.name.startsWith("."),
  );
  for (const file of files) {
    const path = `${category.id}/${file.name}`;
    if (!file.isFile() || !file.name.endsWith(".md")) {
      fail(path, "unexpected file. A prompt is a .md file");
      continue;
    }
    const slug = file.name.slice(0, -3);
    if (!SLUG.test(slug)) fail(path, "the file name must be a slug");
    if (slugs.has(slug)) fail(path, `the slug is also used by ${slugs.get(slug)}`);
    slugs.set(slug, path);
    const prompt = readPrompt(join(dir, path), path, slug, category, fail);
    if (prompt) prompts.push(prompt);
  }
  return prompts;
}

function readPrompt(file, path, slug, category, fail) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(file, "utf8"));
  if (!match) {
    fail(path, "the file must start with a front matter block (---)");
    return undefined;
  }
  let meta;
  try {
    meta = parse(match[1]);
  } catch (error) {
    fail(path, `the front matter is not valid YAML (${error.message})`);
    return undefined;
  }
  if (meta === null || typeof meta !== "object" || Array.isArray(meta)) {
    fail(path, "the front matter must be a list of keys");
    return undefined;
  }
  const text = match[2].trim();
  const tools = Array.isArray(meta.tools) ? meta.tools : [];
  checkPrompt(meta, text, category, (message) => fail(path, message));
  return {
    slug,
    category: category.id,
    title: String(meta.title ?? ""),
    ...(typeof meta.description === "string" ? { description: meta.description.trim() } : {}),
    text,
    tools: tools.filter((t) => typeof t === "string"),
    ...(meta.built_in === true ? { builtIn: true } : {}),
    ...(meta.write === true ? { write: true } : {}),
    ...(Number.isInteger(meta.order) ? { order: meta.order } : {}),
    path,
  };
}

function checkPrompt(meta, text, category, fail) {
  for (const key of Object.keys(meta)) if (!PROMPT_KEYS.has(key)) fail(`unknown key "${key}"`);
  checkText(meta, text, fail);
  checkDescription(meta, category, fail);
  const tools = meta.tools ?? [];
  if (!Array.isArray(tools) || tools.some((t) => typeof t !== "string"))
    fail("tools must be a list of names");
  const hasTools = Array.isArray(tools) && tools.length > 0;
  if (category.works_with === "afffast") {
    if (!hasTools) fail("a prompt for AffFast data needs tools (the MCP tools that the app uses)");
  } else {
    if (hasTools) fail("a prompt for any AI app has no tools");
    if (meta.built_in !== undefined || meta.write !== undefined)
      fail("built_in and write are for AffFast prompts");
  }
  for (const flag of ["built_in", "write"]) {
    if (meta[flag] !== undefined && meta[flag] !== true) fail(`${flag} must be true or left out`);
  }
  if (meta.order !== undefined && !(Number.isInteger(meta.order) && meta.order >= 0)) {
    fail("order must be a whole number from 0");
  }
  if (meta.write === true && !hasTools) fail("write needs tools");
}

function checkDescription(meta, category, fail) {
  const given = typeof meta.description === "string" && meta.description.trim() !== "";
  if (meta.description !== undefined && typeof meta.description !== "string")
    fail("description must be text");
  if (category.works_with === "any" && !given) fail("description is missing");
  if (given && meta.description.length > LIMITS.description) {
    fail(`description is longer than ${LIMITS.description} characters`);
  }
}

function checkText(meta, text, fail) {
  if (typeof meta.title !== "string" || meta.title.trim() === "") fail("title is missing");
  else if (meta.title.length > LIMITS.title)
    fail(`title is longer than ${LIMITS.title} characters`);
  if (text === "") fail("the prompt text is empty");
  else if (text.length > LIMITS.text) fail(`the prompt is longer than ${LIMITS.text} characters`);
  if (PLACEHOLDER.test(text)) {
    fail(
      "the prompt has a character of a blank to fill in (< > [ ] { }). Tell the AI app to ask for the value",
    );
  }
}

/** A hash of all files in `dir`: the path and the content of each file, in the order of the paths. */
export function contentHash(dir) {
  const hash = createHash("sha256");
  for (const path of listFiles(dir, "").sort()) {
    hash
      .update(path)
      .update("\0")
      .update(readFileSync(join(dir, path)))
      .update("\0");
  }
  return hash.digest("hex");
}

function listFiles(root, prefix) {
  return readdirSync(join(root, prefix), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listFiles(root, `${prefix}${e.name}/`) : [`${prefix}${e.name}`],
  );
}
