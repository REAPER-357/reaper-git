import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const cssOutDir = path.join(root, "www", "css");
const assetsDir = path.join(root, "www", "assets");

fs.mkdirSync(cssOutDir, { recursive: true });
fs.mkdirSync(assetsDir, { recursive: true });

console.log("[build] Compiling Tailwind CSS -> www/css/app.css...");
execSync("npx tailwindcss -i ./src/input.css -o ./www/css/app.css --minify", {
  stdio: "inherit"
});

console.log("[build] Build complete.");
