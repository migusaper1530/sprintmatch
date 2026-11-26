import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
mkdirSync("dist/licenses", { recursive: true });
copyFileSync("node_modules/glpk.js/LICENSE", "dist/licenses/GLPK.txt");
writeFileSync("dist/.nojekyll", "");
