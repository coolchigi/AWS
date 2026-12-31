// Prints the cache header each file of the built site would get, read from
// the same rules the deploy workflow uses. Run with `npm run cache-headers`.
import { existsSync, readdirSync } from "node:fs";
import { distRoot, headers, listing, planHeaders, publicRoot } from "./cacheHeaders.ts";

const built = existsSync(distRoot);

if (built) {
  console.log("The cache header each file of the built site would get:");
  console.log("");
  console.log(listing(planHeaders(distRoot)));
} else {
  console.log("The site has not been built, so only the files in public/ are listed.");
  console.log("Each one keeps its name in the build, so each one gets the short cache.");
  console.log("");
  for (const name of readdirSync(publicRoot)) {
    console.log(name + " -> " + headers.revalidate);
  }
}

console.log("");
console.log("A year long, immutable: " + headers.immutable);
console.log("Short, revalidating:   " + headers.revalidate);
console.log("No cache:              " + headers.noCache);
