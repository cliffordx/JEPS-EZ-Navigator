import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  existsSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it, expect } from "vitest";

const run = (...args: string[]) =>
  spawnSync(process.execPath, ["tools/inspect-bundles.mjs", ...args], {
    encoding: "utf8",
  });
it("reports fixed markers deterministically without disclosing or running source", () => {
  const dir = mkdtempSync(join(tmpdir(), "navigator-"));
  try {
    const file = join(dir, "private-fixture.js");
    const marker = join(dir, "executed");
    writeFileSync(
      file,
      `/* Number of Pages NumberOfPages WithFeeExemption required unlisted-string */ require('fs').writeFileSync(${JSON.stringify(marker)},'')`,
    );
    const result = run(file);
    expect(result.status).toBe(0);
    expect(result.stdout).toBe(run(file).stdout);
    expect(result.stdout + result.stderr).not.toMatch(
      /unlisted-string|private-fixture|executed/,
    );
    expect(existsSync(marker)).toBe(false);
    expect(JSON.parse(result.stdout)).toMatchObject([
      {
        sha256: expect.stringMatching(/^[a-f0-9]{64}$/),
        hits: {
          numberOfPages: { count: 2, offsets: [3, 19] },
          feeExemption: { count: 1 },
          requiredness: { count: 1 },
        },
      },
    ]);
    const link = join(dir, "link.js");
    symlinkSync(file, link);
    expect(run(link).status).toBe(1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
it("rejects URLs, other extensions and unbounded lists without echoing arguments", () => {
  for (const args of [
    ["https://example.invalid/private.js"],
    ["private.har"],
    Array(9).fill("private.js"),
  ]) {
    const result = run(...args);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).not.toContain("private");
  }
});
