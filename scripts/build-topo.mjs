#!/usr/bin/env node
/**
 * Writes src/assets/topo.svg, the contour lines behind the coloured bands,
 * from src/lib/topo.ts. Run it again after changing that file (a test fails
 * until you do):
 *
 *   node scripts/build-topo.mjs
 */
import fs from "node:fs";
// Node loads TypeScript only by its real file name
// eslint-disable-next-line import/extensions
import { topoSvg } from "../src/lib/topo.ts";

const target = new URL("../src/assets/topo.svg", import.meta.url);
fs.writeFileSync(target, `${topoSvg()}\n`);
console.log(`Wrote ${target.pathname}`);
