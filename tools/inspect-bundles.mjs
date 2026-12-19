// Offline triage only. Never import or evaluate a supplied file.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";

const terms = {
  caseType: /case[ _-]*type/gi,
  feeExemption: /fee[ _-]*exemption/gi,
  numberOfPages: /number[ _-]*of[ _-]*pages/gi,
  archivedRecord: /archived[ _-]*record/gi,
  certification: /certifying[ _-]*copies/gi,
  mediation: /mediation[ _-]*fee/gi,
  visibility: /visible|visibility/gi,
  requiredness: /required|mandatory/gi,
};

function inspect(path) {
  if (!path.endsWith(".js") || /:|^[/\\]{2}/.test(path)) throw Error();
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.size > 16 * 1024 * 1024) throw Error();
  const bytes = readFileSync(path);
  const source = bytes.toString("utf8");
  const hits = {};
  for (const [key, pattern] of Object.entries(terms)) {
    const offsets = [];
    let count = 0;
    for (const match of source.matchAll(pattern)) {
      count++;
      if (offsets.length < 8) offsets.push(match.index);
    }
    if (count) hits[key] = { count, offsets };
  }
  return { sha256: createHash("sha256").update(bytes).digest("hex"), hits };
}
try {
  const files = process.argv.slice(2);
  if (!files.length || files.length > 8) throw Error();
  console.log(JSON.stringify(files.map(inspect)));
} catch {
  console.error(
    "Supply one to eight readable local .js files up to 16 MiB each.",
  );
  process.exitCode = 1;
}
