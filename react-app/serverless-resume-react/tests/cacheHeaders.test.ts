// Checks the cache headers the deploy workflow gives each built file. The
// rules are read from the workflow file itself, so a change to the workflow
// shows up here as a failing test. Run with "npm test".
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  distRoot,
  distPathInWorkflow,
  repoRoot,
  headers,
  listFiles,
  planHeaders,
  publicRoot,
  uploadStep,
  uploads,
  workflow,
} from "./cacheHeaders.ts";

const { immutable, revalidate, noCache } = headers;

// A stand-in for a built site, so the test has something to read even when
// the site has not been built. The names come from the public folder, since
// the build copies those files into the root of dist with the same names.
const fixtureRoot = mkdtempSync(join(tmpdir(), "dist-cache-headers-"));
mkdirSync(join(fixtureRoot, "assets"));
writeFileSync(join(fixtureRoot, "index.html"), "<!doctype html>");
writeFileSync(join(fixtureRoot, "assets", "index-3qAjoj-z.css"), "body{}");
writeFileSync(join(fixtureRoot, "assets", "index-CzYllfGZ.js"), "console.log(1)");
writeFileSync(join(fixtureRoot, "assets", "profile-pic-1w6PBB-D.jpeg"), "image");
for (const name of readdirSync(publicRoot)) {
  writeFileSync(join(fixtureRoot, name), "public file");
}

after(() => {
  rmSync(fixtureRoot, { recursive: true, force: true });
});

describe("the cache headers the workflow gives out", () => {
  it("gives each kind of file a header of its own", () => {
    assert.notEqual(immutable, "");
    assert.notEqual(revalidate, "");
    assert.notEqual(noCache, "");

    const all = [immutable, revalidate, noCache];
    assert.equal(new Set(all).size, all.length, "two kinds of file share a header");
  });

  it("keeps the year long cache for the hashed output", () => {
    assert.ok(immutable.includes("max-age=31536000"), immutable + " is not a year long");
    assert.ok(immutable.includes("immutable"), immutable + " does not say immutable");
  });

  it("gives the files with a fixed name a short cache that revalidates", () => {
    assert.match(revalidate, /max-age=\d+/);
    assert.ok(revalidate.includes("must-revalidate"), revalidate + " does not revalidate");

    const seconds = Number(revalidate.match(/max-age=(\d+)/)?.[1] ?? "0");
    assert.ok(seconds > 0 && seconds < 86400, "the short cache lasts " + seconds + " seconds");
  });

  it("keeps index.html on no-cache", () => {
    assert.equal(noCache, "no-cache");
  });

  it("keeps the pruning and the gating in place", () => {
    const syncs = uploads.filter((upload) => upload.verb === "sync");

    assert.ok(syncs.length > 0, "the upload step has no sync command");
    syncs.forEach((upload) => assert.ok(upload.deletes, "a sync command has no --delete"));

    assert.ok(uploadStep.includes("workflow_dispatch"), "the upload step lost its manual run");
    assert.ok(uploadStep.includes("refs/heads/main"), "the upload step lost its main branch run");
  });

  it("keeps the step that sets the AWS credentials", () => {
    assert.ok(workflow.includes("configure-aws-credentials"), "the workflow lost its credentials step");
    assert.ok(workflow.includes("AWS_ACCESS_KEY_ID"), "the credentials step lost its key id");
    assert.ok(workflow.includes("AWS_SECRET_ACCESS_KEY"), "the credentials step lost its secret");
  });

  it("uploads from the folder the build writes to", () => {
    assert.equal(distPathInWorkflow, "react-app/serverless-resume-react/dist");
    assert.equal(join(repoRoot, distPathInWorkflow), distRoot);
  });
});

describe("the headers a built file would get", () => {
  const plan = planHeaders(fixtureRoot);

  it("gives every built file exactly one header", () => {
    const built = listFiles(fixtureRoot);

    assert.equal(plan.size, built.length, "some built files get no header");
    built.forEach((path) => assert.ok(plan.has(path), path + " gets no header"));
  });

  it("gives the hashed output in assets/ the year long cache", () => {
    const hashed = [...plan.keys()].filter((key) => key.startsWith("assets/"));

    assert.ok(hashed.length > 0, "the built site has no hashed output");
    hashed.forEach((key) =>
      assert.equal(plan.get(key), immutable, key + " does not have the year long cache")
    );
  });

  it("gives the files with a fixed name the short cache", () => {
    const fixed = [...plan.keys()].filter((key) => !key.startsWith("assets/") && key !== "index.html");

    assert.ok(fixed.length > 0, "the built site has no files with a fixed name");
    fixed.forEach((key) =>
      assert.equal(plan.get(key), revalidate, key + " does not have the short cache")
    );
  });

  it("keeps index.html on no-cache", () => {
    assert.equal(plan.get("index.html"), noCache);
  });
});

describe("the headers the files of the real build would get", () => {
  const built = existsSync(distRoot);
  const skip = built ? false : "the site has not been built";
  const plan = built ? planHeaders(distRoot) : new Map<string, string>();

  it("gives every file of the build exactly one header", { skip }, () => {
    const files = listFiles(distRoot);

    assert.equal(plan.size, files.length, "some files of the build get no header");
    files.forEach((path) => assert.ok(plan.has(path), path + " gets no header"));
  });

  it("gives every file copied from public/ the short cache", { skip }, () => {
    readdirSync(publicRoot).forEach((name) => {
      assert.equal(plan.get(name), revalidate, name + " does not have the short cache");
    });
  });

  it("gives every hashed file in assets/ the year long cache", { skip }, () => {
    const hashed = [...plan.keys()].filter((key) => key.startsWith("assets/"));

    assert.ok(hashed.length > 0, "the build has no hashed output");
    hashed.forEach((key) =>
      assert.equal(plan.get(key), immutable, key + " does not have the year long cache")
    );
  });
});
