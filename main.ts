// GoBull quote entry: validate POST.json and stage it for make.fun grading.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDirectory = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const manifestLocation = join(botDirectory, "POST.json");

function fail(message: string): never {
  throw new Error(message);
}

let manifestText: string;
try {
  manifestText = readFileSync(manifestLocation, "utf8");
} catch {
  fail(`POST.json could not be read from ${manifestLocation}`);
}

let manifest: unknown;
try {
  manifest = JSON.parse(manifestText!);
} catch {
  fail("POST.json is not valid JSON");
}

if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) {
  fail("POST.json must be a JSON object");
}

const record = manifest as Record<string, unknown>;
const unexpected = Object.keys(record).filter((key) => key !== "post");
if (unexpected.length > 0) {
  fail(`POST.json may only contain "post"; found: ${unexpected.join(", ")}`);
}

const post = record.post;
if (typeof post === "string" && post !== post.trim()) {
  fail("Post URL must not have surrounding whitespace");
}
if (typeof post !== "string") {
  fail('POST.json must contain a "post" string');
}

const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const match = pattern.exec(post);
if (!match) {
  fail(`Not a canonical X status URL: ${post}`);
}

const canonical = `https://x.com/${match[1]}/status/${match[2]}`;
if (canonical !== post) {
  fail(`Post URL is not canonical: ${post}`);
}

mkdirSync(outputDirectory, { recursive: true });
writeFileSync(join(outputDirectory, "POST.json"), JSON.stringify({ post: canonical }) + "\n", "utf8");
console.log(`Validated 1 post: ${canonical}`);
