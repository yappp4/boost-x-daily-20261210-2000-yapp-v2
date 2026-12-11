// Boost-X 20261210 entry program (Node 22, standard library only).
// It reads POSTS.json from the repository root and copies it, byte for
// byte, into the grader's output directory, so the house can read the
// entry's post list. Nothing it writes is scored; the posts themselves are.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

// Resolve the repository root from this file's own location, never from
// the process working directory: the grader runs with cwd / and the repo
// mounted at /bot, so process.cwd() points somewhere else entirely.
const here = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : here;

// The output directory comes from the environment when the grader sets
// it, and falls back to an out/ folder beside the repository otherwise.
const outDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : resolve(botDir, "out");

const postsPath = join(botDir, "POSTS.json");
const raw = readFileSync(postsPath, "utf8");
const data: unknown = JSON.parse(raw);

if (
  typeof data !== "object" ||
  data === null ||
  !Array.isArray((data as { posts?: unknown }).posts)
) {
  throw new Error("POSTS.json must be an object with a posts array");
}

const posts = (data as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  throw new Error(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
}
for (const post of posts) {
  if (
    typeof post !== "string" ||
    !/^https:\/\/(x\.com|twitter\.com)\//.test(post)
  ) {
    throw new Error(`not an X post address: ${String(post)}`);
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "posts.json"), raw, "utf8");
console.log(
  `boost-x 20261210: ${posts.length} post(s) listed, copied to ${join(outDir, "posts.json")}`,
);
