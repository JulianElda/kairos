// Writes the weather icons: `just icons`.
import { writeFileSync } from "node:fs";

import { renderIconFiles } from "./icon.render.ts";

const files = renderIconFiles();

for (const [path, content] of files) {
  writeFileSync(path, content);
}

console.log(`Wrote ${files.size} files.`);
