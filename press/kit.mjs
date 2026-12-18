import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root =
  process.env.ANATOMY_DIR || join(homedir(), ".agents", "skills", "anatomy");
const kit = (name) => import(pathToFileURL(join(root, name + ".mjs")).href);
export const [K, G, A, T, GL, inline] = await Promise.all(
  [
    "kit/iso-kit",
    "kit/lathe",
    "kit/audit",
    "kit/tube",
    "kit/gl",
    "scripts/inline-kit",
  ].map(kit),
);
export const source = (filename) =>
  readFileSync(new URL(filename, import.meta.url), "utf8").replaceAll(
    "\r\n",
    "\n",
  );
export const license = readFileSync(join(root, "LICENSE"), "utf8");
export const kitCSS = readFileSync(join(root, "kit/iso.css"), "utf8");
