// Works out which cache header the deploy workflow gives each file of the
// built site. The rules are read from the workflow file itself, so the check
// in cacheHeaders.test.ts and the listing in cacheHeadersList.ts both follow
// whatever the workflow says.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const appRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
export const repoRoot = join(appRoot, "..", "..");
export const workflowPath = join(repoRoot, ".github", "workflows", "workflow.yaml");
export const distRoot = join(appRoot, "dist");
export const publicRoot = join(appRoot, "public");

export interface Upload {
  verb: string;
  source: string;
  destination: string;
  excludes: string[];
  cacheControl: string;
  deletes: boolean;
}

export interface CacheHeaders {
  immutable: string;
  revalidate: string;
  noCache: string;
}

export const workflow = readFileSync(workflowPath, "utf8");

// The upload step sits between the "Upload to S3 bucket" step and the
// "invalidate" step.
const uploadStart = workflow.indexOf("- name: Upload to S3 bucket");
const uploadEnd = workflow.indexOf("- name: invalidate");

if (uploadStart === -1 || uploadEnd <= uploadStart) {
  throw new Error("the workflow has no upload step");
}

export const uploadStep = workflow.slice(uploadStart, uploadEnd);

const runBlock = uploadStep.slice(uploadStep.indexOf("run:"));

// The path of the built site the workflow uploads from.
export const distPathInWorkflow = (() => {
  const match = runBlock.match(/^\s*DIST="([^"]*)"\s*$/m);

  return match ? match[1] : "";
})();

// The values the step exports, so the check reads the same headers the upload
// uses rather than a copy of them.
const envValues = new Map<string, string>();
for (const match of uploadStep.matchAll(/^\s*([A-Z][A-Z0-9_]*):\s*"([^"]*)"\s*$/gm)) {
  envValues.set(match[1], match[2]);
}

if (!distPathInWorkflow) {
  throw new Error("the upload step has no DIST path");
}

envValues.set("DIST", distPathInWorkflow);

export const headers: CacheHeaders = {
  immutable: envValues.get("IMMUTABLE_CACHE_CONTROL") ?? "",
  revalidate: envValues.get("REVALIDATE_CACHE_CONTROL") ?? "",
  noCache: envValues.get("NO_CACHE_CONTROL") ?? "",
};

// The commands in the step, with the lines that end in a backslash joined
// back together so a command that runs over several lines reads as one.
function logicalCommands(block: string): string[] {
  const commands: string[] = [];
  let current = "";

  for (const raw of block.split("\n")) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    if (line.endsWith("\\")) {
      current += line.slice(0, -1).trim() + " ";
      continue;
    }
    commands.push((current + line).trim());
    current = "";
  }

  return commands;
}

function tokenize(command: string): string[] {
  const tokens = command.match(/"[^"]*"|'[^']*'|\S+/g) ?? [];

  return tokens.map((token) =>
    (token.startsWith('"') && token.endsWith('"')) || (token.startsWith("'") && token.endsWith("'"))
      ? token.slice(1, -1)
      : token
  );
}

// Replaces a shell variable with the value the workflow gives it.
function resolve(value: string): string {
  return value.replace(/\$([A-Z][A-Z0-9_]*)/g, (whole, name: string) => envValues.get(name) ?? whole);
}

function parseUpload(command: string): Upload | null {
  const tokens = tokenize(command);
  if (tokens.length < 5 || tokens[0] !== "aws" || tokens[1] !== "s3") return null;

  const upload: Upload = {
    verb: tokens[2],
    source: tokens[3],
    destination: resolve(tokens[4]),
    excludes: [],
    cacheControl: "",
    deletes: false,
  };

  for (let i = 5; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "--delete") {
      upload.deletes = true;
    } else if (token === "--exclude") {
      upload.excludes.push(resolve(tokens[i + 1]));
      i += 1;
    } else if (token === "--cache-control") {
      upload.cacheControl = resolve(tokens[i + 1]);
      i += 1;
    } else if (token === "--content-type") {
      i += 1;
    }
  }

  return upload;
}

export const uploads: Upload[] = logicalCommands(runBlock)
  .filter((command) => command.startsWith("aws s3 "))
  .map(parseUpload)
  .filter((upload): upload is Upload => upload !== null);

// The part of the destination that sits after the bucket name.
function destinationPrefix(destination: string): string {
  const path = destination.replace(/^s3:\/\/[^/]+\/?/, "");
  return path === "" ? "" : path + "/";
}

// The key of a single file that is copied rather than synced.
function destinationKey(destination: string): string {
  return destination.replace(/^s3:\/\/[^/]+\//, "");
}

// The pattern syntax the AWS CLI uses for --exclude, where * covers any run
// of characters.
export function matchesPattern(pattern: string, path: string): boolean {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  const expanded = escaped.replace(/\*/g, ".*").replace(/\?/g, ".");

  return new RegExp("^" + expanded + "$").test(path);
}

// The directory a source path points at, with $DIST standing for the built
// site.
function sourceDirFor(source: string, root: string): string {
  const relative = source.replace(/^\$DIST/, "").replace(/^\//, "");

  return relative === "" ? root : join(root, relative);
}

export function listFiles(dir: string, prefix = ""): string[] {
  const found: string[] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = prefix === "" ? entry.name : prefix + "/" + entry.name;
    if (entry.isDirectory()) {
      found.push(...listFiles(join(dir, entry.name), path));
    } else {
      found.push(path);
    }
  }

  return found;
}

// The header each file of a built site would get, keyed by the name it would
// have in the bucket.
export function planHeaders(root: string): Map<string, string> {
  const plan = new Map<string, string>();

  for (const upload of uploads) {
    if (upload.verb === "cp") {
      plan.set(destinationKey(upload.destination), upload.cacheControl);
      continue;
    }

    const sourceDir = sourceDirFor(upload.source, root);
    if (!existsSync(sourceDir)) continue;

    for (const path of listFiles(sourceDir)) {
      if (upload.excludes.some((pattern) => matchesPattern(pattern, path))) continue;
      const key = destinationPrefix(upload.destination) + path;
      const existing = plan.get(key);
      if (existing !== undefined && existing !== upload.cacheControl) {
        throw new Error("the workflow gives " + key + " two different headers");
      }
      plan.set(key, upload.cacheControl);
    }
  }

  return plan;
}

// The listing, one file per line, with the header it would get.
export function listing(plan: Map<string, string>): string {
  return [...plan.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, header]) => key + " -> " + header)
    .join("\n");
}
