// Writes the daily thought as plain files, one per month, into daily/.
// Anything that cannot run the app (a morning brief, a script) can read today's thought from there.
// Run by `npm run build`, or on its own with `npm run daily`. Needs nothing installed.
//
// To cover more months, move DAILY_THROUGH forward in src/site.js and run it again. The files are
// rebuilt from the lists in src/, so editing a list changes them too: commit what this writes.
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { monthFile, indexFile, monthsBetween } from "../src/daily.js";
import { DAILY_FROM as FROM, DAILY_THROUGH as THROUGH } from "../src/site.js";

export { FROM, THROUGH };

export function dailyFiles(from = FROM, through = THROUGH) {
  const files = { "index.json": indexFile(from, through) };
  for (const month of monthsBetween(from, through)) files[`${month}.json`] = monthFile(month);
  return files;
}

export const asText = (data) => JSON.stringify(data, null, 1) + "\n";

const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(here, "..", "daily");
  mkdirSync(out, { recursive: true });
  const files = dailyFiles();
  for (const name of readdirSync(out)) if (name.endsWith(".json") && !files[name]) unlinkSync(join(out, name));
  for (const [name, data] of Object.entries(files)) writeFileSync(join(out, name), asText(data));
  console.log(`wrote daily/ (${Object.keys(files).length - 1} months, ${FROM} through ${THROUGH})`);
}
