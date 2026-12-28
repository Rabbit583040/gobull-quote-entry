import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputPath = join(botDir, "POST.json");
const outputPath = join(outputDir, "POST.json");
const POST_URL_PATTERN = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;

function fail(message: string): never {
  throw new Error(message);
}

let raw: string;
try {
  raw = readFileSync(inputPath, "utf8");
} catch {
  fail(`Could not read POST.json from ${inputPath}`);
}

let manifest: unknown;
try {
  manifest = JSON.parse(raw!);
} catch {
  fail(`POST.json at ${inputPath} is not valid JSON`);
}

if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) {
  fail("POST.json must be a JSON object");
}

const record = manifest as Record<string, unknown>;
const extraKeys = Object.keys(record).filter((key) => key !== "post");
if (extraKeys.length > 0) {
  fail(`POST.json may only contain the "post" key; found extra key(s): ${extraKeys.join(", ")}`);
}

const post = record.post;
if (typeof post !== "string") {
  fail('POST.json must contain a "post" string URL');
}

const match = POST_URL_PATTERN.exec(post);
if (!match) {
  fail(`Not a canonical X post URL: ${post}`);
}

const canonical = `https://x.com/${match[1]}/status/${match[2]}`;
if (canonical !== post) {
  fail(`Post URL is not in canonical form: ${post}`);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(outputPath, JSON.stringify({ post: canonical }) + "\n", "utf8");
console.log(`Validated 1 post: ${canonical}`);
