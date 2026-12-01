#!/usr/bin/env node
/**
 * Restore the personal files that are deliberately not in this repository.
 *
 * `public/portrait.webp`, `public/resume.pdf` and `public/tsinghua-offer.pdf` are
 * gitignored on purpose — see README, "Your photograph" and "The offer letter".
 * The deploy injects them from repository secrets, so a *fresh clone* (or a
 * branch created from the deploy line) has none of them, and a local
 * `npm run dev` then shows the monogram instead of the photograph and a dead
 * Tsinghua link. That looks like a bug in the code when it is only missing
 * inputs, which is exactly the confusion this script removes.
 *
 * It copies them from the published site, which already serves all three, so
 * localhost matches production without putting a personal photograph or a
 * personal document back into git history.
 *
 *   npm run personal:restore
 *
 * Nothing here is committed: every target path is in .gitignore, so running it
 * cannot leak a file into the repository. It refuses to overwrite a file that
 * already exists unless --force is passed, and verifies each download's magic
 * bytes rather than trusting the HTTP status.
 */
import { writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://ishaq2321.github.io";
const FORCE = process.argv.includes("--force");

const FILES = [
  { name: "portrait.webp", kind: "webp", why: "the hero shows the monogram instead of the photograph" },
  { name: "resume.pdf", kind: "pdf", why: "the resume link returns 404" },
  { name: "tsinghua-offer.pdf", kind: "pdf", why: "the Tsinghua chip links to a missing file" },
];

/** WEBP is RIFF....WEBP; PDF is %PDF. Enough to catch an HTML error page. */
function looksRight(buf, kind) {
  if (kind === "pdf") return buf.subarray(0, 4).toString("latin1") === "%PDF";
  if (kind === "webp")
    return (
      buf.subarray(0, 4).toString("latin1") === "RIFF" &&
      buf.subarray(8, 12).toString("latin1") === "WEBP"
    );
  return false;
}

async function main() {
  let restored = 0;
  let skipped = 0;
  let failed = 0;

  for (const file of FILES) {
    const target = join(ROOT, "public", file.name);

    if (existsSync(target) && !FORCE) {
      console.log(`  ${file.name}: already present, leaving it alone`);
      skipped++;
      continue;
    }

    let res;
    try {
      res = await fetch(`${SITE}/${file.name}`);
    } catch (err) {
      console.warn(`  ${file.name}: could not reach ${SITE} (${err.message}) — ${file.why}`);
      failed++;
      continue;
    }

    if (!res.ok) {
      console.warn(`  ${file.name}: HTTP ${res.status} from ${SITE} — ${file.why}`);
      failed++;
      continue;
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (!looksRight(buf, file.kind)) {
      console.warn(
        `  ${file.name}: response is not a ${file.kind} (got ${buf.subarray(0, 4).toString("latin1")}) — ignored`,
      );
      failed++;
      continue;
    }

    writeFileSync(target, buf);
    console.log(`  ${file.name}: restored ${buf.length.toLocaleString()} bytes`);
    restored++;
  }

  console.log(
    `\npersonal files → ${restored} restored, ${skipped} already present, ${failed} unavailable`,
  );
  if (failed > 0) {
    console.log(
      "Anything unavailable is still absent only locally: the deploy injects it from " +
        "repository secrets, so the published site is unaffected.",
    );
  }
}

main().catch((err) => {
  console.error("Failed to restore personal files:", err.message);
  process.exit(1);
});
