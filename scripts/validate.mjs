import fs from "node:fs/promises";
import path from "node:path";
const dir = "generated/cards";
const files = await fs.readdir(dir);
const svgs = files.filter(f=>f.endsWith(".svg"));
if (svgs.length !== 18) throw new Error(`Expected 18 SVG files, found ${svgs.length}`);
for (const file of svgs) {
 const content = await fs.readFile(path.join(dir,file),"utf8");
 if (!content.startsWith("<svg") || !content.includes("</svg>")) throw new Error(`Invalid SVG: ${file}`);
}
console.log(`Validated ${svgs.length} SVG files.`);
