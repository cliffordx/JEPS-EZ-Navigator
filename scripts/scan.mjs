import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const paths = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
for (const file of paths) {
  const content = readFileSync(file, "utf8");
  if (
    /\.(har|pem|key|png|jpe?g|zip)$|(^|\/)\.env|storageState|cookies\.json/i.test(
      file,
    ) ||
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_\w{20,}|gh[pousr]_\w{20,}|AKIA[A-Z0-9]{16}|Bearer\s+[\w.-]{16,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:cookie|password|token|secret)\s*[:=]\s*["']?[\w.-]{8,}/i.test(
      content,
    ) ||
    (/^(data\/|src\/(?!.*test)|tools\/)/.test(file) &&
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage)\b|₱\s*\d|\bPHP\s*\d|(?:\+63|0)9\d{9}/i.test(
        content,
      ))
  )
    throw Error("Review potentially sensitive file " + file);
}
console.log("Checked " + paths.length + " tracked files");
