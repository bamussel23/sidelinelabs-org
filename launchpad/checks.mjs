import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validate } from "./public/schema.mjs";
import worker from "./worker.mjs";
const read = (name) => JSON.parse(readFileSync("public/" + name));
const apps = validate(read("registry.json"));
test("rejects unsafe imports", () => {
  const a = apps[0];
  for (const change of [
    { access: "owner" },
    { secret: "x" },
    { url: "javascript:alert(1)" },
    { url: "https://example.org/?token=1" },
    { repo: "../other" },
  ])
    assert.throws(() => validate([{ ...a, ...change }]));
  assert.throws(() => validate([a, a]));
});
test("status contains only matching public observations", () => {
  for (const [id, row] of Object.entries(read("status.json"))) {
    const app = apps.find((a) => a.id === id);
    assert.ok(app);
    for (const k of Object.keys(row))
      assert.ok(
        [
          "sha",
          "updated",
          "url",
          "checked",
          "code",
          "revision",
          "status",
        ].includes(k),
      );
    if (row.revision) assert.match(row.revision, /^[a-f0-9]{64}$/);
    if (row.sha) assert.match(row.sha, /^[a-f0-9]{40}$/);
    if (row.updated) assert.ok(Number.isFinite(Date.parse(row.updated)));
    if (row.url) {
      assert.equal(app.url, row.url);
      assert.ok(Number.isFinite(Date.parse(row.checked)));
      assert.ok(["Live", "Unverified", "Unreachable"].includes(row.status));
      if (row.status === "Live") assert.ok(row.code >= 200 && row.code < 300);
    }
  }
});
test("missing owner configuration fails closed", async () => {
  const res = await worker.fetch(
    new Request("https://example.org/api/owner", { method: "POST" }),
    {},
  );
  assert.equal(res.status, 403);
  assert.match(res.headers.get("cache-control"), /no-store/);
});
test("manifest includes correct PNG sizes", () => {
  for (const size of [192, 512]) {
    const icon = read("manifest.webmanifest").icons.find(
      (i) => i.sizes === size + "x" + size,
    );
    const buf = readFileSync("public" + icon.src);
    assert.equal(buf.readUInt32BE(16), size);
    assert.equal(buf.readUInt32BE(20), size);
  }
});
