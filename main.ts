// Boost-X 20261210 entry program (Node 22, standard library only).
// It reads POSTS.json from the repository root, validates the entry's
// post list strictly, and copies it, byte for byte, into the grader's
// output directory, so the house can read the entry's posts.
//
// Stricter than the kit starter (which only copies the file): this
// program refuses a list that would get the entry refused at submit —
// a wrong count, a repeated post, two different X accounts, or a
// malformed address — and says exactly which post is wrong and why.
// It runs with no network, so what the site checks live at submit
// (each post quoting a different pool post, the play code in its text,
// the like on the pool post) is Derr's posting checklist, not code:
// the program guards everything checkable offline, the checklist
// guards the rest.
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

// This entry names four posts: one quote per pool post, the maximum
// the bounty takes. Lower this only if fewer posts were actually made.
const EXPECTED_POSTS = 4;

// One X post address, as X shows it: https://x.com/<handle>/status/<id>
// (twitter.com, www. or mobile. before either, or /i/web/status/<id>
// are read the same way). A query or fragment after the id is ignored.
const POST_URL =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|([A-Za-z0-9_]{1,15})\/status\/)(\d+)(?:[?#].*)?$/;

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

// Strict count: this entry quotes four different pool posts. A shorter
// list scores less, so a missing post is a mistake, not a choice.
if (posts.length !== EXPECTED_POSTS) {
  throw new Error(
    `POSTS.json must name exactly ${EXPECTED_POSTS} posts, found ${posts.length}: ` +
      `add the missing post, or lower EXPECTED_POSTS to ${posts.length} and re-run`,
  );
}

const seenIds = new Set<string>();
let handle: string | null = null;
for (const [index, post] of posts.entries()) {
  const place = `post ${index + 1}`;
  if (typeof post !== "string") {
    throw new Error(`${place} is not a string: ${String(post)}`);
  }
  const match = POST_URL.exec(post);
  if (match === null) {
    throw new Error(
      `${place} is not an X post address (want https://x.com/<handle>/status/<digits>): ${post}`,
    );
  }
  const postHandle = match[1] ?? null;
  const postId = match[2] as string;
  if (postHandle === null) {
    // The /i/web/status/<id> form carries no handle: it can only be
    // used when every other post already fixed the account.
    if (handle === null) {
      throw new Error(
        `${place} uses the /i/web/status form, which names no account: ` +
          `use the https://x.com/<handle>/status/<id> form instead`,
      );
    }
  } else if (handle === null) {
    handle = postHandle;
  } else if (postHandle !== handle) {
    throw new Error(
      `${place} is by @${postHandle}, but the other posts are by @${handle}: ` +
        `all four posts must come from one X account`,
    );
  }
  if (seenIds.has(postId)) {
    throw new Error(
      `${place} repeats post id ${postId}: each of the four posts must be a different post`,
    );
  }
  seenIds.add(postId);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "posts.json"), raw, "utf8");
console.log(
  `boost-x 20261210: ${posts.length} post(s) by @${handle} validated, ` +
    `ids ${[...seenIds].join(", ")}, copied to ${join(outDir, "posts.json")}`,
);
