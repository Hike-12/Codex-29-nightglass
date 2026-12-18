import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { machine } from "./machine.mjs";
import { solve } from "./audit.mjs";
import { P } from "./solids.mjs";

export function components({ draft, audit, cut = false }) {
  if (draft && audit)
    throw new Error("Audits require the complete geometry pass");
  const R = machine(cut);
  // Only development renders can reuse an earlier, identical draft projection.
  const stamp = createHash("sha256")
    .update(JSON.stringify([P, R.items]))
    .digest("hex");
  const cache = join(tmpdir(), "ng-press-draft-" + stamp + ".json");
  if (draft && existsSync(cache)) {
    const byName = new Map(R.items.map((i) => [i.name, i]));
    return JSON.parse(readFileSync(cache, "utf8")).map((name) =>
      byName.get(name),
    );
  }
  const result = solve(R, { audit, draft });
  if (draft) writeFileSync(cache, JSON.stringify(result.map((i) => i.name)));
  return result;
}
