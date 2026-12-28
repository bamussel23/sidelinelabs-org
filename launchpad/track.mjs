import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { validate } from "./public/schema.mjs";
const read = (p) => JSON.parse(readFileSync(p));
const apps = validate(read("public/registry.json"));
const approved = read("approved.json");
for (const a of apps)
  if (a.url && !approved.includes(a.url))
    throw Error("Endpoint requires review");
if (!process.argv.includes("--refresh")) process.exit();
const result = Object.create(null);
async function get(url, method = "GET") {
  return fetch(url, {
    method,
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
    headers: { "User-Agent": "SLL-Directory" },
  });
}
const repos = new Map();
for (const a of apps) {
  const row = (result[a.id] = {});
  if (a.repo) {
    if (!repos.has(a.repo)) {
      try {
        const r = await get(
          "https://api.github.com/repos/bamussel23/" + a.repo + "/commits/HEAD",
        );
        if (!r.ok) throw Error();
        const data = await r.json();
        repos.set(a.repo, {
          sha: data.sha,
          updated: data.commit.committer.date,
        });
      } catch {
        console.warn("GitHub metadata unavailable", a.id);
      }
    }
    Object.assign(row, repos.get(a.repo));
  }
  if (!a.url || ["Local", "Archived", "In Development"].includes(a.status))
    continue;
  row.url = a.url;
  row.checked = new Date().toISOString();
  try {
    const r = await get(a.url, "HEAD");
    row.code = r.status;
    const tag = r.headers.get("etag");
    if (tag) row.revision = createHash("sha256").update(tag).digest("hex");
    row.status = r.ok
      ? "Live"
      : r.status >= 500 || r.status === 404
        ? "Unreachable"
        : "Unverified";
  } catch {
    row.status = "Unreachable";
  }
  console.log(a.id, row.status, row.code);
}
writeFileSync("public/status.json", JSON.stringify(result, null, 2) + "\n");
