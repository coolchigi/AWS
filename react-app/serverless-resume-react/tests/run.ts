// Loads every test file in this folder so `npm test` runs them all and the
// summary counts every test.
//
// Node counts one test per file when it runs the files in separate
// processes, which is what the --test flag does. Loading the files here puts
// them in one process, so the summary counts the tests themselves. A test file
// added to this folder is picked up on the next run, with no change here.
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const testsFolder = dirname(fileURLToPath(import.meta.url));

const testFiles = readdirSync(testsFolder)
  .filter((name: string) => name.endsWith(".test.ts"))
  .sort();

for (const file of testFiles) {
  try {
    await import(pathToFileURL(join(testsFolder, file)).href);
  } catch (error) {
    // A file that cannot be loaded is reported as a failed test and the run
    // carries on, so the other test files still say what they have to say.
    const reason = error instanceof Error ? error.message : String(error);

    it(`loads the test file ${file}`, () => {
      throw new Error(`Could not load the test file ${file}: ${reason}`);
    });
  }
}
