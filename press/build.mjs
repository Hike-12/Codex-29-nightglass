import { mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { GL, inline, K, kitCSS, license, source } from "./kit.mjs";
import { components } from "./order.mjs";
import { P, W, H } from "./solids.mjs";
import { pressModel } from "./model.mjs";
import { grow, patternSvg, imprintTexture } from "./figure.mjs";
import { discharge } from "./light.mjs";
import { microscope } from "./camera.mjs";
import { mount } from "./runtime.mjs";
import { icon, panel } from "./panel.mjs";
import { surfaces } from "./materials.mjs";

const audit = process.argv.includes("--audit"),
  draft = process.argv.includes("--draft"),
  light = process.argv.includes("--light");
if (process.argv.includes("--exposed")) {
  console.log("Sectioned press");
  components({ audit: true, cut: true });
} else {
  if (audit) {
    execFileSync(
      process.execPath,
      [fileURLToPath(import.meta.url), "--audit", "--exposed"],
      { stdio: "inherit" },
    );
  }
  console.log("Closed press");
  const parts = components({ audit, draft });
  const camera = GL.glCamera(P);
  const box = { x: 244, y: 226, w: 426, h: 358 };
  camera.origin = [camera.origin[0] - box.x, camera.origin[1] - box.y];
  const config = {
    box,
    camera,
    fragment: source("discharge.glsl"),
    w: W,
    h: H,
    foot: K.iso([0, 17, 46], P),
    rise: K.screenRise(1, P),
    expand: icon("expand"),
    contract: icon("contract"),
  };
  const logic = [
    pressModel,
    grow,
    patternSvg,
    imprintTexture,
    discharge,
    microscope,
    mount,
  ]
    .map((fn) => fn.toString())
    .join("\n");
  const css = kitCSS.slice(
    kitCSS.indexOf(".iso-svg{"),
    kitCSS.indexOf("@keyframes iso-flow"),
  );
  const page = `<!doctype html>
<html lang="en" data-theme="${light ? "light" : "dark"}">
<!-- Built with Anatomy by Ryan, revision 1482e8469b0a9e0d8cc18ea2740a01423d29ae80
${license}
-->
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
<meta name="theme-color" content="${light ? "#f5f6f6" : "#0c1015"}"/>
<meta name="description" content="Charge the Lightning Press, lower its electrode and etch a Lichtenberg figure into glass. An interactive Nightglass exhibit."/>
<title>Lightning Press · Nightglass</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%230c1015' rx='6'/%3E%3Cpath d='M19 3 6 18h9l-2 11 13-15h-9Z' fill='%2390dfff'/%3E%3C/svg%3E"/>
<style>${css}
${surfaces()}
${source("exhibit.css")}
${light ? source("paper.css") : ""}</style></head>
<body>
${panel(parts, box)}
<script>
'use strict';
(()=>{
${inline.glScript()}
${logic}
mount(${JSON.stringify(config)},glLayer);
})();
</script>
</body></html>`;
  // Quick painter tests and paper proofs must never overwrite the deployable file.
  const output =
    light || draft
      ? pathToFileURL(
          join(
            tmpdir(),
            light ? "lightning-press-light.html" : "lightning-press-draft.html",
          ),
        )
      : new URL("../public/lightning-press.html", import.meta.url);
  mkdirSync(new URL(".", output), { recursive: true });
  writeFileSync(output, page);
  console.log(
    "Wrote",
    fileURLToPath(output),
    "(" + page.length + " characters)",
  );
}
