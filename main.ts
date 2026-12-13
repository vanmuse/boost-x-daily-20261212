// Boost X entry program: hand the house the list of quote posts.
//
// The competition scores the posts themselves (reposts, quotes and likes
// read at the deadline), so this program's only job is to deliver
// POSTS.json to the output directory exactly as committed, after checking
// that it really is a list of 1 to 4 distinct X post addresses. It runs
// twice in the sandbox and must write the same bytes both times, so it
// does no network access, reads no clock and sorts nothing.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

// One X post address: x.com or twitter.com, a handle, /status/, digits.
const POST_ADDRESS = /^https:\/\/(?:x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/\d+$/;

function loadPosts(): { raw: string; posts: string[] } {
  const raw = readFileSync(join(here, "POSTS.json"), "utf8");
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
    throw new Error("POSTS.json must be an object with a posts list");
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
    throw new Error("POSTS.json must name between 1 and 4 posts");
  }
  for (const post of posts) {
    if (typeof post !== "string" || !POST_ADDRESS.test(post)) {
      throw new Error(`not an X post address: ${String(post)}`);
    }
  }
  if (new Set(posts).size !== posts.length) {
    throw new Error("POSTS.json names the same post twice");
  }
  // The same post can be spelled two ways (x.com and twitter.com), so
  // compare the status ids too, not only the whole addresses.
  const ids = (posts as string[]).map((post) => post.split("/status/")[1]);
  if (new Set(ids).size !== ids.length) {
    throw new Error("POSTS.json names the same post id twice");
  }
  return { raw, posts: posts as string[] };
}

function main(): void {
  const { raw, posts } = loadPosts();
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "POSTS.json");
  writeFileSync(target, raw);
  // Read the copy back: a short or mangled write must fail the run here,
  // not silently hand the house a different list than the one committed.
  const written = readFileSync(target, "utf8");
  if (written !== raw) {
    throw new Error("output POSTS.json differs from the committed file");
  }
  console.log(`handed over ${posts.length} post(s)`);
  for (const post of posts) console.log(post);
}

main();
