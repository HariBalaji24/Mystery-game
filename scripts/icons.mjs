// Renders the app icons from one inline SVG (keeps binary files out of the repo). Runs before build.
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#421827"/><stop offset="1" stop-color="#0b1020"/></radialGradient>
    <radialGradient id="wax" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#f1dfb0"/><stop offset=".55" stop-color="#c8a96b"/><stop offset="1" stop-color="#8a6d36"/></radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="150" fill="url(#wax)"/>
  <circle cx="256" cy="256" r="122" fill="none" stroke="#3a2a10" stroke-opacity=".45" stroke-width="6"/>
  <g fill="none" stroke="#3a2a10" stroke-width="16" stroke-linecap="round"><circle cx="222" cy="244" r="42"/><circle cx="290" cy="268" r="42"/></g>
</svg>`);
mkdirSync("public", { recursive: true });
const out = [["public/icon-192.png", 192], ["public/icon-512.png", 512], ["public/icon-maskable.png", 512], ["src/app/apple-icon.png", 180], ["src/app/icon.png", 64]];
await Promise.all(out.map(([file, size]) => sharp(svg).resize(size, size).png().toFile(file)));
console.log("icons: " + out.map(([f]) => f).join(", "));
