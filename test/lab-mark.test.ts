import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const SOURCE_DIRS = ["app", "components", "lib"];
const LINES_AFTER_LOGO = 3;

const sourceFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return path.endsWith(".tsx") ? [path] : [];
  });

const LINES_BEFORE_LOGO = 5;

const shownKind = (lines: string[], index: number) => {
  const next = lines.slice(index + 1, index + 1 + LINES_AFTER_LOGO).join("\n");
  if (/planLabel\(/.test(next)) return "plan";
  if (/runLabel\(|\.model\.name/.test(next)) return "model";
  if (!/<SelectValue/.test(next)) return undefined;
  const before = lines.slice(Math.max(0, index - LINES_BEFORE_LOGO), index).join("\n");
  return before.match(/value=\{\w+\.(plan|model)\.id\}/)?.[1];
};

test("a plan's logo is shown next to a plan name, and a model's next to a model name", () => {
  let checked = 0;
  for (const file of SOURCE_DIRS.flatMap(sourceFiles)) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, index) => {
      const logo = line.match(/<LabMark lab=\{(?:\w+\.)?(plan|model)\.lab\}/);
      if (!logo) return;
      const shown = shownKind(lines, index);
      if (!shown) return;
      checked += 1;
      assert.equal(shown, logo[1], `${file}:${index + 1} shows a ${shown} with a ${logo[1]}'s logo`);
    });
  }
  assert.ok(checked >= 6, `only ${checked} logos checked`);
});
